// Mask result-bearing sections before first paint. A reveal lasts only for this page.
;(()=>{
 'use strict'
 const root=document.documentElement
 function enabled(){try{return JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on===true}catch{return false}}
 const protect=on=>root.classList.toggle('cover99',on)
 protect(enabled())
 addEventListener('storage',e=>{if(!e.key||e.key==='cc.spoiler.v1')protect(enabled())})
 addEventListener('pageshow',e=>{if(e.persisted)protect(enabled())})
 document.addEventListener('cc-spoiler',e=>protect(e.detail))
 document.addEventListener('DOMContentLoaded',()=>{
  const club=name=>window.ccKo44?.(name)||name
  const pair=title=>title.split(' vs ').map(club).join(' vs ')
  for(const n of document.querySelectorAll('.game99 b,.score99 > b'))n.textContent=club(n.textContent)
  // Older match cards carry the date and competition in a separate <small>.
  for(const n of document.querySelectorAll('.entry99[href^="/records/matches/"] > span')){
   const title=n.firstChild
   if(title?.nodeType===Node.TEXT_NODE&&title.data.includes(' vs '))title.data=pair(title.data)
  }
  for(const n of document.querySelectorAll('[data-scorer]'))n.textContent=window.ccPlayerName?.(n.textContent)||n.textContent
  const search=document.querySelector('.find104 input')
  if(search)search.oninput=()=>{
   const clean=s=>s.replace(/\s+/g,'').toLowerCase()
   const rows=[...document.querySelectorAll('.row104')]
   for(const row of rows)row.hidden=!clean(row.textContent).includes(clean(search.value))
   search.parentNode.nextElementSibling.hidden=rows.some(row=>!row.hidden)
  }
  const id=location.pathname.match(/^\/records\/matches\/(\d+)\/$/)?.[1]
  const heading=id&&document.querySelector('#book99 header h1')
  if(heading&&heading.textContent.includes(' vs ')){
   const old=heading.textContent
   heading.textContent=pair(old)
   if(document.title.startsWith(old))document.title=heading.textContent+document.title.slice(old.length)
  }
  if(id)fetch('/records/rematches140.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(data=>{
   const next=data?.older?.[id]
   if(!next||!/^\d+$/.test(next[1])||!(Date.parse(next[2]+':00+09:00')>Date.now()))return
   const entry=document.createElement('a')
   entry.href='/match/?fixture='+next[1]
   entry.textContent='다음 맞대결 · '+next[2].slice(0,10).replaceAll('-','.')+' ›'
   document.querySelector('#book99 header')?.append(document.createTextNode('　'),entry)
  }).catch(()=>{})
  const results=document.querySelector('#book99 [data-results]')
  if(results){
   const b=document.createElement('button')
   b.className='reveal99'
   b.textContent='이 페이지에서만 결과 보기'
   b.onclick=()=>{protect(false);results.tabIndex=-1;results.focus({preventScroll:true})}
   results.before(b)
  }
  // A season search can land directly on the requested career statistic.
  const bars=[...document.querySelectorAll('#book99 details.bars99')]
  const metrics=['apps','goals','assists']
  function openMetric(){
   const selected=metrics.indexOf(location.hash.slice(1))
   if(!bars[selected])return
   bars.forEach((bar,i)=>{bar.open=i===selected})
   const panel=bars[selected]
   panel.style.scrollMarginTop='90px'
   if(!root.classList.contains('cover99'))panel.scrollIntoView({block:'start'})
  }
  if(bars.length){
   openMetric()
   addEventListener('hashchange',openMetric)
  }
  const bar=document.querySelector('#recent99 .switch99')
  if(!bar)return
  const groups=[...document.querySelectorAll('#recent99 [data-period]')]
  if(groups.length<2)return
  const show=i=>groups.forEach((group,j)=>{
   group.hidden=i!==j
   bar.children[j].setAttribute('aria-pressed',String(j===i))
  })
  groups.forEach((group,j)=>{
   const b=document.createElement('button')
   b.textContent='최근 '+group.dataset.period+'경기'
   b.onclick=()=>show(j)
   bar.append(b)
  })
  show(0)
 })
})()
