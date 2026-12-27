// The atlas MLS total includes the playoffs. Only the season ledger can
// supply a regular-season line for the same team and snapshot.
;(()=>{
 'use strict'
 const needs=p=>p.kr===true&&['Major League Soccer','MLS'].includes(p.league)
 const count=n=>Number.isInteger(n)&&n>=0
 function regular(p,records){
  if(!needs(p))return p
  const scope=records?.[p.id]?.scope163,line=scope?.league
  const valid=line?.name==='MLS'&&scope.period===p.profile.team+'@'+p.season&&
   !!p.checked&&(line.day||scope.day)===p.checked&&['games','league'].includes(line.source)&&
   Array.isArray(line.numbers)&&line.numbers.length===3&&line.numbers.every(count)
  const stats=valid?[...line.numbers,count(line.minutes)?line.minutes:null]:[null,null,null,null]
  const starts=valid&&count(line.starts)&&line.starts<=stats[0]?line.starts:null
  return {...p,stats,profile:{...p.profile,starts}}
 }
 let cached,at=0
 async function load(pool){
  if(!pool.some(needs))return pool
  if(!cached||Date.now()-at>=60000){
   at=Date.now()
   cached=fetch('/records/season135.json',{cache:'no-cache',signal:AbortSignal.timeout(4000)})
    .then(r=>r.ok?r.json():null).then(data=>data?.players).catch(()=>null)
  }
  const records=await cached
  return pool.map(p=>regular(p,records))
 }
 if(typeof module==='object'&&module.exports)module.exports={regular}
 else window.ccLeague163={load}
})()
