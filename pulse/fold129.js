// Home previews stay complete until their own expand control is ready.
;(()=>{
 'use strict'
 const home=document.getElementById('sg-home')
 if(!home)return
 const back=window.ccReturn66
 const saved=back?.list?.home138
 const controls=['#games42','#moreHome42','.hr-filters','#video-tabs78']
 function selected(group){
  const buttons=[...home.querySelectorAll(group+' button')]
  return buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')
 }
 back?.bind(()=>home.hidden?null:{home138:{
  details:!!home.querySelector('#details42')?.open,
  tabs:controls.map(selected),
  expanded:[...home.querySelectorAll('.fold129[aria-expanded=true]')].map(b=>b.getAttribute('aria-controls'))
 }})
 function restore(){
  if(!saved||!back.list||home.hidden)return
  const details=home.querySelector('#details42')
  if(details)details.open=saved.details===true
  controls.forEach((group,i)=>{
   const wanted=saved.tabs?.[i]
   if(Number.isInteger(wanted)&&wanted>=0&&selected(group)!==wanted)home.querySelectorAll(group+' button')[wanted]?.click()
  })
  back.ready()
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',restore,{once:true})
 else queueMicrotask(restore)
 const mobile=matchMedia('(max-width:760px)')
 function preview(list,label,more,extras,filters){
  if(!list)return
  const button=document.createElement('button')
  button.className='fold129'
  button.type='button'
  button.hidden=true
  if(!list.id)list.id='guides129'
  button.setAttribute('aria-controls',list.id)
  list.after(button)
  let expanded=false,choice,extra=[]
  let pending=saved?.expanded?.includes(list.id)
  function paint(){
   const active=mobile.matches&&extra.length>0
   list.classList.toggle('folded129',active&&!expanded)
   button.hidden=!active
   button.setAttribute('aria-expanded',String(expanded))
   button.textContent=expanded?label+' 접기':more(extra.length)
  }
  function refresh(){
   const current=filters?.querySelector('[aria-pressed=true]')
   if(choice!==current){choice=current;expanded=false}
   const next=extras(list,choice)
   for(const item of extra)if(!next.includes(item))item.classList.remove('extra129')
   for(const item of next)item.classList.add('extra129')
   extra=next
   // A narrower window must not hide the focused story or its bookmark.
   const focus=document.activeElement
   if(extra.includes(focus)||focus?.matches('.nr-save')&&extra.includes(focus.previousElementSibling))expanded=true
   if(!extra.length)expanded=false
   else if(pending&&back.list&&mobile.matches){
    expanded=true
    pending=false
   }
   paint()
  }
  button.onclick=event=>{
   expanded=!expanded
   paint()
   if(expanded&&!event.detail)extra[0]?.focus()
   if(!expanded&&button.getBoundingClientRect().top<80)button.scrollIntoView({block:'center',behavior:'instant'})
  }
  const observer=new MutationObserver(refresh)
  observer.observe(list,{childList:true,subtree:true,attributeFilter:['hidden']})
  if(filters)observer.observe(filters,{subtree:true,attributeFilter:['aria-pressed']})
  else observer.observe(list.parentElement,{childList:true}) // Special features arrive with the front page feed.
  mobile.addEventListener('change',refresh)
  refresh()
 }
 preview(home.querySelector('#hr-news-list'),'뉴스',n=>'뉴스 '+n+'건 더 보기',
  list=>[...list.querySelectorAll('a.hr-news:not([hidden])')].slice(2),home.querySelector('.hr-filters'))
 preview(home.querySelector('#analysis21 .read21'),'가이드',n=>'축구 가이드 '+n+'편 보기',
  list=>home.querySelector('#special77 a')?[...list.querySelectorAll('a')]:[])
 // In the mixed view keep one of each format. The other tabs have their own paging.
 preview(home.querySelector('#sg-videos-grid'),'영상',n=>'영상 '+n+'개 더 보기',(list,tab)=>{
  if(tab?.dataset.tab!=='both')return []
  const seen=new Set()
  return [...list.querySelectorAll('.video78[data-kind]')].filter(card=>{
   if(seen.has(card.dataset.kind))return true
   seen.add(card.dataset.kind)
   return false
  })
 },home.querySelector('#video-tabs78'))
})()
