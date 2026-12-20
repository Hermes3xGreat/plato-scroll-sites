/* Plato Scroll — device sync.
   Bookmarks, reading progress, favourites, encyclopedia pins and annotations
   travel between your phone, PC and browser through one tiny relay.  Pairing
   is a passphrase; the relay only ever sees a random-looking id and an
   AES-GCM blob, so your notes stay yours.  Nothing here runs until a
   passphrase is saved, and every failure leaves the reader untouched. */
(function () {
  'use strict';
  var KEYS = ['plato_bookmarks', 'plato_progress', 'hv-favs', 'hv-enc-pins'];
  var ANN = 'hv_ann:';
  var LS = window.localStorage;
  var enc = new TextEncoder(), dec = new TextDecoder();
  var st = {
    url: LS.getItem('hv_sync_url') || (window.HV_DISCORD && window.HV_DISCORD.syncUrl || '').replace(/^wss:/, 'https:'),
    pass: LS.getItem('hv_sync_pass') || '',
    busy: false, last: LS.getItem('hv_sync_last') || ''
  };

  function b64(buf) { var s = ''; new Uint8Array(buf).forEach(function (b) { s += String.fromCharCode(b); }); return btoa(s); }
  function unb64(s) { var a = atob(s), u = new Uint8Array(a.length); for (var i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); return u.buffer; }

  async function material(pass) {
    var idBuf = await crypto.subtle.digest('SHA-256', enc.encode('plato-scroll-id:' + pass));
    var id = Array.from(new Uint8Array(idBuf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    var base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: enc.encode('plato-scroll-sync-v1'), iterations: 200000, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    return { id: id, key: key };
  }

  function snapshot() {
    var d = {};
    KEYS.forEach(function (k) { var v = LS.getItem(k); if (v) d[k] = v; });
    for (var i = 0; i < LS.length; i++) {
      var k = LS.key(i);
      if (k && k.indexOf(ANN) === 0) d[k] = LS.getItem(k);
    }
    return d;
  }

  function unionArr(a, b) {
    var seen = {}, out = [];
    [].concat(a, b).forEach(function (x) {
      var s = JSON.stringify(x);
      if (!seen[s]) { seen[s] = 1; out.push(x); }
    });
    return out;
  }

  /* additive merge: nothing a device knows is ever thrown away */
  function merge(localRaw, remoteRaw) {
    var out = {}, ks = {};
    Object.keys(localRaw).concat(Object.keys(remoteRaw)).forEach(function (k) { ks[k] = 1; });
    Object.keys(ks).forEach(function (k) {
      var l = localRaw[k], r = remoteRaw[k];
      if (l == null) { out[k] = r; return; }
      if (r == null || l === r) { out[k] = l; return; }
      var lv, rv;
      try { lv = JSON.parse(l); rv = JSON.parse(r); } catch (e) { out[k] = l; return; }
      if (Array.isArray(lv) && Array.isArray(rv)) { out[k] = JSON.stringify(unionArr(lv, rv)); return; }
      if (typeof lv === 'object' && typeof rv === 'object') {
        var m = {};
        Object.keys(rv).forEach(function (kk) { m[kk] = rv[kk]; });
        Object.keys(lv).forEach(function (kk) {
          if (!(kk in m)) { m[kk] = lv[kk]; return; }
          var a = lv[kk], b = m[kk];
          if (Array.isArray(a) && Array.isArray(b)) m[kk] = unionArr(a, b);
          else {
            var ta = (a && (a.ts || a.t || a.time)) || 0, tb = (b && (b.ts || b.t || b.time)) || 0;
            m[kk] = ta >= tb ? a : b;
          }
        });
        out[k] = JSON.stringify(m);
        return;
      }
      out[k] = l;
    });
    return out;
  }

  async function sync(showToast) {
    st.pass = LS.getItem('hv_sync_pass') || st.pass;
    st.url = LS.getItem('hv_sync_url') || st.url;
    if (st.busy || !st.pass || !st.url) return false;
    st.busy = true; paint('Syncing\u2026');
    try {
      var m = await material(st.pass);
      var base = st.url.replace(/\/$/, '') + '/kv/' + m.id;
      var remote = {};
      var res = await fetch(base, { cache: 'no-store' });
      if (res.status === 200) {
        var body = await res.json();
        var plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(body.iv) }, m.key, unb64(body.data));
        remote = JSON.parse(dec.decode(plain)).data || {};
      }
      var merged = merge(snapshot(), remote);
      Object.keys(merged).forEach(function (k) {
        if (LS.getItem(k) !== merged[k]) try { LS.setItem(k, merged[k]); } catch (e) {}
      });
      var iv = crypto.getRandomValues(new Uint8Array(12));
      var blob = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, m.key,
        enc.encode(JSON.stringify({ v: 1, ts: Date.now(), data: merged })));
      await fetch(base, { method: 'PUT', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ iv: b64(iv), data: b64(blob) }) });
      st.last = new Date().toLocaleTimeString();
      LS.setItem('hv_sync_last', st.last);
      paint(null);
      if (showToast && window.showToast) window.showToast('Synced');
      return true;
    } catch (e) {
      paint('Sync failed \u2014 tap to retry');
      return false;
    } finally { st.busy = false; }
  }

  /* ------------------------------------------------ change-triggered push */
  var timer = null;
  var rawSet = LS.setItem.bind(LS);
  LS.setItem = function (k, v) {
    rawSet(k, v);
    if (!st.pass || !st.url) return;
    if (KEYS.indexOf(k) >= 0 || (k && k.indexOf(ANN) === 0)) {
      clearTimeout(timer);
      timer = setTimeout(function () { sync(false); }, 6000);
    }
  };

  /* ---------------------------------------------------------------- UI -- */
  function row() {
    var host = document.getElementById('bookmarks-panel') || document.body;
    var el = document.createElement('button');
    el.id = 'hv-sync-row';
    el.style.cssText = 'display:block;width:calc(100% - 24px);margin:10px 12px 12px;padding:9px 12px;' +
      "border:1px dashed #b9905f;border-radius:9px;background:transparent;color:#8a5a2e;" +
      "font:600 13px 'EB Garamond',Georgia,serif;letter-spacing:.04em;cursor:pointer;text-align:center";
    el.addEventListener('click', modal);
    host.appendChild(el);
    paint(null);
  }
  function paint(msg) {
    var el = document.getElementById('hv-sync-row');
    if (!el) return;
    el.textContent = msg || (st.pass ? ('\u21c4 Devices synced' + (st.last ? ' \u00b7 ' + st.last : '') + ' \u2014 sync now')
                                     : '\u21c4 Sync between devices\u2026');
  }
  function modal() {
    if (st.pass && st.url && !document.getElementById('hv-sync-modal')) {
      // quick action first: a tap syncs; long-press-ish second tap opens setup
      if (!modal.armed) { modal.armed = setTimeout(function () { modal.armed = null; }, 1200); sync(true); return; }
      clearTimeout(modal.armed); modal.armed = null;
    }
    var m = document.createElement('div');
    m.id = 'hv-sync-modal';
    m.style.cssText = 'position:fixed;inset:0;background:rgba(20,14,8,.55);z-index:10000;display:flex;align-items:center;justify-content:center';
    m.innerHTML = '<div style="background:#f6efdd;border:1px solid #b9905f;border-radius:14px;max-width:340px;width:88%;padding:18px 16px;font-family:\'EB Garamond\',Georgia,serif;color:#3a2a18">' +
      '<div style="font:700 17px/1.2 inherit;margin-bottom:8px">Sync between devices</div>' +
      '<div style="font-size:13px;opacity:.85;margin-bottom:12px">Choose one passphrase and enter it on every device (app, PC, browser). Bookmarks, progress, favourites and notes stay end-to-end encrypted \u2014 the relay never sees them.</div>' +
      '<input id="hv-sync-pass" type="text" autocapitalize="none" placeholder="your passphrase" value="' + (st.pass || '').replace(/"/g, '&quot;') + '" style="width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #b9905f;border-radius:8px;background:#fffdf6;font:15px inherit;margin-bottom:8px">' +
      '<input id="hv-sync-url" type="text" autocapitalize="none" placeholder="relay url (https://plato-sync\u2026workers.dev)" value="' + (st.url || '').replace(/"/g, '&quot;') + '" style="width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #b9905f;border-radius:8px;background:#fffdf6;font:13px inherit;margin-bottom:12px">' +
      '<div style="display:flex;gap:8px">' +
      '<button id="hv-sync-save" style="flex:1;padding:10px 0;border:none;border-radius:9px;background:#8a4a1e;color:#fff;font:700 14px inherit;cursor:pointer">Save &amp; sync</button>' +
      '<button id="hv-sync-off" style="padding:10px 12px;border:1px solid #b9905f;border-radius:9px;background:transparent;color:#8a5a2e;font:600 13px inherit;cursor:pointer">Turn off</button>' +
      '<button id="hv-sync-x" style="padding:10px 12px;border:1px solid #b9905f;border-radius:9px;background:transparent;color:#8a5a2e;font:600 13px inherit;cursor:pointer">Close</button></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (ev) { if (ev.target === m) m.remove(); });
    document.getElementById('hv-sync-x').onclick = function () { m.remove(); };
    document.getElementById('hv-sync-off').onclick = function () {
      st.pass = ''; LS.removeItem('hv_sync_pass'); paint(null); m.remove();
    };
    document.getElementById('hv-sync-save').onclick = function () {
      st.pass = document.getElementById('hv-sync-pass').value.trim();
      st.url = document.getElementById('hv-sync-url').value.trim();
      if (st.pass) rawSet('hv_sync_pass', st.pass);
      if (st.url) rawSet('hv_sync_url', st.url);
      m.remove(); paint(null); sync(true);
    };
  }

  function start() {
    row();
    if (st.pass && st.url) setTimeout(function () { sync(false); }, 2500);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && st.pass && st.url) sync(false);
    });
  }
  if (document.readyState === 'complete' || document.readyState === 'interactive') start();
  else document.addEventListener('DOMContentLoaded', start);
  window.hvSyncNow = function () { return sync(true); };
})();
