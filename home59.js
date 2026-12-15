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
 },{rootMargin:'140px 32px'}):null
 window.ccNear59=(img,src)=>{
  if(!observer){img.src=src;return}
  img.dataset.near59=src
  observer.observe(img)
 }
})()

// Only an explicitly opened measurement page collects a local sample.
;(()=>{
 if(new URLSearchParams(location.search).get('speed')!=='59')return
 const box=document.createElement('div')
 box.id='speed59-run'
 box.setAttribute('role','status')
 const status=document.createElement('span'),back=document.createElement('a')
 status.textContent='홈 속도 측정 중…'
 back.href='/ops/#speed59'
 back.textContent='취소'
 box.append(status,back)
 document.body.append(box)
 const types=window.PerformanceObserver?.supportedEntryTypes||[]
 const observers=[]
 let lcp=null,cls=types.includes('layout-shift')?0:null,start=0,last=0,batch=0
 let interrupted=document.hidden,done=false
 // Save only fixed area codes. Never collect titles, selectors, names or URLs.
 const areas=['#cc-head,#main-navigation','#lead42 .press','#matchrail42','.switch52,.home52','#focus24','#my-home','#match-centre','#sg-newslinks-sec,#analysis21','#sg-home']
 let biggest=0,moved=[]
 const interrupt=()=>{interrupted=true}
 function observe(type,record){
  if(!types.includes(type))return
  const observer=new PerformanceObserver(list=>list.getEntries().forEach(record))
  observer.observe({type,buffered:true})
  observers.push(()=>{observer.takeRecords().forEach(record);observer.disconnect()})
 }
 observe('largest-contentful-paint',e=>{if(!box.contains(e.element))lcp=e.startTime})
 observe('layout-shift',e=>{
  if(e.hadRecentInput)return
  if(e.value>biggest){
   biggest=e.value
   moved=[...new Set((e.sources||[]).map(s=>areas.findIndex(q=>s.node?.closest?.(q))).filter(i=>i>=0))].slice(0,3)
  }
  if(!last||e.startTime-last>=1000||e.startTime-start>=5000){batch=0;start=e.startTime}
  last=e.startTime
  batch+=e.value
  cls=Math.max(cls,batch)
 })
 const watched=['visibilitychange','pointerdown','keydown','wheel','touchstart']
 for(const name of watched)document.addEventListener(name,interrupt,{passive:true})
 const key='cc.homeSpeed59'
 try{sessionStorage.removeItem(key)}catch{}
 function finish(){
  if(done)return
  done=true
  for(const stop of observers)stop()
  for(const name of watched)document.removeEventListener(name,interrupt)
  if(interrupted){
   status.textContent='화면 전환 또는 조작으로 측정 중단'
   back.textContent='다시 측정'
   back.href='/?speed=59'
   return
  }
  const files=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].filter(e=>e.name.startsWith(location.origin+'/')&&e.responseEnd>0)
  const count=ext=>files.filter(e=>new URL(e.name).pathname.endsWith(ext)).length
  const json=files.filter(e=>new URL(e.name).pathname.endsWith('.json')).map(e=>e.name)
  const sample={at:Date.now(),width:innerWidth,fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null,
   lcp,cls,moved,requests:files.length,bytes:files.reduce((sum,e)=>sum+e.transferSize,0),js:count('.js'),css:count('.css'),repeats:json.length-new Set(json).size}
  try{
   sessionStorage.setItem(key,JSON.stringify(sample))
   status.textContent='홈 속도 측정 완료'
   back.textContent='결과 보기'
  }catch{
   status.textContent='탭 저장 공간을 사용할 수 없어요'
   back.textContent='운영 현황'
  }
 }
 document.addEventListener('DOMContentLoaded',()=>setTimeout(finish,3000),{once:true})
})()
