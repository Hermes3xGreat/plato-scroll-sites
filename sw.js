/* Plato Scroll - offline service worker (web build only) */
var CACHE='plato-scroll-v5.26zb';
var PRECACHE=['./','plato-scroll.html','library.html','texts.html','attribution.html','support.html','404.html','manifest.json'];
self.addEventListener('install',function(e){ self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(PRECACHE).catch(function(){});})); });
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){if(k!==CACHE)return caches.delete(k);}));})
    .then(function(){return self.clients.claim();})); });
function ok(c,req,r){ if(r&&r.ok&&r.type!=='opaque') c.put(req,r.clone()); return r; }
self.addEventListener('fetch',function(e){
  var req=e.request; if(req.method!=='GET') return;
  var url; try{url=new URL(req.url);}catch(_){return;}
  if(url.origin!==self.location.origin) return;              /* leave update-check & cross-origin alone */
  if(url.pathname.indexOf('/download/')===0||url.pathname.indexOf('/files/')===0) return;  /* installers, PDFs, EPUBs: redirects to the download host, never handled or cached here */
  if(url.pathname.indexOf('/game/')===0) return;              /* the game has its own worker (game/sw.js) */
  if(url.pathname.indexOf('/scrolls/')===0) return;           /* the sister Scrolls are separate libraries: never cached here */
  if(req.mode==='navigate'){                                  /* shell: network-first so updates apply immediately, cache offline */
    e.respondWith(caches.open(CACHE).then(function(c){
      return fetch(req).then(function(r){return ok(c,req,r);}).catch(function(){
        return c.match(req).then(function(h){return h||c.match('plato-scroll.html')||c.match('library.html');}); });
    })); return; }
  if(/\/version\.json$/.test(url.pathname)){                 /* update manifest: always network, never stale */
    e.respondWith(fetch(req,{cache:'no-store'}).catch(function(){
      return caches.open(CACHE).then(function(c){return c.match(req);}); })); return; }
  if(/\/audio\//.test(url.pathname)){                         /* 5.20 audio catalog + timing: network-first (new and re-recorded works show at once), cache offline */
    e.respondWith(caches.open(CACHE).then(function(c){
      return fetch(req,{cache:'no-cache'}).then(function(r){return ok(c,req,r);}).catch(function(){return c.match(req);}); })); return; }
  if(/\/data\/encyclopedia\.json$/.test(url.pathname)){      /* encyclopedia: network-first so new and expanded entries show at once, cache offline */
    e.respondWith(caches.open(CACHE).then(function(c){
      return fetch(req,{cache:'no-cache'}).then(function(r){return ok(c,req,r);}).catch(function(){return c.match(req);}); })); return; }
  if(/\/(books|data|img)\//.test(url.pathname)){              /* on-demand assets: cache-first */
    e.respondWith(caches.open(CACHE).then(function(c){return c.match(req).then(function(h){
      return h||fetch(req).then(function(r){return ok(c,req,r);}); });})); return; }
  e.respondWith(caches.open(CACHE).then(function(c){return c.match(req).then(function(h){  /* else: SWR */
    var n=fetch(req).then(function(r){return ok(c,req,r);}).catch(function(){return h;});
    return h||n; });}));
});
