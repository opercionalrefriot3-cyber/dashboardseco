self.addEventListener("install",function(){self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil(clients.claim())});
self.addEventListener("fetch",function(e){
 var r=e.request;
 if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
 e.respondWith(fetch(r,{cache:"no-store"}).then(function(x){var c=x.clone();caches.open("seco1").then(function(h){h.put(r,c)});return x}).catch(function(){return caches.match(r)}));
});
