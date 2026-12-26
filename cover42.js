(()=>{
 'use strict'
 const home=document.querySelector('#sg-home')
 if(!home)return
 const find=q=>home.querySelector(q)
 function make(tag,id,label){
   const el=document.createElement(tag)
   if(id)el.id=id
   if(label)el.textContent=label
   return el
 }
 function button(label,fn,icon){
   const b=make('button')
   b.type='button';b.onclick=fn
   if(icon){b.append(window.ccIcon42(icon));b.setAttribute('aria-label',label)}
   else b.textContent=label
   return b
 }
 function choices(id,label,options,select){
   const box=make('div',id)
   box.setAttribute('role','group');box.setAttribute('aria-label',label)
   box.className='switch42'
   for(const [key,title] of options){
     const b=button(title,()=>{
       for(const child of box.children)child.setAttribute('aria-pressed',String(child===b))
       select(key)
     })
     box.append(b)
   }
   return box
 }
 function cover(){
   const press=find('.press')
   if(!press||!window.ccIcon42)return
   const lead=find('#lead42')
   if(!lead)return
   const items=[...press.querySelectorAll('a.feature,.press-list a[id]')]
   let current=0,touch
   const bar=make('div','slide42'),count=make('span')
   const reduce=matchMedia('(prefers-reduced-motion: reduce)')
   let paused=reduce.matches,visible=false,hover=false,started=0,left=8500,timer
   const play=button('',()=>{paused=!paused;resume()})
   play.className='play117'
   const progress=make('i')
   progress.className='progress117'
   const prev=button('이전 기사',()=>show(current-1),'prev')
   const next=button('다음 기사',()=>show(current+1),'next')
   const toggle=make('div')
   toggle.append(play)
   bar.append(count,progress,toggle,prev,next)
   function resume(){
     if(timer){clearTimeout(timer);timer=0;left=Math.max(0,left-(performance.now()-started))}
     const running=visible&&!paused&&!hover&&!document.hidden&&press.dataset.cover==='ready'&&
       !press.contains(document.activeElement?.closest('a'))&&!document.querySelector('dialog[open]')
     play.title=paused?'자동 전환 재생':'자동 전환 정지'
     play.setAttribute('aria-label',play.title)
     play.classList.toggle('stopped',paused)
     press.classList.toggle('running117',running)
     if(running){
       started=performance.now()
       timer=setTimeout(()=>{timer=0;show(current+1,false)},left)
     }
   }
   const monitor=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()})
   monitor.observe(press)
   new MutationObserver(resume).observe(press,{attributes:true,attributeFilter:['data-cover']})
   reduce.addEventListener('change',()=>{paused=reduce.matches;resume()})
   document.addEventListener('visibilitychange',resume)
   document.addEventListener('toggle',e=>{if(e.target.matches?.('dialog'))resume()},true)
   press.addEventListener('focusin',e=>{if(e.target.closest('a')){paused=true;resume()}})
   press.addEventListener('focusout',()=>queueMicrotask(resume))
   for(const btn of press.querySelectorAll('.go21')){
     btn.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=true;resume()}}
     btn.onpointerleave=()=>{hover=false;resume()}
   }
   const status=make('span','storyStatus42')
   status.setAttribute('aria-live','polite')
   press.append(bar,status)
   for(const item of items){
     item.querySelector('img')?.setAttribute('draggable','false')
   }
   function show(i,manual=true){
     clearTimeout(timer);timer=0;left=8500
     progress.replaceChildren(make('b'))
     current=(i+items.length)%items.length
     items.forEach((a,j)=>{
       a.setAttribute('aria-hidden',String(current!==j))
       a.tabIndex=current===j?0:-1
       a.inert=current!==j
     })
     count.textContent='0'+(current+1)+' / 0'+items.length
     resume()
     if(manual)status.textContent=items[current].querySelector('strong,b')?.textContent||''
   }
   if(items.length){
     show(0)
     press.addEventListener('keydown',e=>{
       if(press.dataset.cover!=='ready'||!['ArrowLeft','ArrowRight'].includes(e.key))return
       e.preventDefault()
       const active=items.includes(document.activeElement)
       show(current+(e.key==='ArrowLeft'?-1:1))
       if(active)items[current].focus({preventScroll:true})
     })
     press.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true})
     press.addEventListener('touchend',e=>{
       if(press.dataset.cover!=='ready'||!touch||e.touches.length)return
       const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
       if(Math.abs(dx)>45&&Math.abs(dx)>1.5*Math.abs(dy)){
         if(e.cancelable)e.preventDefault()
         show(current+(dx<0?1:-1))
       }
       touch=null
     },{passive:false})
   }
 }
 function sections(){
   const centre=find('#match-centre'),bar=find('.short153')
   if(!centre||!bar)return
   for(const a of bar.querySelectorAll('[data-icon]')){
     const icon=window.ccIcon42?.(a.dataset.icon,18)
     if(icon)a.prepend(icon)
   }
   const triggers=[...bar.querySelectorAll('[data-panel]')]
   const modes=[['fixtures','리그 일정'],['table','순위표'],['calendar','달력'],['leaders','개인 순위']]
   const tabs=choices('games42','경기 보기',modes,key=>{
     centre.dataset.mode=key
     for(const a of triggers)a.setAttribute('aria-expanded',String(key===a.dataset.panel))
     window.ccSeason47?.(key)
   })
   const close=centre.querySelector('.close153')
   centre.querySelector('.head21').after(tabs)
   let last
   function hide(restoreFocus){
     centre.hidden=true
     for(const a of triggers)a.setAttribute('aria-expanded','false')
     if(restoreFocus)last?.focus()
   }
   function open(key,focus,origin){
     const i=modes.findIndex(item=>item[0]===key)
     if(i<0)return
     last=origin||triggers[Number(key==='calendar')]
     centre.hidden=false
     tabs.children[i].click()
     if(focus){
       centre.focus({preventScroll:true})
       centre.scrollIntoView({block:'nearest',behavior:'instant'})
       if(centre.getBoundingClientRect().top<60)centre.scrollIntoView({block:'start',behavior:'instant'})
     }
   }
   for(const a of triggers)a.onclick=e=>{
     if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
     e.preventDefault()
     if(!centre.hidden&&centre.dataset.mode===a.dataset.panel)hide(true)
     else open(a.dataset.panel,true,a)
   }
   close.onclick=()=>hide(true)
   centre.addEventListener('keydown',e=>{
     if(e.key==='Escape'&&!centre.hidden){e.preventDefault();hide(true)}
   })
   const returning=window.ccReturn66?.list?.home138
   const view=new URLSearchParams(location.search).get('view')
   if(returning)open(returning.panel,false)
   else if(modes.some(([key])=>key===view)){
     open(view,false)
     requestAnimationFrame(()=>requestAnimationFrame(()=>centre.scrollIntoView({block:'start',behavior:'instant'})))
   }
 }
 function init(){cover();sections()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init)
 else init()
})()
