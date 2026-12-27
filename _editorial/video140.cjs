// Build the public channel index at collection time. No calls to video, stats or AI services.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {entities,tags,verified}=require('../insights/videos103.js')
const read=file=>JSON.parse(fs.readFileSync(path.join(__dirname,'..',file),'utf8'))
const ids=rows=>rows.map(t=>t.id)
const distinct=items=>[...new Set(items.filter(Boolean))]
const digits=v=>/^\d{1,15}$/.test(v)
const kickoff=v=>/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v)
const korea=t=>new Date(t+9*3600000).toISOString().slice(0,16)
const simple=s=>s.normalize('NFKC').replace(/\s/g,'').toLowerCase()

// Reviewed against the channel's upload notes, then checked against the retained
// fixture by ID AND Korean kickoff. Context tags alone never pin a match.
const reviewed={
 ...verified,
 'Ec3YDwv3mIY':['5795572','2026-12-20T00:00'], // Haaland goal-line decision, Man City–Hull
 plVzvJw2IjY:['5795572','2026-12-20T00:00'],   // Donnarumma's pass, same fixture
 egVRHIog6mY:['5795567','2026-12-19T21:30'],    // Wissa, disallowed goal at Brentford
 '662Z_YnMUPU':['5795574','2026-12-20T23:00'] // Osorio, Sunderland–Palace
}
// The Boxing Day and player-absence series include historical games. Use
// the clubs and people from the original publishing copy, never a current
// fixture involving the same opponents.
const reviewedTags={
 'h_2RsWfvwNU':['arsenal','chelsea','real-madrid'],
 'Du8hqcG9Sr4':['real-madrid'],
 'N2AJEIY0dh0':['arsenal','newcastle','chelsea'],
 'eiUa-EWLREs':['arsenal'],
 'k3GNjLLV8O4':['tottenham','jeonbuk','barcelona','atlas/1467236'],
 '4IdEUKbCI74':['jeonbuk','pohang'],
 'Z_SInyQUoNU':['tottenham','chelsea'],
 't2NtE3L5FFs':['porto'],
 'UGOZ7cLYrTk':['man-utd'],
 'Fd_Dn1Mk70w':['atlas/276791'],
 '2llDkT4dN90':['real-betis','como'],
 'O3H0ee6y9LE':['chelsea'],
 'pNJXyfUQJYE':['union-berlin'],
 '7CICBwxlosE':['gimcheon','gwangju'],
 'whbIsnHtBH4':['seoul-eland'],
 'XXySdkOOl4g':['real-madrid']
}
function fixtures(meta,archive,lookup,history,calendar){
 const games=new Map(),conflicts=new Set()
 function add(id,time,clubs,route){
  id=String(id)
  if(!digits(id)||!kickoff(time)||conflicts.has(id))return
  const item=games.get(id)
  if(item&&item.time!==time){games.delete(id);conflicts.add(id);return}
  const g=item||{id,time,route,clubs:[],players:[]}
  g.clubs=distinct([...g.clubs,...clubs.filter(s=>s&&Object.hasOwn(meta.clubs,s))])
  games.set(id,g)
  return g
 }
 for(const [id,[time]] of Object.entries(archive))add(id,time,lookup.matches[id]||[],'archive')
 for(const p of history.players){
  if(!Object.hasOwn(meta.players,p.id))continue
  for(const row of p.games){
   const ms=Date.parse(row.kickoff)
   if(!Number.isFinite(ms)||!/(?:Z|[+-]\d\d:\d\d)$/.test(row.kickoff)||korea(ms).slice(0,10)!==row.date)continue
   const club=meta.teams[row.team],opponent=meta.teams[row.opponentId]
   const game=add(row.id,korea(ms),[club,opponent],'player')
   if(game)game.players.push({id:p.id,opponent,name:row.opponent})
  }
 }
 for(const league of Object.values(calendar)){
  const doubtful=new Set((league.tentative||[]).map(String))
  for(const [time,a,b,score,id] of league.games){
   if(!/^\d+-\d+$/.test(score)||league.interruptions?.[id]||doubtful.has(String(id)))continue
   add(id,time,[meta.teams[a],meta.teams[b]],'calendar')
  }
 }
 return games
}

