const CACHE='chukgu-v96'
const shell=['/','/manifest.json?v=34','/icon-192.png','/icon-512.png']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE)
 await Promise.allSettled(shell.map(p=>cache.add(p)))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('chukgu-')&&k!==CACHE).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url)
 if(req.method!=='GET'||u.origin!==location.origin||req.headers.has('range'))return
 if(/^\/(?:ops|status)(?:\/|$)/i.test(u.pathname))return
 const page=req.mode==='navigate'
 const cover=/^\/news\/\d{4}-\d\d-\d\d[-a-z0-9]*\/cover\.webp$/.test(u.pathname)&&!u.search
 const font=u.pathname==='/assets/Changgo-96.woff2'&&!u.search
 if(!page&&!cover&&!/\.(?:css|js|json|woff2)$/.test(u.pathname)&&!/^\/icon-\d+\.png$/.test(u.pathname))return
 // Each shared path has one offline copy, independent of its release query.
 const shared=/^\/(site-frame\.(js|css)|detail-frame\.css|front-stories\.js)$/.test(u.pathname)
 const key=page||shared?u.pathname:req
 e.respondWith((async()=>{
  try{
   // Only the versioned font and dated covers can bypass the network.
   if((font||cover)&&!page&&req.cache!=='reload'&&req.cache!=='no-store'){
    const hit=await caches.match(key,{cacheName:CACHE})
    const age=hit?Date.now()-Date.parse(hit.headers.get('Date')):NaN
    if(hit&&(font||age>=0&&age<86400000))return hit
   }
   const res=page||shared?await fetch(req,{cache:'no-cache'}):await fetch(req)
   if(res.ok&&!res.redirected&&!/no-store|private/i.test(res.headers.get('Cache-Control')||'')){
    const copy=res.clone()
    e.waitUntil(caches.open(CACHE).then(async c=>{
      await c.put(key,copy)
      if(cover){
       const saved=(await c.keys()).filter(r=>new URL(r.url).pathname.endsWith('/cover.webp'))
       await Promise.all(saved.slice(0,-12).map(r=>c.delete(r)))
      }
      if(shared){
       const entries=await c.keys(req,{ignoreSearch:true})
       await Promise.all(entries.filter(old=>new URL(old.url).search).map(old=>c.delete(old)))
      }
    }).catch(()=>{}))
   }
   return res
  }catch{
   const cached=await caches.match(key,{cacheName:CACHE})||(shared&&await caches.match(key,{cacheName:CACHE,ignoreSearch:true}))
   if(cached){
    if(!u.pathname.endsWith('.json'))return cached
    const headers=new Headers(cached.headers)
    headers.set('X-CC-Saved','1')
    return new Response(cached.body,{status:cached.status,headers})
   }
   if(!page)return Response.error()
   return new Response('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>축구창고</title><body style="margin:12vh 8%;background:#0b1918;color:#fff;font:17px system-ui"><h1>축구창고</h1><p>이 페이지를 불러오려면 인터넷 연결이 필요합니다.</p><a href="/" style="color:#ccff54">홈으로</a></body></html>',{headers:{'Content-Type':'text/html;charset=utf-8'},status:503})
  }
 })())
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 const u=new URL(e.notification.data?.url||'/',location.origin)
 if(u.origin===location.origin)e.waitUntil(clients.openWindow(u.href))
})
// A push message is only accepted by a browser subscribed to this origin.
self.addEventListener('push',e=>{
 let payload={}
 try{payload=e.data?.json()||{}}catch{}
 const id=String(payload.id||'')
 const link=/^\d{1,16}$/.test(id)&&/^\/live\/\?date=\d{4}-\d\d-\d\d$/.test(payload.url)?payload.url:'/live/'
 e.waitUntil(self.registration.showNotification('축구창고 · 경기 알림',{
  body:String(payload.body||'새 경기 소식이 있어요.').slice(0,235),
  tag:'cc-match-'+id,icon:'/icon-192.png',data:{url:link}
 }))
})
