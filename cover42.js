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
   const press=find('.press'),rail=find('#scores24')
   if(!press||!rail||!window.ccIcon42)return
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
   const quick=make('div','quick42');quick.setAttribute('role','navigation')
   quick.setAttribute('aria-label','축구 바로가기')
   for(const [label,key,url] of [['일정·순위','matches','#matches'],['해외파','players','/players/today/'],['선수 비교','compare','/players/compare/'],['이적시장','transfer','/transfer/'],['구단 찾기','teams','/teams/']]){
     const a=make('a',null,label);a.href=url;a.prepend(window.ccIcon42(key,23))
     if(key==='matches')a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&window.navTo){e.preventDefault();window.navTo('matches')}}
     quick.append(a)
   }
   lead.after(quick)
 }
 function sections(){
   const centre=find('#match-centre'),league=find('#league-choices')
   if(centre&&league){
     const tabs=choices('games42','경기 보기',[['day','주요 경기'],['fixtures','리그 일정'],['table','순위표'],['calendar','달력'],['leaders','개인 순위']],key=>{centre.dataset.mode=key;window.ccSeason47?.(key)})
     centre.querySelector('.head21').after(tabs)
     const showFixtures=()=>{if(centre.dataset.mode==='day')tabs.children[1].click()}
     for(const a of document.querySelectorAll('a[data-nav=matches],#quick42 a[href="#matches"]'))a.addEventListener('click',showFixtures)
     window.addEventListener('hashchange',()=>{if(location.hash==='#matches')showFixtures()})
     const view=new URLSearchParams(location.search).get('view')
     tabs.children[view==='calendar'?3:view==='leaders'?4:location.hash==='#matches'?1:0].click()
   }
   const players=find('.expats21')
   if(players){
     const fold=make('details','details42'),title=make('summary',null,'해외파 일정과 기록')
     players.before(fold);fold.append(title,players)
   }
   const videos=find('#sg-videos-sec')
   if(videos){
     const room=choices('moreHome42','더 둘러보기',[['video','영상'],['magazine','매거진'],['tools','게임·도구']],key=>{home.dataset.room=key})
     videos.before(room);room.firstChild.click()
   }
   const install=find('#install34')
   if(install)home.append(install)
 }
 function init(){cover();sections()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init)
 else init()
})()
