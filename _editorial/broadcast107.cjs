'use strict'
// Read only public, embedded schedules. Never execute page scripts.
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
const tv=require('../pulse/broadcast.js')
const editor=require('./broadcast.cjs')
const sources={
 spottable:'https://www.spotvnow.co.kr/football/schedule',
 spotv:'https://www.spotvnow.co.kr/football/',
 tvn:'https://tvnsports.cjenm.com/ko/tvnsports/schedule/'
}
const kst=ms=>new Date(ms+32400000).toISOString().slice(0,16)
function stamp(v){
 const t=typeof v==='string'?v.replace(' ','T'):''
 return t.length===16&&tv.stamp(t)?t:null
}
function schedule(key,html,coverage={}){
 const tags=html.matchAll(/<script\b([^>]*)>([^<]*)<\/script>/gi)
 const selector=key==='tvn'?/id="__NEXT_DATA__"/:/data-nuxt-data="nuxt-app"/
 const block=[...tags].find(([,attrs])=>selector.test(attrs)&&/type="application\/json"/.test(attrs))
 if(!block)throw Error('Schedule unavailable')
 const payload=JSON.parse(block[2])
 const records=[]
 // Never equate a blank response or a schedule from another week with no listing.
 function cover(t){
  if(!t)return
  const day=t.slice(0,10)
  const range=coverage[key]??=[day,day]
  if(day<range[0])range[0]=day
  if(day>range[1])range[1]=day
 }
 function add(t,teams,start,free){
  if(!t||!start||!teams?.every(v=>typeof v==='string'&&v.trim())||teams.length!==2)return
  if(Math.abs(tv.kick(start)-tv.kick(t))>90*60000)return
  records.push({key,provider:key==='tvn'?'tvn':'spotv',t,teams,start,free:free===true})
 }
 if(key==='tvn'){
  const table=Object.values(payload.props.pageProps.fallback).find(o=>Array.isArray(o?.data?.schePgmList))
  if(!table)throw Error('Missing weekly schedule')
  for(const row of table.data.schePgmList){
   if(row.chnNm!=='tvN SPORTS'||!Number.isSafeInteger(row.bdStrDtm))continue
   const t=kst(row.bdStrDtm*1000)
   cover(t)
   if(row.bdFgNm==='재')continue
   const program=row.pgmNm||'',text=row.pgmEpinoNm||''
   if(!/축구|분데스리가|라리가|프리미어리그|챔피언스리그|아시안컵|세리에\s?A|유로파리그|월드컵/.test(program)||
      !/생중계|생방송|\bLIVE\b/i.test(program+' '+text+' '+row.bdFgNm)&&row.bdFgNm!=='생'||
      /재방송|하이라이트|다시보기|프리뷰|풋살|족구/.test(program+text))continue
   const pair=text.replace(/^\[[^\]]+\]\s*/,'').split('_')[0].split(/\s+vs\.?\s+/i)
   add(t,pair,t,false)
  }
  return records
 }
 if(!Array.isArray(payload))throw Error('Missing schedule data')
 // Nuxt stores references to the underlying values as array offsets.
 const field=(o,name)=>Number.isInteger(o?.[name])?payload[o[name]]:undefined
 const group=key==='spottable'?'simpleSchedules':'upcomingLives'
 const list=field(payload.find(o=>Object.hasOwn(o||{},group)),group)
 if(!Array.isArray(list))throw Error('Missing live fixture list')
 for(const i of list){
  const row=payload[i]
  if(key==='spottable'){
   const t=stamp(field(row,'beginDate'))
   cover(t)
   const action=field(row,'action')
   if(field(action,'type')!=='reserve'||!field(action,'id')||field(row,'cancelReason')||
      field(row,'gameState')||field(row,'liveStatus')!==0)continue
   add(t,[field(row,'homeEntryName'),field(row,'awayEntryName')],stamp(field(action,'liveBeginDate'))||t,field(row,'isFreeLive'))
  }else{
   const game=field(row,'gameDesc')
   if(field(game,'typeName')!=='축구'||field(row,'status')!==0||field(game,'gameState'))continue
   const t=stamp(field(game,'beginDate'))
   add(t,[field(game,'homeNameShort'),field(game,'awayNameShort')],t,field(row,'isFree'))
  }
 }
 return records
}
function team(s){
 const n=s.trim().replace(/^FC\s+|\s+FC$/gi,'').replace(/\s/g,'').toLowerCase()
 return ({아스날:'아스널',인터밀란:'인테르',as로마:'로마',ac밀란:'밀란',at마드리드:'아틀레티코마드리드',파리생제르맹:'psg',토트넘홋스퍼:'토트넘',
  울버햄튼:'울버햄프턴',울버햄튼원더러스:'울버햄프턴',울버햄프턴원더러스:'울버햄프턴',버밍엄:'버밍엄시티',
  스완지:'스완지시티',스토크:'스토크시티',블랙번:'블랙번로버스',킬마노크:'킬마녹',글래스고레인저스:'레인저스'})[n]||n
}
const {reviewWindow}=editor
function matchRecords(data,records,now){
 const buckets=new Map()
 for(const [id,[t,,,,state,title]] of Object.entries(data.events)){
  if(state||!stamp(t)||tv.kick(t)<=now||!title.includes(' vs '))continue
  const pair=title.split(' vs ').map(team)
  const hits=records.filter(r=>r.t===t&&r.teams.every((name,i)=>team(name)===pair[i]))
  for(const hit of hits){
   const ids=buckets.get(hit)||[]
   ids.push(id);buckets.set(hit,ids)
  }
 }
 const candidates=new Map(),ambiguous=new Set()
 for(const [hit,ids] of buckets){
  if(ids.length!==1){
   for(const id of ids)ambiguous.add(id)
   continue
  }
  const id=ids[0],rows=candidates.get(id)||[]
  rows.push(hit);candidates.set(id,rows)
 }
 return {candidates,ambiguous}
}
function importListings(data,rules,records,now,coverage){
 const {candidates,ambiguous}=matchRecords(data,records,now)
 const batch=[],airtimes={...rules.airtimes},changes={...rules.changes}
 const checked=kst(now)
 for(const [id,hits] of candidates){
  const old=rules.matches[id],title=data.events[id][5]
  // Parallel services do not demonstrate that a channel has switched.
  if(new Set(hits.map(h=>h.provider)).size!==1||ambiguous.has(id))continue
  const match=hits.find(h=>h.key==='spottable')||hits[0]
  const {provider,t,start,key}=match
  if(old&&(old[4]>=checked||['withdrawn','unlisted'].includes(old[1])||old[5]!==title))continue
  if(old?.[1]==='official'&&old[2]!==provider)continue
  const row=[t,'official',provider,sources[key],checked,title]
  if(match.free)row.push('free')
  const oldStart=tv.airtime(rules,id,old)
  const window=reviewWindow(t,now)
  const due=window&&old?.[4]?.length===16&&tv.kick(old[4])<tv.kick(t)-window*3600000
  if(!due&&old&&old[1]==='official'&&!tv.changed(old,row)&&oldStart===start&&old[6]===row[6]&&
     now-tv.kick(old[4])<6*3600000)continue
  if(old&&(old[1]==='guide'||tv.changed(old,row)||oldStart!==start||old[6]!==row[6])){
   changes[id]=tv.transition(old,row,oldStart,start)
  }
  if(start!==t)airtimes[id]=[t,title,provider,start]
  else delete airtimes[id]
  batch.push([id,...row])
 }
 if(!batch.length)return coverage?reviewFixtures(data,rules,candidates,ambiguous,coverage,now):rules
 const next=editor.merge(data,rules,batch,now)
 for(const [id,row] of Object.entries(next.matches)){
  if(changes[id]) (next.changes??={})[id]=changes[id]
 }
 for(const id of Object.keys(airtimes))if(!next.matches[id])delete airtimes[id]
 if(Object.keys(airtimes).length)next.airtimes=airtimes
 else delete next.airtimes
 return coverage?reviewFixtures(data,next,candidates,ambiguous,coverage,now):next
}
function reviewFixtures(data,rules,candidates,ambiguous,coverage,now){
 const reviews={},checked=kst(now)
 for(const [id,[t,,,,state,title]] of Object.entries(data.events)){
  const window=reviewWindow(t,now)
  if(!window||state||!stamp(t)||!title.includes(' vs '))continue
  const day=t.slice(0,10),row=rules.matches[id],hits=candidates.get(id)||[]
  const covers=k=>coverage[k]?.[0]<=day&&coverage[k]?.[1]>=day
  const providers=[]
  if(covers('spottable')||hits.some(h=>h.provider==='spotv'))providers.push('spotv')
  if(covers('tvn')||hits.some(h=>h.provider==='tvn'))providers.push('tvn')
  // The list of upcoming games on the landing page supplements the timetable.
  // A missing fixture never withdraws an existing entry, even after multiple checks.
  const confirmed=!ambiguous.has(id)&&row?.[0]===t&&row[5]===title&&row[1]==='official'&&
   hits.length&&hits.every(h=>h.provider===row[2])
  const status=confirmed?'matched':!providers.length?'unavailable':
   ambiguous.has(id)||hits.length||providers.length<2?'partial':'not_found'
  const old=rules.reviews?.[id]
  // Persist one attempt per window and changes in coverage, not a new timestamp
  // on every run. Failed lookups are retried on every scheduled invocation.
  const same=old?.t===t&&old.title===title&&old.checked<=checked&&old.window===window&&
   old.status===status&&old.providers.join()===providers.join()
  reviews[id]=same?old:{t,title,checked,window,status,providers}
 }
 if(JSON.stringify(reviews)===JSON.stringify(rules.reviews||{}))return rules
 const next={...rules}
 if(Object.keys(reviews).length)next.reviews=reviews
 else delete next.reviews
 return next
}
if(require.main===module){
 const data=require('../teams/data41/subscriptions/index.json')
 const file=require.resolve('../watch/listings.json'),rules=require(file)
 const records=[],coverage={}
 let ok=0
 for(const [key,url] of Object.entries(sources)){
  try{
   const html=execFileSync('curl',['-fsSL','--proto','=https','--max-time','14','--compressed',url],{encoding:'utf8',maxBuffer:8*1024*1024})
   const span={}
   const rows=schedule(key,html,span)
   Object.assign(coverage,span)
   records.push(...rows);ok++
   console.log(key,rows.length,'live listings')
  }catch{console.warn('::warning::Could not read official schedule for '+key)}
 }
 if(!ok)console.warn('::warning::No official schedule could be checked. Previous evidence retained.')
 const next=importListings(data,rules,records,Date.now(),coverage)
 const updated=Object.keys(next.matches).filter(id=>rules.matches[id]!==next.matches[id])
 console.log('Verified updates:',updated.length,updated.join(', '))
 for(const [id,r] of Object.entries(next.reviews||{})){
  if(r.checked!==rules.reviews?.[id]?.checked)console.log('Review',id,r.window+'h',r.status,r.providers.join(','))
 }
 if(next!==rules&&process.argv.includes('--apply')){
  const content=editor.serialize(next)
  JSON.parse(content)
  fs.writeFileSync(file+'.tmp',content)
  fs.renameSync(file+'.tmp',file)
 }
}
module.exports={sources,schedule,importListings,reviewWindow}
