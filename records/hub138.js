// The complete directory stays in the HTML for desktop and no-script visits.
;(()=>{
 'use strict'
 const book=document.getElementById('book99')
 const mobile=matchMedia('(max-width:760px)')
 const resume=window.ccReturn66?.list
 const specs=[
  ['players','선수','선수 이름이나 소속팀 검색',8],
  ['matches','경기','팀 이름, 대회 또는 날짜 검색',6],
  ['clubs104','구단','구단이나 리그 검색',8]
 ]
 const clean=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'').replaceAll('아스날','아스널')
 const create=(tag,cls,text)=>{
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text)el.textContent=text
  return el
 }
 const tabs=create('div','tabs138')
 tabs.setAttribute('role','tablist')
 tabs.setAttribute('aria-label','기록 종류')
 const pages=specs.map(([id,name,hint,size])=>{
  const panel=document.getElementById(id)
  if(!panel)return
  const items=Array.from(panel.querySelectorAll('.entry99'),a=>[a,clean(a.querySelector('span').textContent)])
  const tab=create('button','',name)
  tab.type='button'
  tab.id='tab138-'+id
  tab.setAttribute('role','tab')
  tab.setAttribute('aria-controls',id)
  tabs.append(tab)
  const input=create('input')
  input.type='search'
  input.autocomplete='off'
  input.maxLength=60
  input.placeholder=hint
  input.setAttribute('aria-label',hint)
  const count=create('span','count138')
  count.setAttribute('role','status')
  const empty=create('p','empty138','검색 결과가 없습니다.')
  const more=create('button','more138')
  more.type='button'
  more.setAttribute('aria-controls',id)
  const saved=resume?.panels?.[id]
  const limit=Number.isInteger(saved?.limit)?Math.min(items.length,Math.max(size,saved.limit)):size
  const term=typeof saved?.term==='string'?saved.term.slice(0,60):''
  const page={id,name,size,items,panel,tab,input,count,empty,more,limit,term}
  panel.querySelector('h2').append(count)
  panel.querySelector('h2').after(input,empty)
  panel.append(more)
  input.addEventListener('input',()=>{
   page.term=input.value
   page.limit=size
   paint(page)
  })
  more.addEventListener('click',e=>{
   const query=clean(page.term)
   const first=items.find(([a,key])=>a.hidden&&key.includes(query))?.[0]
   page.limit+=size
   paint(page)
   if(!e.detail||more.hidden)first?.focus({preventScroll:true})
  })
  tab.addEventListener('click',()=>choose(id))
  return page
 })
 if(pages.some(p=>!p))return
 const fromHash=()=>pages.find(p=>'#'+p.id===location.hash)?.id
 let active=fromHash()||pages.find(p=>p.id===resume?.active)?.id||pages[0].id
 function paint(p){
  const query=clean(p.term)
  let matches=0
  for(const [a,key] of p.items){
   const found=key.includes(query)
   if(found)matches++
   a.hidden=!found||matches>p.limit
  }
  if(p.input.value!==p.term)p.input.value=p.term
  p.count.textContent=matches+(p.id==='players'?'명':p.id==='matches'?'경기':'개 팀')
  p.empty.hidden=matches!==0
  p.more.hidden=matches<=p.limit
  p.more.textContent='더 보기 ('+Math.min(matches,p.limit)+' / '+matches+')'
 }
 function render(){
  const on=mobile.matches
  book.classList.toggle('mobile138',on)
  tabs.hidden=!on
  for(const p of pages){
   const selected=p.id===active
   p.panel.hidden=on&&!selected
   p.tab.tabIndex=selected?0:-1
   p.tab.setAttribute('aria-selected',String(selected))
   p.count.hidden=p.input.hidden=!on
   if(on){
    p.panel.setAttribute('role','tabpanel')
    p.panel.setAttribute('aria-labelledby',p.tab.id)
    paint(p)
   }else{
    p.panel.removeAttribute('role')
    p.panel.removeAttribute('aria-labelledby')
    p.empty.hidden=p.more.hidden=true
    for(const [a] of p.items)a.hidden=false
   }
  }
 }
 function choose(id){
  const outOfView=pages.find(p=>p.id===active).panel.getBoundingClientRect().top<tabs.offsetHeight
  active=id
  render()
  if(outOfView)document.getElementById(active).scrollIntoView({block:'start',behavior:'instant'})
  try{history.replaceState(history.state,'','#'+id)}catch{}
 }
 tabs.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault()
  const n=pages.length,i=pages.findIndex(p=>p.id===active)
  const p=pages[e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowRight'?1:-1)+n)%n]
  choose(p.id)
  p.tab.focus({preventScroll:true})
 })
 function jump(){
  active=fromHash()||pages[0].id
  render()
  if(mobile.matches&&fromHash())document.getElementById(active).scrollIntoView({block:'start',behavior:'instant'})
 }
 pages[0].panel.before(tabs)
 render()
 if(!resume&&fromHash()&&mobile.matches)jump()
 mobile.addEventListener('change',render)
 addEventListener('hashchange',jump)
 // Use the same per-entry opt-out and anchor alignment as the other directories.
 window.ccReturn66?.bind(()=>({
  active,panels:Object.fromEntries(pages.map(p=>[p.id,{term:p.term,limit:p.limit}]))
 }))
 window.ccReturn66?.ready()
})()
