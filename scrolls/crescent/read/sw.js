/* Crescent Scroll - offline service worker for the read-online reader (scope: this folder only) */
var CACHE='crescent-scroll-reader-v1';
self.addEventListener('install',function(e){ self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){return c.add('./').catch(function(){});})); });
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){if(k!==CACHE)return caches.delete(k);}));})
    .then(function(){return self.clients.claim();})); });
self.addEventListener('fetch',function(e){
  var req=e.request; if(req.method!=='GET'||req.mode!=='navigate') return;
  e.respondWith(caches.open(CACHE).then(function(c){
    return fetch(req).then(function(r){ if(r&&r.ok&&r.type==='basic') c.put('./',r.clone()); return r; })
      .catch(function(){ return c.match('./').then(function(h){return h||Response.error();}); });
  }));
});
