// Shared by the news desk, home and MY. No preferences are sent to news providers.
;(()=>{
 'use strict'
 const rules=typeof module==='object'&&module.exports?require('../news-filters.js'):window.SGNewsFilters
 const day=86400000
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
 const terms=s=>s.trim().split(/\s+/).map(norm).filter(Boolean)
 const matches=(text,query)=>{
  const parts=terms(query)
  return parts.length?parts.every(t=>text.includes(t)):!query.trim()
 }
 function label(ms,dayOnly,now=Date.now()){
  const min=Math.floor((now-ms)/60000)
  if(!dayOnly&&min<1440)return min<1?'방금 전':min<60?min+'분 전':Math.floor(min/60)+'시간 전'
  return new Date(ms+9*3600000).toISOString().slice(0,10).replaceAll('-','.')
 }
 // Compare with the lead only. Never chain unrelated matches via a third headline.
 function signature(title){
  const plain=(rules?.canonical(title)||title).normalize('NFKC').toLowerCase().replace(/^\s*[\[【][^\]】]{1,14}[\]】]\s*/u,'')
   .replace(/(\d)\s*[-–:]\s*(?=\d)/g,'$1대')
  const key=norm(plain), nums=(plain.match(/\d+/g)||[]).join(',')
  const words=new Set((plain.match(/[\p{L}\p{N}]+/gu)||[]).map(w=>w.replace(/^(.{2,})(은|는|을|를|이|가|의|에서|으로|와|과)$/u,'$1')).filter(w=>w.length>1))
  const pairs=new Set(Array.from({length:key.length-1},(_,i)=>key.slice(i,i+2)))
  return {key,nums,words,pairs,stage:rules?.transferStage(title)||''}
 }
 function similar(a,b){
  if(!a.key||!b.key||a.nums!==b.nums||a.stage!==b.stage)return false
  if(a.key===b.key)return true
  if(Math.min(a.key.length,b.key.length)<10)return false
  let common=0
  for(const w of a.words)if(b.words.has(w))common++
  if(common>=4&&common>=.72*Math.max(a.words.size,b.words.size))return true
  if(common<2)return false
  let pairs=0
  for(const p of a.pairs)if(b.pairs.has(p))pairs++
  return pairs>=.74*Math.max(a.pairs.size,b.pairs.size)
 }
 function group(rows){
  const groups=[]
  for(const x of rows){
   const sig=x.sig||signature(x.title)
   const g=groups.find(g=>Math.abs(g.lead.ms-x.ms)<=36*3600000&&similar(g.sig,sig))
   if(g)g.related.push(x)
   else groups.push({lead:x,sig,related:[]})
  }
  return groups
 }
 function safe(url){
  if(typeof url!=='string'||!/^https:\/\/|^\/(?:news|mag)\//i.test(url))return false
  try{const u=new URL(url,'https://chukguchanggo.com');return u.protocol==='https:'&&!u.username&&!u.password&&!url.includes('\\')}catch{return false}
 }
 if(typeof module==='object'&&module.exports){module.exports={label,group,norm,matches,signature,safe};return}
 const key='cc.news.',readKey=key+'read',savedKey=key+'saved'
 function get(k){
  try{const x=JSON.parse(localStorage.getItem(k));if(Array.isArray(x))return x}catch{}
  return []
 }
 function set(k,value){
  try{localStorage.setItem(k,JSON.stringify(value));return true}catch{notice('브라우저 저장 공간과 설정을 확인해 주세요.');return false}
 }
 const el=(tag,text,cls)=>{
  const element=document.createElement(tag)
  if(text)element.textContent=text
  if(cls)element.className=cls
  return element
 }
 const note=el('div','','nr-notice')
 note.setAttribute('role','status')
 document.body.append(note)
 let timer
 function notice(text){
  note.textContent=text
  clearTimeout(timer)
  timer=setTimeout(()=>{note.textContent=''},2600)
 }
 const enabled=()=>{try{return JSON.parse(localStorage.getItem('cc.recent.v1'))?.enabled!==false}catch{return false}}
 const saved=()=>get(savedKey).filter(x=>safe(x?.url)&&typeof x.title==='string'&&typeof x.from==='string'&&Number.isFinite(x.ms)&&Math.abs(x.ms)<8e15)
 const reads=()=>enabled()?get(readKey).filter(x=>safe(x?.url)&&x.at>Date.now()-30*day):[]
 const canonical=url=>{
  const u=new URL(url,location.href)
  return u.origin===location.origin?u.pathname+u.search+u.hash:u.href
 }
 function mark(ev){
  if(ev.defaultPrevented||ev.button>1||!enabled())return
  const a=ev.target.closest('a.nr-story')
  if(!a)return
  const url=canonical(a.href)
  if(!safe(url))return
  const list=[{url,at:Date.now()},...reads().filter(x=>x.url!==url)].slice(0,200)
  try{localStorage.setItem(readKey,JSON.stringify(list))}catch{return}
  repaint()
 }
 for(const type of ['click','auxclick'])document.addEventListener(type,mark)
 const shelf=document.getElementById('saved-news')
 function repaint(){
  const bookmarks=new Set(saved().map(x=>x.url)),seen=new Set(reads().map(x=>x.url))
  for(const a of document.querySelectorAll('a.nr-story')){
   const url=canonical(a.href)
   a.classList.toggle('nr-read',seen.has(url))
   const b=a.nextElementSibling
   if(!b?.classList.contains('nr-save'))continue
   const on=bookmarks.has(url)
   b.setAttribute('aria-pressed',String(on))
   b.title=on?'저장 해제':'MY에 저장'
   b.setAttribute('aria-label',b.title+' · '+b.dataset.headline)
  }
  for(const x of document.querySelectorAll('[data-news-count]'))x.textContent=bookmarks.size
 }
 function bookmark(a,x){
  a.classList.add('nr-story')
  const b=el('button','','nr-save')
  b.type='button'
  b.dataset.headline=window.ccNewsTitle(x.title)
  b.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/></svg>'
  b.onclick=()=>{
   const url=canonical(a.href),entries=saved()
   if(!safe(url))return notice('이 주소는 저장할 수 없어요.')
   const on=entries.some(v=>v.url===url)
   const entry={url,title:x.title,from:x.from||'외부 기사',ms:x.ms,dayOnly:!!x.dayOnly,unknownTime:!!x.unknownTime}
   if(!set(savedKey,on?entries.filter(v=>v.url!==url):[entry,...entries]))return
   const index=shelf?[...shelf.querySelectorAll('.nr-save')].indexOf(b):-1
   sync()
   if(index>=0){
    const buttons=shelf.querySelectorAll('.nr-save')
    ;(buttons[index]||buttons[index-1]||shelf.querySelector('a')).focus({preventScroll:true})
   }
   notice(on?'저장을 해제했어요.':'MY에 기사를 저장했어요.')
  }
  return b
 }
 function timestamp(x){
  if(x.unknownTime)return el('span','시각 미제공')
  const d=new Date(x.ms),t=el('time',label(x.ms,x.dayOnly))
  t.dateTime=x.dayOnly?label(x.ms,true).replaceAll('.','-'):d.toISOString()
  if(!x.dayOnly){
   t.dataset.newsMs=x.ms
   t.title=d.toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' 한국시간'
  }
  return t
 }
 function tick(){
  if(document.hidden)return
  for(const t of document.querySelectorAll('time[data-news-ms]')){
   const value=label(Number(t.dataset.newsMs),false)
   if(t.textContent!==value)t.textContent=value
  }
 }
 setInterval(tick,60000)
 document.addEventListener('visibilitychange',tick)
 function row(x,category){
  const box=el('div','','nr-row'),a=el('a'),meta=el('small'),strong=el('strong')
  a.href=x.url
  if(a.origin!==location.origin){a.target='_blank';a.rel='noopener noreferrer'}
  if(category)meta.append(el('b',category))
  meta.append(document.createTextNode((x.from||'외부 기사')+' · '),timestamp(x))
  if(a.target)meta.append(' ↗')
  for(const part of window.ccNewsTitle(x.title).split(/(\d{1,2}[–-]\d{1,2})/))strong.append(/^\d{1,2}[–-]\d{1,2}$/.test(part)?el('span',part):document.createTextNode(part))
  a.append(meta,strong)
  box.append(a,bookmark(a,x))
  return box
 }
 function sync(){
  const history=get(readKey)
  if(history.length){
   const live=reads()
   if(live.length<history.length)try{localStorage.setItem(readKey,JSON.stringify(live))}catch{}
  }
  if(shelf){
   const list=shelf.querySelector('.nr-list'),items=saved()
   list.replaceChildren(...items.map(x=>row(x)))
   if(!items.length)list.append(el('p','뉴스 제목 옆의 책갈피를 누르면 이 브라우저에 저장돼요.'))
  }
  repaint()
 }
 window.addEventListener('storage',e=>{if(!e.key||[savedKey,readKey,'cc.recent.v1'].includes(e.key))sync()})
 window.addEventListener('pageshow',sync)
 document.addEventListener('cc-history',repaint)
 const pref=k=>get(key+k).filter(s=>typeof s==='string'&&s.trim())
 const store=(k,values)=>set(key+k,values)
 window.ccReader={el,norm,matches,group,signature,safe,bookmark,timestamp,row,repaint,pref,store,notice}
 sync()
})()
