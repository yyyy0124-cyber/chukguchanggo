// The home strip and the daily match panel follow the same clock (KST).
;(()=>{
 'use strict'
 const phase=(state,minutes,live=false)=>{
  if(live)return 'live'
  // Count from kickoff: archived data often lacks a reliable final-whistle timestamp.
  if(state==='post')return minutes>=0&&minutes<360?'result':'past'
  if(minutes>=0)return minutes<180||state==='in'&&minutes<300?'waiting':'past'
  return minutes>=-90?'soon':'next'
 }
 // At sunrise keep the finished 18:00–06:00 block until noon in Seoul.
 function morning(kick,now){
  const local=now+9*3600000,midnight=local-local%86400000,elapsed=local-midnight
  const start=midnight-15*3600000
  return elapsed>=6*3600000&&elapsed<12*3600000&&kick>=start&&kick<start+12*3600000
 }
 const order={live:0,soon:1,waiting:2,result:3,next:4,past:5}
 const rank=g=>g.tonight?2.5:order[g.phase]
 function daypart(now){
  const hour=new Date(now+32400000).getUTCHours()
  return hour<6||hour>=18?'night':hour<12?'morning':'day'
 }
 function compare(a,b){
  const byTime=a.t.localeCompare(b.t)
  return rank(a)-rank(b)||Number(!!b.favorite)-Number(!!a.favorite)||
   (a.phase==='result'?-byTime:byTime)||(a.name||'').localeCompare(b.name||'','ko')
 }
 function select(rows,today,tomorrow,shielded=false){
  const recap=rows.filter(g=>g.morning)
  if(recap.length){
   const urgent=rows.filter(g=>!g.morning&&order[g.phase]<=order.result)
   const rank=(a,b)=>Number(b.favorite)-Number(a.favorite)||
    (!shielded&&(b.points-a.points||Number(b.rating)-Number(a.rating)))||compare(a,b)
   return [...urgent.sort(compare),...recap.sort(rank)]
  }
  const sorted=rows.filter(x=>x.phase!=='past').sort(compare)
  const picks=new Set(),seen=new Set()
  const close=sorted.filter(g=>g.phase!=='next'||g.t.startsWith(today)||g.t.startsWith(tomorrow))
  const fresh=g=>(g.ids||[g.id]).some(id=>!seen.has(id))
  const remember=g=>{for(const id of g.ids||[g.id])seen.add(id)}
  for(const g of sorted){
   if(g.favorite&&g.phase==='next'&&fresh(g)){picks.add(g);remember(g)}
  }
  // When no fixture is close, one upcoming date per player is enough.
  const pool=new Set(close)
  if(!close.length){
   for(const g of sorted)if(fresh(g)){pool.add(g);remember(g)}
  }
  for(const g of picks)pool.add(g)
  // The next match for each favorite takes precedence over their later dates.
  return [...pool].sort((a,b)=>a.phase==='next'&&b.phase==='next'&&!!a.tonight===!!b.tonight?
    Number(picks.has(b))-Number(picks.has(a))||compare(a,b):compare(a,b)).slice(0,12)
 }
 const api={phase,compare,select,morning,daypart}
 if(typeof module==='object'&&module.exports)module.exports=api
 else window.ccHomePriority=api
})()
