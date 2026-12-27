// Load the YouTube player only after a deliberate play request.
;(()=>{
 'use strict'
 const page=document.querySelector('.watch173')
 const id=page?.dataset.video
 if(!/^[\w-]{11}$/.test(id||''))return
 const title=page.querySelector('h1').textContent
 const screen=page.querySelector('.screen173')
 const poster=screen.querySelector('a')
 poster.removeAttribute('target')
 poster.setAttribute('role','button')
 poster.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();poster.click()}})
 poster.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  const player=document.createElement('iframe')
  player.title=title+' · YouTube'
  player.allow='accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen'
  player.allowFullscreen=true
  player.referrerPolicy='strict-origin-when-cross-origin'
  player.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1'
  screen.replaceChildren(player)
  player.focus({preventScroll:true})
 })
 page.querySelectorAll('img').forEach(image=>{
  function fallback(){
   if(image.hasAttribute('srcset')){image.removeAttribute('srcset');return}
   image.hidden=true
  }
  image.addEventListener('error',fallback)
  if(image.complete&&!image.naturalWidth)fallback()
 })
 function shield(hide){
  document.documentElement.toggleAttribute('data-shield173',hide)
  if(hide&&screen.querySelector('iframe'))screen.replaceChildren(poster)
 }
 const sync=()=>{
  try{shield(JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on===true)}catch{shield(false)}
 }
 sync()
 document.addEventListener('cc-spoiler',sync)
 addEventListener('storage',sync)
 page.querySelector('.shield173 button').onclick=()=>{shield(false);poster.focus({preventScroll:true})}
 const copy=page.querySelector('.actions173 button')
 const status=page.querySelector('[role=status]')
 const url=document.querySelector('link[rel=canonical]').href
 copy.hidden=false
 copy.onclick=async()=>{
  try{
   await navigator.clipboard.writeText(url)
   status.textContent='링크를 복사했어요.'
  }catch{
   const field=document.createElement('input')
   field.setAttribute('aria-label','복사할 영상 주소')
   field.readOnly=true
   field.value=url
   status.replaceChildren(field)
   field.select()
  }
 }
})()
