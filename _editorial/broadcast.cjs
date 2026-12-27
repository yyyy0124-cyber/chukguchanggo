// Review queue: node _editorial/broadcast.cjs
// Import vetted public sources: node _editorial/broadcast.cjs --apply < batch.json
// [id,kickoff,type,provider,source,checked,orderedTitle,access?,watchUrl?] in KST.
// For an official watch URL with no confirmed access terms, supply null for access.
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
 // Only a provider statement can establish that a fixture is not being shown.
 assert(['official','guide','withdrawn','unlisted'].includes(type),'Invalid evidence type')
 assert(tv.evidence(type==='guide'?'guide':'official',provider,source,checked),'Invalid provider or source')
 if(type==='guide')assert(['www.my-team-calendar.com','www.chukppa.com'].includes(new URL(source).hostname),'Unknown guide')
}
function matches(event,row){
 return event&&!event[4]&&event[0]===(row.t??row[0])&&event[5]===(row.title??row[5])
}
function reviewWindow(t,now,player=false){
 const left=tv.kick(t)-now
 if(left<=0)return
 return [0.25,1,6,24].find(h=>left<=h*hour)??(player&&left<=72*hour?72:undefined)
}
// Player schedules may receive an official fixture ID after the broadcaster
// publishes its listing. A key change alone is not a broadcast transition.
function migrateAliases(data,rules,now){
 let next=rules
 const linked=['airtimes','streams','bulletins','changes']
 const edit=section=>{
  if(next===rules)next={...rules}
  if(next[section]===rules[section])next[section]={...rules[section]}
  return next[section]
 }
 function verified(event,row){
  if(!row||!matches(event,row))return false
  try{validate(row,now);return true}catch{return false}
 }
 for(const [old,id] of Object.entries(data.aliases||{})){
  if(Object.hasOwn(data.events,old)||!Object.hasOwn(data.events,id))continue
  const event=data.events[id],row=next.matches[old],current=next.matches[id]
  if(verified(event,row)&&(!current||verified(event,current))){
   const rank=r=>r[1]==='guide'?0:1
   const replace=!current||rank(row)>rank(current)||rank(row)===rank(current)&&row[4]>current[4]
   const listings=edit('matches')
   if(replace)listings[id]=row
   delete listings[old]
   for(const section of linked){
    const value=next[section]?.[old]
    if(!value&&!(replace&&next[section]?.[id]))continue
    const items=edit(section)
    delete items[old]
    if(replace)delete items[id]
    if(!Array.isArray(value)||items[id]||row[1]!==listings[id][1]||row[2]!==listings[id][2])continue
    if(value[0]!==row[0]||value[1]!==row[5])continue
    const valid=section==='streams'?tv.streamFor(rules,old,row):
     section==='bulletins'?tv.bulletinFor(rules,old,row):
     section==='airtimes'?value[2]===row[2]&&tv.airtime(rules,old,row)===value[3]:
     tv.stamp(value[2])&&value[2]<=row[4]&&value[3]===row[1]&&value[4]===row[2]
    if(valid)items[id]=value
   }
  }
  const review=next.reviews?.[old]
  if(review&&matches(event,review)&&tv.stamp(review.checked)){
   const items=edit('reviews')
   if(!items[id]||items[id].checked<review.checked)items[id]=review
   delete items[old]
  }
 }
 return next
}
function merge(data,rules,batch,now,onAir=new Set()){
 rules=migrateAliases(data,rules,now)
 const updates=new Map(),changes={...rules.changes},streams={...rules.streams},bulletins={...rules.bulletins}
 const touched=new Set()
 for(const [id,...row] of batch){
  assert(typeof id==='string'&&Object.hasOwn(data.events,id)&&!updates.has(id),'Invalid or repeated ID '+id)
  const aliases=tv.fixtureIds(data,id)
  assert(!touched.has(aliases[0]),'Repeated fixture '+id)
  touched.add(aliases[0])
  if(row.length===8){
   const target=tv.streamTarget(row[2],row.pop())
   assert(row[1]==='official'&&target,'Invalid watch URL '+id)
   if(row[6]===null)row.pop()
   streams[id]=[row[0],row[5],row[2],target.target]
  }
  validate(row,now)
  // Manual imports stay future-only. An explicit official on-air record
  // may first appear in the scheduled collector after the match started.
  const live=onAir.has(id)&&row[1]==='official'&&row[2]==='spotv'&&now-tv.kick(row[0])<3*hour
  assert(row[4].length===16&&matches(data.events[id],row)&&(tv.kick(row[0])>now||live),'Outdated fixture '+id)
  const oldId=aliases.filter(k=>rules.matches[k]?.[5]===row[5]).sort((a,b)=>
   (rules.matches[b][4]||'').localeCompare(rules.matches[a][4]||''))[0]||id
  const old=rules.matches[oldId]
  if(old&&old[5]===row[5]){
   assert(row[4]>=old[4],'Older check '+id)
   assert(row[1]!=='guide'||old[1]==='guide','Cannot downgrade official evidence '+id)
   if(old[1]!=='guide'||row[1]==='official'){
    if(tv.changed(old,row)){
     assert(row[4]>old[4],'Conflicting check '+id)
     changes[id]=tv.transition(old,row,tv.airtime(rules,oldId,old))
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
 for(const id of Object.keys(streams))if(!tv.streamFor({streams},id,next.matches[id]))delete streams[id]
 for(const id of Object.keys(bulletins))if(!tv.bulletinFor({bulletins},id,next.matches[id]))delete bulletins[id]
 if(Object.keys(streams).length)next.streams=streams
 else delete next.streams
 if(Object.keys(bulletins).length)next.bulletins=bulletins
 else delete next.bulletins
 if(Object.keys(changes).length)next.changes=changes
 else delete next.changes
 if(rules.reviews){
  const reviews={...rules.reviews}
  for(const [id,r] of Object.entries(reviews)){
   if(updates.has(id)||tv.kick(r.t)<=now||!matches(data.events[id],r))delete reviews[id]
  }
  if(Object.keys(reviews).length)next.reviews=reviews
  else delete next.reviews
 }
 return next
}
function queue(data,rules,players,now){
 const guide=tv.compile(data,rules,players)
 const items=tv.select(data,guide,{view:'week'},now).filter(g=>g.time>now)
 const counts={},overseas={}
 for(const {info} of items){
  const type=info.withdrawn?'withdrawn':info.unlisted?'unlisted':info.type
  counts[type]=(counts[type]||0)+1
  if(info.names.length)overseas[type]=(overseas[type]||0)+1
 }
 const priority=g=>(reviewWindow(g.t,now,g.info.names.length>0)||168)+(g.info.names.length?0:1)
 const review=items.filter(g=>{
  const last=g.info.checked,window=reviewWindow(g.t,now,g.info.names.length>0)
  const recent=last?.length===16&&now-tv.kick(last)<(g.time-now<=6*hour?2:12)*hour&&
   (!window||tv.kick(last)>=g.time-window*hour)
  return !recent&&(window||g.info.names.length||g.info.type!=='official')
 }).sort((a,b)=>priority(a)-priority(b)||a.time-b.time)
 return {counts,overseas,review}
}
function serialize(rules){
 const rows=Object.entries(rules.matches).sort((a,b)=>a[1][0].localeCompare(b[1][0])||a[0].localeCompare(b[0]))
 const comps=rules.competitions.map(x=>JSON.stringify(x)).join(',\n  ')
 const games=rows.map(([id,row])=>JSON.stringify(id)+':'+JSON.stringify(row)).join(',\n  ')
 const airtimes=rules.airtimes?',\n "airtimes":'+JSON.stringify(rules.airtimes):''
 const streams=rules.streams?',\n "streams":'+JSON.stringify(rules.streams):''
 const bulletins=rules.bulletins?',\n "bulletins":'+JSON.stringify(rules.bulletins):''
 const changes=rules.changes?',\n "changes":'+JSON.stringify(rules.changes):''
 const reviews=rules.reviews?',\n "reviews":'+JSON.stringify(rules.reviews):''
 return '{"checked":'+JSON.stringify(rules.checked)+',\n "competitions":[\n  '+comps+'\n ],\n "matches":{\n  '+games+'\n }'+changes+airtimes+streams+bulletins+reviews+'\n}\n'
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
 for(const id of Object.keys(next.streams||{}))assert(tv.streamFor(next,id,next.matches[id]),'Invalid watch URL '+id)
 for(const id of Object.keys(next.bulletins||{}))assert(tv.bulletinFor(next,id,next.matches[id]),'Invalid bulletin '+id)
 const {counts,overseas,review}=queue(data,next,players,now)
 console.log({counts,overseas})
 for(const g of review)console.log(g.id,g.t,g.title,g.league,g.info.names.join('/'),g.info.type,g.info.checked||'-')
 if(apply&&!process.exitCode)fs.writeFileSync(file,serialize(next))
}
module.exports={validate,merge,queue,serialize,reviewWindow,migrateAliases}
