/* Plato Scroll — Discord Activity boot.
   Loaded only inside Discord's iframe (?frame_id=...).  Outside Discord this
   file is never fetched, and every failure path leaves the reader working
   normally on its own. */
(function () {
  'use strict';
  var qs = new URLSearchParams(location.search);
  if (!qs.get('frame_id')) return;

  var CFG = window.HV_DISCORD || {};      // activity/config.js
  var CLIENT_ID = CFG.clientId || '';
  var SYNC_URL = CFG.syncUrl || '';       // wss://... Cloudflare Worker relay
  var room = 'solo', me = 'reader', leader = false, ws = null, lastSent = '';

  function pill(text, on) {
    var el = document.getElementById('hv-disc-pill');
    if (!el) {
      el = document.createElement('button');
      el.id = 'hv-disc-pill';
      el.style.cssText = 'position:fixed;left:12px;bottom:14px;z-index:9999;' +
        'padding:8px 14px;border-radius:999px;border:1px solid #b9905f;' +
        "font:600 12px 'EB Garamond',Georgia,serif;letter-spacing:.05em;" +
        'background:#f6efdd;color:#7a4a1e;box-shadow:0 2px 8px rgba(0,0,0,.18);cursor:pointer';
      el.addEventListener('click', function () { setLead(!leader); });
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.background = on ? '#8a4a1e' : '#f6efdd';
    el.style.color = on ? '#fff' : '#7a4a1e';
  }

  function setLead(v) {
    leader = v;
    pill(leader ? '\u25cf Leading \u2014 tap to stop' : 'Read together \u2014 tap to lead', leader);
    if (leader) tick();
  }

  function curPos() {
    var key = (window.__hvCurrent || {}).key || (location.hash.match(/#\/read\/([a-z0-9-]+)/) || [])[1];
    var st = null;
    try { st = window.hvCurrentReadingSt && window.hvCurrentReadingSt(); } catch (e) {}
    return key ? { key: key, st: st } : null;
  }

  function goTo(p) {
    if (!p || !p.key) return;
    var want = '#/read/' + p.key + (p.st ? '/s' + p.st : '');
    var cur = curPos() || {};
    if (cur.key === p.key && cur.st === p.st) return;
    location.hash = want;
    if (p.st) setTimeout(function () {
      var el = document.querySelector('[data-st="' + p.st + '"]');
      if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 900);
  }

  function tick() {
    if (!leader || !ws || ws.readyState !== 1) return;
    var p = curPos();
    if (p) {
      var s = JSON.stringify({ t: 'pos', from: me, pos: p });
      if (s !== lastSent) { ws.send(s); lastSent = s; }
    }
    setTimeout(tick, 2000);
  }

  function connect() {
    if (!SYNC_URL) { pill('Reading in Discord', false); return; }
    try { ws = new WebSocket(SYNC_URL.replace(/\/$/, '') + '/room/' + encodeURIComponent(room)); }
    catch (e) { pill('Reading in Discord', false); return; }
    ws.onopen = function () { setLead(false); };
    ws.onmessage = function (ev) {
      try {
        var m = JSON.parse(ev.data);
        if (m.t === 'pos' && !leader && m.from !== me) goTo(m.pos);
      } catch (e) {}
    };
    ws.onclose = function () { setTimeout(connect, 4000); };
  }

  function start() {
    if (!window.DiscordSDKBundle || !CLIENT_ID) { connect(); return; }
    try {
      var sdk = new window.DiscordSDKBundle.DiscordSDK(CLIENT_ID);
      sdk.ready().then(function () {
        room = sdk.channelId || sdk.instanceId || 'solo';
        me = 'u' + Math.random().toString(36).slice(2, 8);
        connect();
      }).catch(connect);
    } catch (e) { connect(); }
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') start();
  else document.addEventListener('DOMContentLoaded', start);
})();
