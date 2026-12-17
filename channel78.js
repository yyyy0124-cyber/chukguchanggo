(()=>{
 'use strict'
 const section=document.getElementById('sg-videos-sec')
 const grid=document.getElementById('sg-videos-grid')
 const tabs=document.getElementById('video-tabs78')
 const more=document.getElementById('video-more78')
 if(!section||!grid||!tabs||!more)return
 const channel='UCrnWcWwlBUSvYra46zPqK_w'
 const kinds=['videos','shorts']
 const data={videos:[],shorts:[]}
 const valid=v=>v&&/^[a-zA-Z0-9_-]{11}$/.test(v.id)&&typeof v.title==='string'&&v.title.trim()
 for(const row of window.SG_VIDEOS||[])if(valid(row)&&kinds.includes(row.format))data[row.format].push(row)
 let choice='both',limit=4,last=0,loading=false,visible=false
 const el=(tag,cls,text)=>{
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(text)n.textContent=text
  return n
 }
 function card(v,short){
  const a=el('a','video78'),image=el('img'),pic=el('span','thumb78'),body=el('span','caption78')
  a.href='https://www.youtube.com/'+(short?'shorts/':'watch?v=')+v.id
  a.target='_blank';a.rel='noopener noreferrer'
  a.dataset.kind=short?'shorts':'videos'
  image.alt='';image.loading='lazy';image.decoding='async'
  const src='https://i.ytimg.com/vi/'+v.id+'/'
  image.src=src+(short?'oar1.jpg':'mqdefault.jpg')
  image.onerror=()=>{
   if(image.src.endsWith('hqdefault.jpg')){image.remove();pic.textContent='▶';return}
   image.src=src+'hqdefault.jpg'
  }
  pic.append(image)
  if(!short&&/^(?:\d+:)?\d{1,2}:[0-5]\d$/.test(v.duration))pic.append(el('small','length78',v.duration))
  body.append(el('small','',short?'쇼츠':'롱폼'),el('strong','',v.title))
  a.append(pic,body)
  return a
 }
 function draw(){
  const rows=choice==='both'?[...data.videos.slice(0,2),...data.shorts.slice(0,2)]:data[choice].slice(0,limit)
  grid.replaceChildren(...rows.map(v=>card(v,data.shorts.includes(v))))
  for(const b of tabs.children)b.setAttribute('aria-pressed',choice===b.dataset.tab)
  more.hidden=choice==='both'||data[choice].length<=4
  if(!more.hidden)more.textContent=limit>=data[choice].length?'접기':(choice==='videos'?'롱폼':'쇼츠')+' 더 보기'
  const link=section.querySelector('.sg-more')
  if(link){
   link.href='https://www.youtube.com/channel/'+channel+(choice==='both'?'':'/'+choice)
   link.textContent=(choice==='both'?'채널':choice==='videos'?'롱폼':'쇼츠')+' 전체 보기 →'
  }
 }
 for(const b of tabs.children)b.onclick=()=>{choice=b.dataset.tab;limit=4;draw()}
 more.onclick=()=>{
  const fold=limit>=data[choice].length
  limit=fold?4:limit+4;draw()
  if(fold)tabs.querySelector('[aria-pressed=true]').focus()
 }
 async function refresh(){
  if(!visible||document.hidden||loading||Date.now()-last<600000)return
  loading=true
  try{
   const r=await fetch('/news/youtube.json',{cache:'no-cache',signal:AbortSignal.timeout(7000)})
   if(!r.ok)return
   const feed=await r.json()
   if(feed?.channel!==channel)return
   const seen=new Set()
   for(const kind of kinds){
    const incoming=feed[kind]
    if(!Array.isArray(incoming))continue
    const rows=incoming.filter(v=>{
     if(!valid(v)||seen.has(v.id))return false
     seen.add(v.id);return true
    }).slice(0,12)
    if(rows.length)data[kind]=rows
   }
   last=Date.now();draw()
  }catch{}finally{loading=false}
 }
 draw()
 if(window.IntersectionObserver){
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()},{rootMargin:'500px'}).observe(section)
 }else{visible=true;refresh()}
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('online',refresh)
 setInterval(refresh,600000)
})()
