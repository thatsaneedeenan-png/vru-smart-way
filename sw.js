/* VRU Smart Way: cache only the public app shell, never live GPS, routes or external map tiles. */
const CACHE_PREFIX='vru-smart-way-pwa-';
const CACHE_NAME=CACHE_PREFIX+'model-f4db155aca07';
const APP=new URL('./smartway.html',self.registration.scope).href;
const ASSETS=['./smartway.html','./manifest.json','./icon-192.png','./icon-512.png']
  .map(path=>new URL(path,self.registration.scope).href);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_NAME);
    await cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(name=>name.startsWith(CACHE_PREFIX)&&name!==CACHE_NAME).map(name=>caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin)return;
  if(request.mode==='navigate'&&url.pathname===new URL(APP).pathname){
    event.respondWith((async()=>{
      try{
        const response=await fetch(request,{cache:'no-cache'});
        if(response.ok&&!response.redirected){
          const cache=await caches.open(CACHE_NAME);
          await cache.put(APP,response.clone());
        }
        return response;
      }catch(error){
        const offline=await caches.match(APP,{cacheName:CACHE_NAME});
        if(offline)return offline;
        return new Response('VRU Smart Way: offline. Connect to the internet and try again.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
  }else if(ASSETS.includes(url.href)){
    event.respondWith((async()=>{
      try{return await fetch(request);}catch(error){
        return (await caches.match(request,{cacheName:CACHE_NAME}))||Response.error();
      }
    })());
  }
});
