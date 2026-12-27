'use strict'
// Read only public, embedded schedules. Never execute page scripts.
const fs=require('node:fs')
const execFile=require('node:util').promisify(require('node:child_process').execFile)
const platforms=require('./platform136.cjs')
const extras=require('./schedule152.cjs')
const news=require('./broadcast163.cjs')
const sbs=require('./sbs171.cjs')
const tv=require('../pulse/broadcast.js')
const editor=require('./broadcast.cjs')
const sources={
 ...platforms.sources,
 ...extras.sources,
 ...sbs.sources,
 spotnews:news.index,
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
 function add(t,teams,start,free,extra={}){
  if(!t||!start||!teams?.every(v=>typeof v==='string'&&v.trim())||teams.length!==2)return
  if(Math.abs(tv.kick(start)-tv.kick(t))>90*60000)return
  records.push({key,provider:key==='tvn'?'tvn':'spotv',t,teams,start,free:free===true,
   ...(free===false&&key!=='tvn'?{notFree:true}:{}),...extra})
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
   const code=platforms.league(program)
   if(!code&&!/축구|챔피언스리그|아시안컵|유로파리그|월드컵/.test(program)||
      !/생중계|생방송|\bLIVE\b/i.test(program+' '+text+' '+row.bdFgNm)&&row.bdFgNm!=='생'||
      /재방송|하이라이트|다시보기|프리뷰|풋살|족구|취소|연기|녹화|여자|유소년|청소년|U-?\d\d/i.test(program+text))continue
   const pair=text.replace(/^\[[^\]]+\]\s*/,'').split('_')[0].split(/\s+(?:vs\.?|대)\s+|\s*[:：]\s*/i)
   if(code&&pair.length===2&&pair.every(v=>v.trim()))records.push({key,provider:'tvn',code,teams:pair,start:t})
   else if(!code)add(t,pair,t,false)
  }
  return records
 }
 if(!Array.isArray(payload))throw Error('Missing schedule data')
 // Nuxt stores references to the underlying values as array offsets.
 const field=(o,name)=>Number.isInteger(o?.[name])?payload[o[name]]:undefined
 const groups=key==='spottable'?['simpleSchedules']:['upcomingLives','currentLives']
 const lists=groups.map(name=>[name,field(payload.find(o=>Object.hasOwn(o||{},name)),name)])
 if(!lists.some(([,list])=>Array.isArray(list)))throw Error('Missing live fixture list')
 for(const [name,list] of lists)for(const i of Array.isArray(list)?list:[]){
  const row=payload[i]
  if(key==='spottable'){
   const t=stamp(field(row,'beginDate'))
   cover(t)
   const competition=field(row,'leagueName')
   const action=field(row,'action')
   const cancellation=field(row,'cancelReasonMsg')||field(row,'cancelReason')
   if(/^(?:생)?중계\s*(?:편성\s*)?취소$/.test(cancellation)){
    add(t,[field(row,'homeEntryName'),field(row,'awayEntryName')],t,false,{withdrawn:true,competition})
    continue
   }
   const live=field(action,'type')==='live'&&field(row,'liveStatus')===1
   if(!field(action,'id')||cancellation||field(row,'gameState')||
      !live&&(field(action,'type')!=='reserve'||field(row,'liveStatus')!==0))continue
   add(t,[field(row,'homeEntryName'),field(row,'awayEntryName')],stamp(field(action,'liveBeginDate'))||t,field(row,'isFreeLive'),
       {competition,stream:tv.streamTarget('spotv',field(action,'url'))?.target,paid:field(row,'isPaidLive')===true,...(live?{live:true}:{})})
  }else{
   const game=field(row,'gameDesc')
   const live=name==='currentLives'
   if(field(game,'typeName')!=='축구'||field(row,'status')!==(live?1:0)||field(game,'gameState'))continue
   if(live&&(field(row,'type')!=='live'||!field(row,'id')||!field(game,'id')||field(row,'gameId')!==field(game,'id')))continue
   const t=stamp(field(game,'beginDate'))
   const stream=tv.streamTarget('spotv',field(row,'url'))?.target
   add(t,[field(game,'homeNameShort'),field(game,'awayNameShort')],t,field(row,'isFree'),
       {competition:field(game,'leagueName'),paid:field(row,'isPaid')===true,...(live?{live:true}:{}),...(stream?{stream}:{})})
  }
 }
 return records
}
function team(s){
 const n=s.trim().replace(/^FC\s+|\s+FC$/gi,'').replace(/\s/g,'').toLowerCase()
 return ({아스날:'아스널',인터밀란:'인테르',as로마:'로마',ac밀란:'밀란',at마드리드:'아틀레티코마드리드',파리생제르맹:'psg',토트넘홋스퍼:'토트넘',
  아스톤빌라:'애스턴빌라',크리스탈팰리스:'크리스털팰리스',브라이튼:'브라이턴',브렌트포드:'브렌트퍼드',
  맨시티:'맨체스터시티',맨유:'맨체스터유나이티드',노팅엄:'노팅엄포리스트',리즈유나이티드:'리즈',
  울버햄튼:'울버햄프턴',울버햄튼원더러스:'울버햄프턴',울버햄프턴원더러스:'울버햄프턴',버밍엄:'버밍엄시티',
  스완지:'스완지시티',스토크:'스토크시티',블랙번:'블랙번로버스',킬마노크:'킬마녹',글래스고레인저스:'레인저스'})[n]||n
}
const {reviewWindow}=editor
function fixtureWindow(data,id,t,now){
 const window=reviewWindow(t,now,true)
 if(window!==72||!data)return window
 const teams=tv.fixtureIds(data,id).flatMap(k=>data.events[k]?.slice(1,3)||[])
 if(Object.entries(data.players||{}).some(([p,club])=>club&&teams.includes(club)&&tv.eligible(data,p,t)))return window
}
function named(s,code){
 if(code==='EFL 챔피언십'){
  const value=team(s)
  return ({브리스톨시티:'브리스틀시티',qpr:'퀸즈파크레인저스',퀸스파크레인저스:'퀸즈파크레인저스',
   카디프:'카디프시티',버밍햄시티:'버밍엄시티',버밍햄:'버밍엄시티'})[value]||value
 }
 if(code==='프리메이라리가'){
  const value=team(s)
  return ({나시오날:'cd나시오날',나시오나우:'cd나시오날',cd나시오나우:'cd나시오날',
   질비센테:'질비센트',아로우카:'아로카'})[value]||value
 }
 if(code!=='MLS'&&code!=='130')return team(s)
 // Use full team names to keep LAFC and LA Galaxy distinct.
 const value=team(s.replace(/\s+(?:SC|CF)$/i,''))
 return ({로스앤젤레스:'lafc',레알솔트레이크:'리얼솔트레이크'})[value]||value
}
function matchRecords(data,records,now){
 const buckets=new Map()
 for(const [id,[t,,,competition,state,title]] of Object.entries(data.events)){
  if(state||!stamp(t)||now-tv.kick(t)>=3*3600000||!title.includes(' vs '))continue
  if(tv.fixtureIds(data,id)[0]!==id)continue
  const code=competition==='포르투갈 1부'?'프리메이라리가':competition
  const pair=title.split(' vs ').map(v=>named(v,code))
  const started=tv.kick(t)<=now
  const hits=records.filter(r=>{
   // A rolling schedule can show both replays and old reservations.
   // Only a verified on-air entry may fill a gap after kickoff.
   if(started!==!!r.live||started&&(r.provider!=='spotv'||r.withdrawn))return false
   if(!r.teams.every((name,i)=>named(name,code)===pair[i]))return false
   if(r.competition&&r.competition!==code&&r.competition!==data.leagues?.[code]&&platforms.league(r.competition)!==code)return false
   if(r.t)return r.t===t&&(!r.code||r.code===code||r.code==='MLS'&&code==='130')
   // A programme may begin shortly before kickoff. Require the competition,
   // ordered pair and a single match in this narrow half-hour interval.
   const lead=(tv.kick(t)-tv.kick(r.start))/60000
   return r.code===code&&lead>=0&&lead<=30&&lead%5===0
  })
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
  rows.push({...hit,t:data.events[id][0]});candidates.set(id,rows)
 }
 return {candidates,ambiguous}
}
function importListings(data,rules,records,now,coverage){
 rules=editor.migrateAliases(data,rules,now)
 const {candidates,ambiguous}=matchRecords(data,records,now)
 const attachments=new Map(),onAir=new Set()
 const batch=[],airtimes={...rules.airtimes},changes={...rules.changes}
 const checked=kst(now)
 for(const [id,hits] of candidates){
  const old=rules.matches[id],title=data.events[id][5]
  if(ambiguous.has(id))continue
  const active=hits.filter(h=>!h.withdrawn)
  const ended=hits.filter(h=>h.withdrawn)
  // A different service alone is not a switch. Require an explicit withdrawal
  // from the original service as well, tied to this exact scheduled fixture.
  const withdrawal=ended.find(h=>old&&old[0]===h.t&&old[2]===h.provider)
  if(ended.some(e=>active.some(a=>a.provider===e.provider))||new Set(active.map(h=>h.provider)).size>1){
   ambiguous.add(id);continue
  }
  // The schedule carries the separate airtime. A fixture URL or explicit
  // price may appear only on the matching on-air card. Never resolve
  // conflicting URLs, prices or start times by source order.
  const links=new Set(active.map(h=>tv.streamTarget(h.provider,h.stream)?.target).filter(Boolean))
  const starts=new Set(active.filter(h=>!['spotv','spotnews'].includes(h.key)).map(h=>h.start))
  const free=active.some(h=>h.free),paid=active.some(h=>h.paid),notFree=active.some(h=>h.notFree)
  const noStream=active.some(h=>h.noStream)
  if(starts.size>1||links.size>1||noStream&&links.size||free&&(paid||notFree)){
   ambiguous.add(id);continue
  }
  const match=active.find(h=>h.key==='spottable')||active.find(h=>h.bulletin&&h.stream)||active[0]||withdrawal
  if(!match)continue
  const {provider,t,key}=match
  const sameListing=!match.withdrawn&&old?.[0]===t&&old[1]==='official'&&old[2]===provider
  // The landing page omits the separate airtime. Keep any earlier
  // timetable evidence while only the landing page is available.
  const start=sameListing&&['spotv','spotnews'].includes(key)?tv.airtime(rules,id,old):match.start
  if(old&&(old[4]>=checked||['withdrawn','unlisted'].includes(old[1])||old[5]!==title))continue
  if(old?.[1]==='official'&&old[2]!==provider&&!withdrawal)continue
  // The second player's ID may carry a manual withdrawal or conflicting
  // broadcaster. An automated refresh must not override that decision.
  if(tv.fixtureIds(data,id).some(alias=>{
   const prior=rules.matches[alias]
   return alias!==id&&prior?.[0]===t&&(!prior[5]||prior[5]===title)&&
    (['withdrawn','unlisted'].includes(prior[1])||prior[1]==='official'&&(prior[2]!==provider||prior[4]>=checked))
  }))continue
  const source=key==='spotnews'||key==='sbs'?match.source:
   key==='coupang'&&match.bulletin?.length===36?platforms.communityURL:sources[key]
  const row=[t,match.withdrawn?'withdrawn':'official',provider,source,checked,title]
  if(!match.withdrawn&&(free||paid))row.push(free?'free':'paid')
  // Missing pricing is not a correction. An explicit false can invalidate
  // a previous free flag but never proves that a paid plan is required.
  else if(sameListing&&old[6]&&!(notFree&&old[6]==='free'))row.push(old[6])
  const [stream]=links
  const newProof=(stream&&stream!==rules.streams?.[id]?.[3])||(noStream&&rules.streams?.[id])||
    (match.bulletin&&match.bulletin!==rules.bulletins?.[id]?.[3])
  const oldStart=tv.airtime(rules,id,old)
  const window=fixtureWindow(data,id,t,now)
  const due=window&&old?.[4]?.length===16&&tv.kick(old[4])<tv.kick(t)-window*3600000
  if(!due&&!newProof&&old&&old[1]==='official'&&!tv.changed(old,row)&&oldStart===start&&old[6]===row[6]&&
     now-tv.kick(old[4])<6*3600000)continue
  if(old&&(old[1]==='guide'||tv.changed(old,row)||oldStart!==start||old[6]!==row[6])){
   changes[id]=tv.transition(old,row,oldStart,start)
  }
  if(start!==t)airtimes[id]=[t,title,provider,start]
  else delete airtimes[id]
  if(match.live)onAir.add(id)
  batch.push([id,...row])
  attachments.set(id,{stream,noStream,bulletin:match.bulletin})
 }
 if(!batch.length)return coverage?reviewFixtures(data,rules,candidates,ambiguous,coverage,now):rules
 const next=editor.merge(data,rules,batch,now,onAir)
 for(const [id,{stream,noStream,bulletin}] of attachments){
  const [t,status,provider,,,title]=next.matches[id]
  if(noStream&&next.streams)delete next.streams[id]
  if(stream&&status==='official')(next.streams??={})[id]=[t,title,provider,stream]
  if(bulletin)(next.bulletins??={})[id]=[t,title,provider,bulletin]
 }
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
  const window=fixtureWindow(data,id,t,now)
  if(!window||state||!stamp(t)||!title.includes(' vs '))continue
  if(tv.fixtureIds(data,id)[0]!==id)continue
  const day=t.slice(0,10),row=rules.matches[id],hits=candidates.get(id)||[]
  const covers=k=>coverage[k]?.[0]<=day&&coverage[k]?.[1]>=day
  const providers=[]
  if(covers('spottable')||hits.some(h=>h.provider==='spotv'))providers.push('spotv')
  if(covers('tvn')||hits.some(h=>h.provider==='tvn'))providers.push('tvn')
  // Announcements and live bands are not exhaustive. Count only direct matches.
  for(const key of [...Object.keys(platforms.sources),...Object.keys(extras.sources),...Object.keys(sbs.sources)])if(hits.some(h=>h.key===key))providers.push(key)
  const missing=(coverage.missing||[]).filter(key=>!providers.includes(key))
  // The list of upcoming games on the landing page supplements the timetable.
  // A missing fixture never withdraws an existing entry, even after multiple checks.
  const confirmed=!ambiguous.has(id)&&row?.[0]===t&&row[5]===title&&row[1]==='official'&&
   hits.some(h=>!h.withdrawn&&h.provider===row[2])
  const status=confirmed?'matched':!providers.length?'unavailable':
   ambiguous.has(id)||hits.length||missing.length||providers.length<2?'partial':'not_found'
  const old=rules.reviews?.[id]
  // Persist one attempt per window and changes in coverage, not a new timestamp
  // on every run. Failed lookups are retried on every scheduled invocation.
  const same=old?.t===t&&old.title===title&&old.checked<=checked&&old.window===window&&
   old.status===status&&old.providers.join()===providers.join()&&(old.missing||[]).join()===missing.join()
  reviews[id]=same?old:{t,title,checked,window,status,providers,...(missing.length?{missing}:{})}
 }
 if(JSON.stringify(reviews)===JSON.stringify(rules.reviews||{}))return rules
 const next={...rules}
 if(Object.keys(reviews).length)next.reviews=reviews
 else delete next.reviews
 return next
}
async function publicPage(url){
 const {stdout}=await execFile('curl',['-fsSL','--proto','=https','--max-time','12','--compressed',url],
  {encoding:'utf8',maxBuffer:8*1024*1024,timeout:14000,windowsHide:true})
 return stdout
}
async function collect(rules,now,load=publicPage,data){
 const coverage={},records=[],failed=new Set()
 // Keep a recent official notice under review even after it leaves the first page.
 const repeat=new Set()
 for(const [id,b] of Object.entries(rules.bulletins||{})){
  if(tv.bulletinFor(rules,id,rules.matches[id])&&b[3].length===11&&fixtureWindow(data,id,b[0],now))repeat.add(b[3])
 }
 async function read(key,url){
  if(key==='sbs')return sbs.collect(data,now,load,()=>failed.add(key))
  if(key==='spotnews'){
   const articles=news.notices(await load(url),now)
   return (await Promise.all(articles.map(async item=>{
    try{return news.programme(await load(item.source),item)}
    catch{failed.add(key);return []}
   }))).flat()
  }
  if(key==='coupang'){
   const posts=Promise.resolve().then(()=>load(platforms.communityURL)).then(html=>platforms.community(html,now)).catch(()=>[])
   const ids=new Set(repeat)
   try{for(const id of platforms.posts(await load(url)))ids.add(id)}
   catch{failed.add(key)}
   const rows=await Promise.all([...ids].slice(0,6).map(async id=>{
    try{return platforms.bulletin(await load(platforms.announcement(id)),id,now)}
    catch{failed.add(key);return []}
   }))
   const list=rows.flat()
   if(failed.has(key)||!list.length){
    try{
     const recent=platforms.feed(await load(platforms.feedUrl),now)
     for(const r of recent)if(!list.some(x=>x.bulletin===r.bulletin&&x.code===r.code&&x.start===r.start&&x.teams.join('|')===r.teams.join('|')))list.push(r)
    }catch{if(!ids.size)failed.add(key)}
   }
   // Include independent posts even when the video tab is healthy. Keep
   // competing times, prices and stream URLs for the ambiguity checks above.
   return list.concat(await posts)
  }
  const html=await load(url)
  if(key==='tving')return platforms.tving(html)
  if(key==='kbs')return extras.kbs(html)
  if(key==='apple'){
   const list=extras.apple(html)
   if(!data)return []
   // Only open links for scheduled fixtures in our own calendar. Do not
   // contact the entire league or recheck distant matches every 15 minutes.
   const {candidates,ambiguous}=matchRecords(data,list,now)
   const relevant=[]
   for(const [id,rows] of candidates){
    if(ambiguous.has(id)||rows.length!==1)continue
    const row=rows[0],old=rules.matches[id]
    if(tv.streamFor(rules,id,old)?.target===row.stream&&old[0]===row.t&&old[5]===data.events[id][5]&&
       !reviewWindow(row.t,now)&&now-tv.kick(old[4])<24*3600000)continue
    relevant.push(row)
   }
   const verified=await Promise.all(relevant.sort((a,b)=>a.t.localeCompare(b.t)).slice(0,6).map(async row=>{
    try{if(extras.appleDetail(await load(row.stream),row))return row}catch{}
    failed.add(key)
   }))
   return verified.filter(Boolean)
  }
  const span={}
  const rows=schedule(key,html,span)
  Object.assign(coverage,span)
  return rows
 }
 const groups=await Promise.all(Object.entries(sources).map(async ([key,url])=>{
  try{return await read(key,url)}
  catch{failed.add(key);return []}
 }))
 for(const rows of groups)records.push(...rows)
 coverage.missing=Object.keys(platforms.sources).filter(key=>failed.has(key))
 return {records,coverage,failed}
}
async function main(){
 const data=require('../teams/data41/subscriptions/index.json')
 const file=require.resolve('../watch/listings.json'),rules=require(file)
 const {records,coverage,failed}=await collect(rules,Date.now(),publicPage,data)
 for(const key of Object.keys(sources)){
  if(failed.has(key))console.warn('::warning::Incomplete public schedule for '+key+'. Previous evidence retained.')
  console.log(key,records.filter(r=>r.key===key).length,'schedule entries')
 }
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
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={sources,schedule,importListings,reviewWindow,collect}
