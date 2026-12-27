(()=>{
 'use strict'
 const root=document.getElementById('world173')
 if(!root)return
 const next=root.querySelector('.next173')
 if(next){
  const time=Date.parse(next.querySelector('time').dateTime)
  const expire=()=>{
   const left=time-Date.now()
   if(left>0)setTimeout(expire,Math.min(left,2147483647))
   else next.hidden=true
  }
  expire()
 }
 const button=root.querySelector('.crumb173 button'),status=root.querySelector('[role=status]')
 const url=document.querySelector('[rel=canonical]').href
 if(!navigator.share&&!navigator.clipboard)return
 button.hidden=false
 button.textContent=navigator.share?'공유':'링크 복사'
 let timer
 button.addEventListener('click',async()=>{
  try{
   if(navigator.share){
    await navigator.share({title:document.title,url})
    return
   }
   await navigator.clipboard.writeText(url)
   status.textContent='링크를 복사했어요.'
  }catch(error){
   if(error.name==='AbortError')return
   status.textContent='주소창에서 링크를 복사해 주세요.'
  }
  clearTimeout(timer)
  timer=setTimeout(()=>{status.textContent=''},3000)
 })
})()
