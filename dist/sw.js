const CACHE='defcon1-runtime-86bdaedcd5515e05a1eba0ea';
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const manifest=await fetch('./offline-manifest.json',{cache:'no-store'});
 if(!manifest.ok)throw new Error('Offline manifest unavailable');
 const files=await manifest.json(),cache=await caches.open(CACHE);
 // addAll is atomic. A failed installation never overwrites another runtime's cache.
 await cache.addAll([...files,'./offline-manifest.json']);
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('defcon1-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin||(new URL(event.request.url).pathname.endsWith('/revision.txt')||new URL(event.request.url).pathname.startsWith('/api/')))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),stored=await cache.match(event.request);
  // Serve the installed runtime as one generation, not individual network updates.
  if(stored)return stored;
  if(event.request.mode==='navigate'){
   const index=await cache.match('./index.html');if(index)return index;
  }
  return fetch(event.request);
 })());
});
