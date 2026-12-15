// Home-only helpers. Optional panels keep their original static links when offline.
(()=>{
 'use strict'
 const home=document.getElementById('sg-home')
 if(!home)return
 const pending=new Map()
 function load(group){
  if(pending.has(group))return pending.get(group)
  const job=(async()=>{
   const templates=[...document.querySelectorAll('template[data-assets59="'+group+'"]')]
   // Preserve stylesheet order. Run a dependent script only after its data is ready.
   const insert=t=>new Promise((resolve,reject)=>{
    const source=t.content.firstElementChild
    const el=document.createElement(source.localName)
    el.onload=()=>{t.remove();resolve()}
    el.onerror=()=>{el.remove();reject(Error(group))}
    if(el.localName==='link'){el.rel='stylesheet';el.href=source.getAttribute('href')}
    else{el.async=false;el.src=source.getAttribute('src')}
    t.before(el)
   })
   await Promise.all(templates.filter(t=>t.content.querySelector('link')).map(insert))
   for(const t of templates)if(t.content.querySelector('script'))await insert(t)
  })().catch(()=>{pending.delete(group)})
  pending.set(group,job)
  return job
 }
 const sections=[...document.querySelectorAll('main [data-view]')].filter(v=>['intl','domestic','national','transfer'].includes(v.dataset.view))
 function sync(){
  if(sections.some(v=>!v.hidden))load('sections')
  if(['tools','magazine'].includes(home.dataset.room))load(home.dataset.room)
 }
 const activate=new MutationObserver(sync)
 for(const v of sections)activate.observe(v,{attributes:true,attributeFilter:['hidden']})
 activate.observe(home,{attributes:true,attributeFilter:['data-room']})
 document.addEventListener('DOMContentLoaded',sync,{once:true})
 addEventListener('online',sync)
 const intent=e=>{
  if(e.target.closest?.('[data-nav="intl"],[data-nav="domestic"],[data-nav="national"],[data-nav="transfer"]'))load('sections')
 }
 for(const type of ['pointerdown','focusin'])document.addEventListener(type,intent,{capture:true,passive:true})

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
