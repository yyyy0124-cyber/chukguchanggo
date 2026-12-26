// Shared controls for the briefing, competition directory and video library.
;(()=>{
 'use strict'
 if(window.cc103)return
 const el=(tag,text,cls)=>{
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(text!=null)n.textContent=text
  return n
 }
 const add=(n,...parts)=>{n.append(...parts.filter(Boolean));return n}
 const div=(cls,...parts)=>add(el('div',null,cls),...parts)
 const note=t=>el('p',t,'note103')
 const card=(title,...parts)=>add(el('section',null,'card103'),title&&el('h2',title),...parts)
 function link(url,title,sub){
  const a=el('a',null,'link103')
  if(/^\/(?!\/)[^\\]*$/.test(url))a.href=url
  else if(/^https:\/\/[a-z0-9.-]+\//i.test(url)){
   a.href=url;a.target='_blank';a.rel='noopener noreferrer'
  }
  return add(a,div('',el('strong',title),sub&&el('small',sub)),el('span',a.target?'↗':'›'))
 }
 function button(text,fn){
  const b=el('button',text)
  b.type='button';b.onclick=fn
  return b
 }
 function select(label,items,value,change){
  const s=el('select')
  s.setAttribute('aria-label',label)
  for(const [id,text] of items)s.add(new Option(text,id))
  if(items.some(([id])=>id===value))s.value=value
  s.onchange=()=>change(s.value)
  return s
 }
 function tabs(label,items,value,change){
  const group=div('tabs103')
  group.setAttribute('role','group');group.setAttribute('aria-label',label)
  for(const [id,text] of items){
   const b=button(text,()=>{
    for(const other of group.children)other.setAttribute('aria-pressed',String(other===b))
    change(id)
   })
   b.setAttribute('aria-pressed',String(value===id))
   group.append(b)
  }
  return group
 }
 const data=new Map()
 function load(path){
  if(!data.has(path)){
   const get=window.ccBroadcast&&path==='/teams/data41/subscriptions/index.json'?window.ccBroadcast.json(path):
    fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(9000)}).then(r=>{if(!r.ok)throw Error();return r.json()})
   data.set(path,get.catch(e=>{data.delete(path);throw e}))
  }
  return data.get(path)
 }
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 const hidden=()=>read('cc.spoiler.v1')?.on===true
 function protect(content){
  const warning=note('결과 숨김이 켜져 있어요. 설정에서 해제하면 볼 수 있어요.')
  content.before(warning)
  const check=()=>{content.hidden=hidden();warning.hidden=!content.hidden}
  check()
  document.addEventListener('cc-spoiler',check)
  for(const type of ['storage','pageshow'])addEventListener(type,check)
 }
 const date=t=>t.slice(5,10).replace('-','.')+' '+t.slice(11,16)
 const ko=t=>window.ccKo44?.(t)||t
 const stamp=t=>Date.parse(t+(t?.length===16?':00+09:00':''))
 if(!document.querySelector('link[href^="/insights/hub103.css"]')){
  const sheet=el('link')
  sheet.rel='stylesheet';sheet.href='/insights/hub103.css?v=132';document.head.append(sheet)
 }
 window.cc103={el,add,div,note,card,link,button,select,tabs,load,read,hidden,protect,date,ko,stamp}
})()
