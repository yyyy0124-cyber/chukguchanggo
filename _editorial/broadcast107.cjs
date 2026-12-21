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
function schedule(key,html){
 const tags=html.matchAll(/<script\b([^>]*)>([^<]*)<\/script>/gi)
 const selector=key==='tvn'?/id="__NEXT_DATA__"/:/data-nuxt-data="nuxt-app"/
 const block=[...tags].find(([,attrs])=>selector.test(attrs)&&/type="application\/json"/.test(attrs))
 if(!block)throw Error('Schedule unavailable')
 const payload=JSON.parse(block[2])
 const records=[]
 function add(t,teams,start,free){
  if(!t||!start||!teams?.every(v=>typeof v==='string'&&v.trim())||teams.length!==2)return
  if(Math.abs(tv.kick(start)-tv.kick(t))>90*60000)return
  records.push({key,provider:key==='tvn'?'tvn':'spotv',t,teams,start,free:free===true})
 }
 if(key==='tvn'){
  const table=Object.values(payload.props.pageProps.fallback).find(o=>Array.isArray(o?.data?.schePgmList))
  if(!table)throw Error('Missing weekly schedule')
  for(const row of table.data.schePgmList){
   if(row.chnNm!=='tvN SPORTS'||!Number.isSafeInteger(row.bdStrDtm)||row.bdFgNm==='재')continue
   const program=row.pgmNm||'',text=row.pgmEpinoNm||''
   if(!/축구|분데스리가|라리가|프리미어리그|챔피언스리그|아시안컵|세리에\s?A|유로파리그|월드컵/.test(program)||
      !/생중계|생방송|\bLIVE\b/i.test(program+' '+text+' '+row.bdFgNm)&&row.bdFgNm!=='생'||
      /재방송|하이라이트|다시보기|프리뷰|풋살|족구/.test(program+text))continue
   const t=kst(row.bdStrDtm*1000)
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
   const action=field(row,'action')
   if(field(action,'type')!=='reserve'||!field(action,'id')||field(row,'cancelReason')||
      field(row,'gameState')||field(row,'liveStatus')!==0)continue
   const t=stamp(field(row,'beginDate'))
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
 return ({아스날:'아스널',인터밀란:'인테르',as로마:'로마',ac밀란:'밀란',at마드리드:'아틀레티코마드리드',파리생제르맹:'psg',토트넘홋스퍼:'토트넘'})[n]||n
}
function importListings(data,rules,records,now){
 const buckets=new Map()
 for(const [id,[t,,,code,state,title]] of Object.entries(data.events)){
  if(state||!stamp(t)||tv.kick(t)<=now||!title.includes(' vs '))continue
  const pair=title.split(' vs ').map(team)
  const hits=records.filter(r=>r.t===t&&r.teams.every((name,i)=>team(name)===pair[i]))
  for(const hit of hits){
   const ids=buckets.get(hit)||[]
   ids.push(id);buckets.set(hit,ids)
  }
 }
 const candidates=new Map()
 for(const [hit,ids] of buckets){
  if(ids.length!==1)continue
  const id=ids[0],rows=candidates.get(id)||[]
  rows.push(hit);candidates.set(id,rows)
 }
 const batch=[],airtimes={...rules.airtimes},changes={...rules.changes}
 const checked=kst(now)
 for(const [id,hits] of candidates){
  const old=rules.matches[id],title=data.events[id][5]
  // Parallel services do not demonstrate that a channel has switched.
  if(new Set(hits.map(h=>h.provider)).size!==1)continue
  const match=hits.find(h=>h.key==='spottable')||hits[0]
  const {provider,t,start,key}=match
  if(old&&(old[4]>=checked||old[1]==='withdrawn'||old[5]!==title))continue
  if(old?.[1]==='official'&&old[2]!==provider)continue
  const row=[t,'official',provider,sources[key],checked,title]
  if(match.free)row.push('free')
  const oldStart=tv.airtime(rules,id,old)
  if(old&&old[1]==='official'&&!tv.changed(old,row)&&oldStart===start&&old[6]===row[6]&&
     now-tv.kick(old[4])<6*3600000)continue
  if(old&&(old[1]==='guide'||tv.changed(old,row)||oldStart!==start||old[6]!==row[6])){
   changes[id]=tv.transition(old,row,oldStart,start)
  }
  if(start!==t)airtimes[id]=[t,title,provider,start]
  else delete airtimes[id]
  batch.push([id,...row])
 }
 if(!batch.length)return rules
 const next=editor.merge(data,rules,batch,now)
 for(const [id,row] of Object.entries(next.matches)){
  if(changes[id]) (next.changes??={})[id]=changes[id]
 }
 for(const id of Object.keys(airtimes))if(!next.matches[id])delete airtimes[id]
 if(Object.keys(airtimes).length)next.airtimes=airtimes
 else delete next.airtimes
 return next
}
if(require.main===module){
 const data=require('../teams/data41/subscriptions/index.json')
 const file=require.resolve('../watch/listings.json'),rules=require(file)
 const records=[]
 let ok=0
 for(const [key,url] of Object.entries(sources)){
  try{
   const html=execFileSync('curl',['-fsSL','--proto','=https','--max-time','14','--compressed',url],{encoding:'utf8',maxBuffer:8*1024*1024})
   const rows=schedule(key,html)
   records.push(...rows);ok++
   console.log(key,rows.length,'live listings')
  }catch{console.warn('::warning::Could not read official schedule for '+key)}
 }
 if(!ok)throw Error('No official schedule could be checked')
 const next=importListings(data,rules,records,Date.now())
 const updated=Object.keys(next.matches).filter(id=>rules.matches[id]!==next.matches[id])
 console.log('Verified updates:',updated.length,updated.join(', '))
 if(updated.length&&process.argv.includes('--apply')){
  const content=editor.serialize(next)
  JSON.parse(content)
  fs.writeFileSync(file+'.tmp',content)
  fs.renameSync(file+'.tmp',file)
 }
}
module.exports={sources,schedule,importListings}
