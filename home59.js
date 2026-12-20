// Home-only helpers. Optional panels keep their original static links when offline.
(()=>{
 'use strict'
 const home=document.getElementById('sg-home')
 if(!home)return
 // Keep successful assets in place. A failed sibling must not run a script twice on retry.
 const requests=new WeakMap()
 function insert(t){
  if(requests.has(t))return requests.get(t)
  const job=new Promise((resolve,reject)=>{
   const source=t.content.firstElementChild
   const el=document.createElement(source.localName)
   el.onload=()=>{t.remove();resolve()}
   el.onerror=()=>{requests.delete(t);el.remove();reject(Error(t.dataset.assets59))}
   if(el.localName==='link'){el.rel='stylesheet';el.href=source.getAttribute('href')}
   else{el.dataset.panel60=t.dataset.assets59;el.src=source.getAttribute('src')}
   t.before(el)
  })
  requests.set(t,job)
  return job
 }
 async function load(group){
  const templates=[...document.querySelectorAll('template[data-assets59="'+group+'"]')]
  await Promise.all(templates.filter(t=>t.content.querySelector('link')).map(insert))
  // Magazine data must run before its renderer.
  for(const t of templates)if(t.content.querySelector('script'))await insert(t)
 }
 const labels={intl:'해외축구 필터',domestic:'국내축구 필터',national:'국가대표 메뉴',transfer:'이적 목록',tools:'도구 미리보기',magazine:'매거진 미리보기'}
 const sections=[...document.querySelectorAll('main [data-view]')].filter(v=>['intl','domestic','national','transfer'].includes(v.dataset.view))
 const panels=new Map()
 async function open(id,host,section){
  if(panels.has(id))return
  panels.set(id,'loading')
  const notice=document.createElement('div')
  notice.className='load60'
  notice.setAttribute('role','status')
  const show=text=>{
   notice.textContent=labels[id]+text
   if(!notice.isConnected)host.prepend(notice)
  }
  const timer=setTimeout(()=>show(' 불러오는 중…'),450)
  try{
   if(section){
    if(id==='transfer')await load('transfer-news')
    await Promise.all(id==='transfer'?[load('sections'),load('market')]:[load('sections')])
    window.ccMountSection60(id)
   }else await load(id)
   panels.set(id,'ready')
   notice.remove()
  }catch{
   show((id==='transfer'?'을':'를')+' 불러오지 못했어요.')
   const button=document.createElement('button')
   button.type='button'
   button.className='retry60'
   button.textContent='다시 시도'
   button.onclick=()=>{panels.delete(id);notice.remove();open(id,host,section)}
   notice.append(button)
   panels.set(id,button.onclick)
  }finally{clearTimeout(timer)}
 }
 let current
 function sync(retry=false){
  const view=sections.find(v=>!v.hidden)
  const id=view?.dataset.view||(!home.hidden&&home.dataset.room)
  const changed=current!==id
  current=id
  if(!Object.hasOwn(labels,id))return
  const host=document.getElementById(({transfer:'transfer-news-section',tools:'sg-tools-sec',magazine:'sg-mag-sec'})[id])||view
  if(!host)return
  const resume=panels.get(id)
  if((retry||changed)&&typeof resume==='function')resume()
  else open(id,host,!!view)
 }
 document.addEventListener('DOMContentLoaded',()=>{
  const activate=new MutationObserver(()=>sync())
  for(const v of [...sections,home])activate.observe(v,{attributes:true,attributeFilter:['hidden','data-room']})
  addEventListener('online',()=>sync(true))
  sync()
 },{once:true})

 // Native lazy loading can still fetch a whole horizontal strip. Limit it to nearby cards.
 const observer='IntersectionObserver' in window?new IntersectionObserver(rows=>{
  for(const row of rows)if(row.isIntersecting){
   const img=row.target
   observer.unobserve(img)
   img.src=img.dataset.near59
   delete img.dataset.near59
  }
 },{rootMargin:'0px 12px'}):null
 window.ccNear59=(img,src)=>{
  const preview=window.ccPreview101?.(src,'card')
  if(preview&&preview!==src){
   const original=src
   img.addEventListener('error',()=>{img.src=original},{once:true})
   src=preview
  }
  if(!observer){img.src=src;return}
  img.dataset.near59=src
  observer.observe(img)
 }
})()
