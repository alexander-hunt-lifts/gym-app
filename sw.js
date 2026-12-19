/* Hunt offline worker: opens instantly from cache, fetches updates in the background.
   After you upload a new version, close and reopen Hunt twice to get it. */
var CACHE="hunt-v9";
var FILES=["./","index.html","app.css","app.js","seed.js","i18n.js","dictate.js","bodymap.js","builder.js","library.js","manifest.webmanifest","apple-touch-icon.png","icon-192.png","icon-512.png",
  "saira-condensed-latin-600-normal.woff2","saira-condensed-latin-700-normal.woff2","ibm-plex-sans-latin-400-normal.woff2","ibm-plex-sans-latin-600-normal.woff2"];
self.addEventListener("install",function(e){ e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(FILES); }).then(function(){ return self.skipWaiting(); })); });
self.addEventListener("activate",function(e){ e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)})); }).then(function(){ return self.clients.claim(); })); });
self.addEventListener("fetch",function(e){
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin) return;
  e.respondWith(caches.open(CACHE).then(function(c){
    return c.match(e.request,{ignoreSearch:true}).then(function(hit){
      var net=fetch(e.request).then(function(r){ if(r&&r.ok) c.put(e.request,r.clone()); return r; }).catch(function(){ return hit; });
      return hit||net;
    });
  }));
});
