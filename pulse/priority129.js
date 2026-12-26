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
 const order={live:0,soon:1,waiting:2,result:3,next:4,past:5}
 function compare(a,b){
  const byTime=a.t.localeCompare(b.t)
  return order[a.phase]-order[b.phase]||Number(!!b.favorite)-Number(!!a.favorite)||
   (a.phase==='result'?-byTime:byTime)||(a.name||'').localeCompare(b.name||'','ko')
 }
 function select(rows,today,tomorrow){
  const sorted=rows.filter(x=>x.phase!=='past').sort(compare)
  const picks=new Set(),seen=new Set()
  const close=sorted.filter(g=>g.phase!=='next'||g.t.startsWith(today)||g.t.startsWith(tomorrow))
  for(const g of sorted){
   if(g.favorite&&g.phase==='next'&&!seen.has(g.id)){picks.add(g);seen.add(g.id)}
  }
  const pool=new Set([...(close.length?close:sorted),...picks])
  // The next match for each favorite takes precedence over their later dates.
  return [...pool].sort((a,b)=>a.phase==='next'&&b.phase==='next'?
    Number(picks.has(b))-Number(picks.has(a))||compare(a,b):compare(a,b)).slice(0,12)
 }
 if(typeof module==='object'&&module.exports)module.exports={phase,compare,select}
 else window.ccHomePriority={phase,compare,select}
})()
