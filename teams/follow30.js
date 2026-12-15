(()=>{
 'use strict'
 const clubs=window.ccClubs30,key='cc.favoriteClubs.v1'
 if(!clubs)return
 const valid=id=>typeof id==='string'&&Object.hasOwn(clubs,id)
 for(const c of Object.values(clubs))if(c.mark)window.ccMark?.add(c.name,...c.mark)
 const chosen=()=>{
  try {const ids=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(ids)?[...new Set(ids.filter(valid))]:[]}
  catch{return []}
 }
 const update=()=>{
  const ids=chosen()
  document.querySelectorAll('[data-follow-club]').forEach(btn=>{
   const on=ids.includes(btn.dataset.followClub)
   btn.setAttribute('aria-pressed',String(on))
   btn.textContent=btn.classList.contains('mini30')?(on?'★':'☆'):(on?'★ 관심 구단 해제':'☆ 관심 구단 추가')
  })
  document.dispatchEvent(new CustomEvent('cc-clubs',{detail:ids}))
 }
 function toggle(id){
  if(!valid(id))return null
  const ids=chosen(),was=ids.includes(id)
  try{localStorage.setItem(key,JSON.stringify(was?ids.filter(x=>x!==id):[id,...ids]))}
  catch{return null}
  update()
  return !was
 }
 function star(id,mini=false){
  const b=document.createElement('button')
  b.type='button';b.className='follow30'+(mini?' mini30':'')
  b.dataset.followClub=id;b.setAttribute('aria-label',clubs[id].name+' 관심 구단')
  b.addEventListener('click',()=>{
   if(toggle(id)===null){b.textContent='저장 불가';b.setAttribute('aria-label','브라우저 저장 공간을 확인해 주세요')}
  })
  return b
 }
 const stories=(c,ps)=>[...(c.news||[]),...ps.filter(p=>p.club===c.name).flatMap(p=>p.news||[])].filter(n=>n.title&&n.date&&/^https:\/\/[\w.-]+\/|^\/(?:news|mag)\//.test(n.url)).sort((a,b)=>b.date.localeCompare(a.date))
 const next=(c,ps)=>{
  const matches=ps.filter(p=>p.club===c.name).flatMap(p=>p.fixtures||[]).map(g=>[g.kickoff,g.opponent,g.venue])
  return [...matches,...(c.next||[])].filter(g=>Date.parse(g[0])>Date.now()).sort((a,b)=>a[0].localeCompare(b[0]))
 }
 window.ccFollowing={chosen,star,update,stories,next,toggle}
 window.addEventListener('storage',e=>{if(!e.key||e.key===key)update()})
 window.addEventListener('pageshow',update)
})()
