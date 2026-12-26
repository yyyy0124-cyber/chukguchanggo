// Use only the six entries already kept in the browser's optional recent history.
;(()=>{
 const shelf=document.getElementById('tools123')
 if(!shelf)return
 const list=shelf.querySelector('.links123'),defaults=[...list.children]
 const names=new Map(defaults.map(a=>[a.pathname,a.querySelector('b').textContent]))
 const label=shelf.querySelector('h2'),store='cc.recent.v1'
 function render(){
  let items=[]
  try{
   const history=JSON.parse(localStorage.getItem(store))
   if(history?.enabled!==false&&Array.isArray(history?.items))items=history.items.slice(0,6)
  }catch{}
  const seen=new Set([...document.querySelectorAll('#play100 a')].map(a=>a.pathname)),now=Date.now()
  const frequent=items.filter(x=>{
   if(typeof x?.path!=='string'||!/^\/tools\/[a-z0-9-]+\/$/.test(x?.path)||typeof x.title!=='string'||!x.title.trim()||
      !Number.isSafeInteger(x.visits)||x.visits<2||!Number.isFinite(x.time)||now<x.time||now-x.time>=30*86400000||seen.has(x.path))return false
   seen.add(x.path);return true
  }).sort((a,b)=>b.visits-a.visits||b.time-a.time)
  const links=frequent.slice(0,4).map(x=>{
   const a=defaults[0].cloneNode(true)
   a.href=x.path
   a.querySelector('b').textContent=names.get(x.path)||x.title.split(/[—|]/)[0].trim().slice(0,55)
   a.querySelector('small').textContent='이 브라우저에서 '+x.visits+'회'
   return a
  })
  label.textContent=links.length?'자주 쓴 도구와 추천':'추천 축구 도구'
  if(links.length===4)label.textContent='자주 쓴 축구 도구'
  list.replaceChildren(...links,...defaults.filter(a=>!seen.has(a.pathname)).slice(0,4-links.length))
 }
 render()
 addEventListener('storage',e=>{if(!e.key||e.key===store)render()})
 addEventListener('pageshow',e=>{if(e.persisted)render()})
 document.addEventListener('cc-history',render)
})()