function pinned(game,via,tags){
 const result={id:game.id,time:game.time,via,route:game.route}
 if(game.route==='player'){
  const player=game.players.find(p=>tags.has(p.id))
  if(!player)return
  result.player=player.id
 }
 return result
}
function resolve(games,text,mentioned,published){
 // Only recognize direct single-fixture links on our own domain. Count unknown
 // IDs too: two different references are ambiguous, even when only one is local.
 const links=new Set()
 for(const hit of text.matchAll(/https?:\/\/(?:www\.)?chukguchanggo\.com\/(?:records\/matches\/(\d+)\/|(?:match|players\/analysis)\/\?(?:[a-z]+=[\w-]+&)*(?:fixture|game)=(\d+)(?![\w-]))/g)){
  links.add(hit[1]||hit[2])
 }
 if(links.size){
  const game=games.get([...links][0])
  if(links.size===1&&game&&(game.players.some(p=>mentioned.has(p.id))||game.clubs.some(c=>mentioned.has(c))))
   return pinned(game,'fixture-link',mentioned)
  return
 }
 // A retrospective, transfer, or a repeated pairing without timing evidence
 // is never assigned to the most recent meeting.
 if(/총결산|결산|모음|역대|추억|강등되던|지난\s*시즌|년\s*전|재계약|영입|이적설|굿즈|역사|비교/.test(text))return
 const days=distinct([...text.matchAll(/((?:19|20)\d\d)[.년/-]\s*(\d\d?)[.월/-]\s*(\d\d?)(?!\d)/g)]
  .map(m=>m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0')))
 const explicit=days.length===1
 if(days.length>1||!explicit&&(!published||!/(전반|후반|선제골|결승골|멀티골|경기 종료|원정|경기 결과|[0-9]\s*[-–대:]\s*[0-9])/.test(text)))return
 const years=[...text.matchAll(/((?:19|20)\d\d)\s*년/g)].map(m=>m[1])
 const compact=simple(text)
 const rows=[]
 for(const game of games.values()){
  const age=Date.parse(published+':00+09:00')-Date.parse(game.time+':00+09:00')
  if(explicit?game.time.slice(0,10)!==days[0]:!(age>=0&&age<=60*3600000))continue
  if(years.some(y=>!game.time.startsWith(y)))continue
  const pair=game.clubs.length===2&&game.clubs.every(c=>mentioned.has(c))
  const player=game.players.some(p=>mentioned.has(p.id)&&
   (mentioned.has(p.opponent)||simple(p.name||'').length>=3&&compact.includes(simple(p.name))))
  if(pair||player)rows.push([game,pair?'clubs':'player-opponent'])
 }
 if(rows.length!==1)return
 const [game,reason]=rows[0]
 return pinned(game,(explicit?'date-':'published-')+reason,mentioned)
}

// The channel's production notes and upload copy explicitly connect these
// shorts to a full film. Never infer a link from a player, topic or date.
const companions={
 AoV9X7GQ8r0:['MC3Gg_YI-qo','avUzejfYBsg','8ciwQrmdYrc'], // 1919년 북런던
 'v-toU-2-_e0':['1fSVu2C9WE4','SpyOKg6g0Ww','Dda6SxGOzK8'], // 월드컵 유니폼
 h_2RsWfvwNU:['Du8hqcG9Sr4','N2AJEIY0dh0','eiUa-EWLREs'], // 크리스마스 경고
 k3GNjLLV8O4:['t2NtE3L5FFs','4IdEUKbCI74','Z_SInyQUoNU'], // 화장실
 oEol5MEG8s4:['RKXWTec3cyk','ZshZpF2bjY8','g0ieqn9FhMI','ULh50z9e5qM','7xqDp9iAJSQ'], // 맨유 강등
 amxpTRqbWHc:['65WlPXFbqAY'] // 이랜드 쇼츠 설명에 명시된 2026 K리그 총결산 11:11
}
const reviewedFull=new Map(Object.entries(companions).flatMap(([full,shorts])=>shorts.map(id=>[id,full])))

function watchId(ref){
 if(!/^https:\/\/\S+$/i.test(ref))return
 let url
 try{url=new URL(ref)}catch{return}
 if(url.username||url.password||url.port)return
 const values=url.searchParams.getAll('v')
 if(url.hostname==='youtu.be'&&!values.length)return url.pathname.slice(1)
 if(/^(?:www\.|m\.)?youtube\.com$/.test(url.hostname)&&url.pathname==='/watch'&&values.length===1)return values[0]
}
// Only accept a labelled link, complete title or unique quoted subtitle.
// Source credits are removed by classify. Store the ID, never the description.
function fullReference(description,films){
 const rows=description.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
 const ids=new Set()
 for(const [i,line] of rows.entries()){
  if(/^(?:자료\s*)?출처/.test(line))break
  const label=line.match(/(?:^|[^\p{L}\d])(?:본편|롱폼|전체\s*영상|관련\s*동영상)(?:\s*(?:보러\s*가기|보기|링크))?(?=[\s:：|ㅣ→👇🔗-]|$)[\s:：|ㅣ→👇🔗-]*/u)
  if(!label)continue
  const ref=line.slice(label.index+label[0].length)||rows[i+1]||''
  const target=watchId(ref)
  const quote=ref.match(/^['"‘“「]([^'"‘’“”「」]+)['"’”」](?:\s*\d+:\d\d(?:부터.*)?)?$/u)
  const text=simple(quote?.[1]||ref)
  const matches=films.filter(v=>target?v.id===target:simple(v.title)===text||
   (quote&&text.length>=7&&simple(v.title).split('|').includes(text)))
  if(matches.length!==1)return
  ids.add(matches[0].id)
 }
 if(ids.size===1)return [...ids][0]
}
function classify(feed,hints,{meta,archive,lookup,history,calendar}){
 if(feed?.channel!=='UCrnWcWwlBUSvYra46zPqK_w')throw Error('Video channel mismatch')
 const all=entities(meta),known=new Set(ids(all))
 const games=fixtures(meta,archive,lookup,history,calendar)
 const films=[...(feed.videos||[]),...(feed.archive140?.videos||[])]
 const out={}
 for(const source of [feed,feed.archive140||{}])for(const tab of ['videos','shorts'])for(const clip of source[tab]||[]){
  const {id,title}=clip
  if(!/^[\w-]{11}$/.test(id)||!title||out[id])throw Error('Invalid or duplicate video ID')
  const hint=hints[id]||{}
  const old=feed.links140?.[id]||{}
  const description=String(hint.description||'').split(/(?:📌\s*자료 출처|(?:^|\n)\s*(?:자료 )?출처\s*:?\s*\n)/u)[0].trim()
  const text=title+'\n'+description
  const item={}
  if(tab==='shorts'){
   const fullId=reviewedFull.get(id)||(hint.description===undefined?old.fullId:fullReference(description,films))
   if(fullId&&films.some(v=>v.id===fullId))item.fullId=fullId
  }
  const time=Date.parse(hint.published)
  if(Number.isFinite(time)&&/(?:Z|[+-]\d\d:\d\d)$/.test(hint.published))item.published=korea(time)
  else if(kickoff(old.published))item.published=old.published
  const titleTags=ids(tags(all,title))
  const bodyTags=description?ids(tags(all,description)):old.description||[]
  const manual=distinct([...(reviewedTags[id]||[]),...ids(tags(all,'',id))])
  const mentioned=new Set()
  for(const [field,values] of [['title',titleTags],['description',bodyTags],['review',manual]]){
   const valid=values.filter(v=>known.has(v)&&!mentioned.has(v))
   if(valid.length)item[field]=valid
   for(const key of valid)mentioned.add(key)
  }
  const review=reviewed[id]
  const prior=old.game||old.conflict
  const fixed=review||(prior?[prior.id,prior.time]:null)
  let game
  if(fixed){
   const fixture=games.get(fixed[0])
   // Never silently redirect an existing clip to a different kickoff.
   if(fixture?.time===fixed[1])game=pinned(fixture,review?'review':prior.via,mentioned)
   else if(fixture)item.conflict={id:fixed[0],time:fixed[1],via:review?'review':prior.via}
   else if(!fixture&&prior&&digits(prior.id)&&kickoff(prior.time)&&prior.id===fixed[0]&&prior.time===fixed[1])
    game={id:prior.id,time:prior.time,via:prior.via}
  }else if(!reviewedTags[id]&&(description||(!old.description&&!old.published&&
   (item.published||title.includes('chukguchanggo.com')||/\d{4}[.년/-]/.test(title))))){
   game=resolve(games,text,mentioned,item.published)
  }
  if(game){
   item.game=game
   const clubs=(games.get(game.id)?.clubs||old.clubs||[]).filter(s=>known.has(s)&&!mentioned.has(s))
   if(clubs.length)item.clubs=clubs
  }
  out[id]=item
 }
 return out
}
function data(){
 return {meta:read('records/links103.json'),archive:read('records/archive.json'),lookup:read('records/lookup104.json'),
  history:read('records/archive135.json'),calendar:read('teams/data41/season47/calendar.json')}
}
module.exports={fixtures,classify,resolve,data}
if(require.main===module){
 const {feed,hints}=JSON.parse(fs.readFileSync(0,'utf8'))
 process.stdout.write(JSON.stringify(classify(feed,hints,data())))
}
