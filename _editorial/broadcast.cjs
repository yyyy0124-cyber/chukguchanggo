// Review queue: node _editorial/broadcast.cjs
// Import vetted public sources: node _editorial/broadcast.cjs --apply < batch.json
// [id,kickoff,type,provider,source,checked,orderedTitle,access?] in KST.
// Only record free/paid when explicitly stated for this fixture. Absence is not withdrawal.
'use strict'
const tv=require('../pulse/broadcast.js')
const fs=require('node:fs'),assert=require('node:assert/strict')
const hour=3600000
function validate(row,now){
 assert(Array.isArray(row)&&[6,7].includes(row.length),'Incomplete broadcast')
 if(row.length===7)assert(row[1]==='official'&&['free','paid'].includes(row[6]),'Unverified access')
 const [t,type,provider,source,checked,title]=row
 assert(tv.stamp(t)&&t.length===16&&tv.stamp(checked),'Invalid KST timestamp')
 assert(checked.length===10?checked<=tv.date(now):tv.kick(checked)<=now,'Future check')
 assert(typeof title==='string'&&title.split(' vs ').length===2,'Missing team names')
 assert(['official','guide','withdrawn'].includes(type),'Invalid evidence type')
 assert(tv.evidence(type==='withdrawn'?'official':type,provider,source,checked),'Invalid provider or source')
 if(type==='guide')assert(['www.my-team-calendar.com','www.chukppa.com'].includes(new URL(source).hostname),'Unknown guide')
}
function matches(event,row){
 return event&&!event[4]&&event[0]===row[0]&&event[5]===row[5]
}
function merge(data,rules,batch,now){
 const updates=new Map(),changes={...rules.changes}
 for(const [id,...row] of batch){
  assert(typeof id==='string'&&Object.hasOwn(data.events,id)&&!updates.has(id),'Invalid or repeated ID '+id)
  validate(row,now)
  assert(row[4].length===16&&matches(data.events[id],row)&&tv.kick(row[0])>now,'Outdated fixture '+id)
  const old=rules.matches[id]
  if(old&&old[5]===row[5]){
   assert(row[4]>=old[4],'Older check '+id)
   assert(row[1]!=='guide'||old[1]==='guide','Cannot downgrade official evidence '+id)
   if(old[1]!=='guide'||row[1]==='official'){
    if(tv.changed(old,row)){
     assert(row[4]>old[4],'Conflicting check '+id)
     changes[id]=tv.transition(old,row,tv.airtime(rules,id,old))
    }
   }
  }else{
   delete changes[id]
  }
  updates.set(id,row)
 }
 const next={...rules,matches:{...rules.matches,...Object.fromEntries(updates)}}
 for(const [id,row] of Object.entries(next.matches)){
  if(tv.kick(row[0])<now-7*24*hour)delete next.matches[id]
  else if(tv.kick(row[0])>now&&!matches(data.events[id],row))delete next.matches[id]
 }
 for(const id of Object.keys(changes))if(!next.matches[id])delete changes[id]
 if(Object.keys(changes).length)next.changes=changes
 else delete next.changes
 return next
}
function queue(data,rules,players,now){
 const guide=tv.compile(data,rules,players)
 const items=tv.select(data,guide,{view:'week'},now).filter(g=>g.time>now)
 const counts={},overseas={}
 for(const {info} of items){
  const type=info.withdrawn?'withdrawn':info.type
  counts[type]=(counts[type]||0)+1
  if(info.names.length)overseas[type]=(overseas[type]||0)+1
 }
 const priority=g=>(g.time<=now+6*hour?0:2)+(g.info.names.length?0:1)
 const review=items.filter(g=>{
  const last=g.info.checked
  const recent=last?.length===16&&now-tv.kick(last)<(g.time-now<=6*hour?2:12)*hour
  return !recent&&(g.time-now<=6*hour||g.info.names.length||g.info.type!=='official')
 }).sort((a,b)=>priority(a)-priority(b)||a.time-b.time)
 return {counts,overseas,review}
}
function serialize(rules){
 const rows=Object.entries(rules.matches).sort((a,b)=>a[1][0].localeCompare(b[1][0])||a[0].localeCompare(b[0]))
 const comps=rules.competitions.map(x=>JSON.stringify(x)).join(',\n  ')
 const games=rows.map(([id,row])=>JSON.stringify(id)+':'+JSON.stringify(row)).join(',\n  ')
 const airtimes=rules.airtimes?',\n "airtimes":'+JSON.stringify(rules.airtimes):''
 const changes=rules.changes?',\n "changes":'+JSON.stringify(rules.changes):''
 return '{"checked":'+JSON.stringify(rules.checked)+',\n "competitions":[\n  '+comps+'\n ],\n "matches":{\n  '+games+'\n }'+changes+airtimes+'\n}\n'
}
if(require.main===module){
 const file=require.resolve('../watch/listings.json'),rules=require(file)
 const data=require('../teams/data41/subscriptions/index.json')
 const players=[...require('../players/overseas.json').players,...require('../players/coverage.json').players]
 const now=Date.now(),apply=process.argv.includes('--apply')
 const next=apply?merge(data,rules,JSON.parse(fs.readFileSync(0,'utf8')),now):rules
 for(const [id,row] of Object.entries(next.matches)){
  validate(row,now)
  if(tv.kick(row[0])>now&&!matches(data.events[id],row)){
   console.error('Stale listing',id)
   process.exitCode=1
  }
 }
 const {counts,overseas,review}=queue(data,next,players,now)
 console.log({counts,overseas})
 for(const g of review)console.log(g.id,g.t,g.title,g.league,g.info.names.join('/'),g.info.type,g.info.checked||'-')
 if(apply&&!process.exitCode)fs.writeFileSync(file,serialize(next))
}
module.exports={validate,merge,queue,serialize}
