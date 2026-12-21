'use strict'
const app='https://hqzhou.com/photos/'
const api='https://private-gallery-hq-2026.jacob-zhou.workers.dev'
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(!req.url.startsWith(app+'video/'))return
 const id=req.url.slice((app+'video/').length)
 event.respondWith((async()=>{
  const deny=()=>new Response(null,{status:403,headers:{'Cache-Control':'no-store'}})
  if(req.method!=='GET'||req.destination!=='video'||!/^[a-f0-9]{32}$/.test(id)||!event.clientId)return deny()
  const client=await self.clients.get(event.clientId)
  if(!client||client.type!=='window'||client.url!==app||client.frameType!=='top-level')return deny()
  const channel=new MessageChannel()
  const token=await new Promise(resolve=>{
   const tid=setTimeout(()=>resolve(''),2700)
   channel.port1.onmessage=msg=>{clearTimeout(tid);resolve(msg.data)}
   client.postMessage({kind:'authorize-video',id},[channel.port2])
  })
  channel.port1.close()
  if(!/^[0-9a-f]{64}\.[0-9a-f]{64}$/.test(token))return deny()
  const headers=new Headers({Authorization:'Bearer '+token})
  if(req.headers.has('Range'))headers.set('Range',req.headers.get('Range'))
  const res=await fetch(api+'/p/'+id,{headers,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'})
  if(!res.ok)return deny()
  const out=new Headers({'Cache-Control':'no-store','Content-Type':'video/mp4','Cross-Origin-Resource-Policy':'same-origin'})
  for(const k of ['Content-Range','Content-Length','Accept-Ranges'])if(res.headers.has(k))out.set(k,res.headers.get(k))
  return new Response(res.body,{status:res.status,headers:out})
 })().catch(()=>new Response(null,{status:503})))
})
