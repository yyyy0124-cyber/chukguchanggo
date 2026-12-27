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
// The Dec 27 upload notes name both opponents and both Korean kickoffs.
// Check the player against the corresponding match log before exposing either.
const roundups={
 VRwJH7BlCk0:[['5837029','2026-12-27T00:00','eom-ji-sung'],['5794016','2026-12-27T02:45','kim-min-su']]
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
function fixtures(meta,archive,lookup,history,calendar,conflicts=new Set()){
 const games=new Map()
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
   if(game)game.players.push({id:p.id,label:meta.players[p.id],opponent,name:row.opponent})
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
const normalizeTeam=text=>simple(text).replaceAll('울버햄튼','울버햄프턴')
function namesOpponent(p,text){
 const name=normalizeTeam(p.name||'')
 return name.length>=3&&text.includes(name)
}
function resolve(games,text,mentioned,published){
 // Require a known fixture and a matching entity for every link, even if
 // another one in the same description is valid.
 const links=new Set()
 for(const hit of text.matchAll(/(?:^|\s|[([<])https?:\/\/(?:www\.)?chukguchanggo\.com\/(records\/matches\/\d+\/|(?:match|players\/analysis)\/\?[\w=&%-]+)(?=$|[\s)\]>,.])/g)){
  const url=new URL(hit[1],'https://chukguchanggo.com/')
  if(url.pathname.startsWith('/records/'))links.add(url.pathname.split('/')[3])
  else{
   const ids=['fixture','game','day'].flatMap(k=>url.searchParams.getAll(k))
   if(ids.length!==1||!digits(ids[0]))return
   if(url.pathname==='/players/analysis/'){
    const players=url.searchParams.getAll('player')
    if(players.length!==1||!games.get(ids[0])?.players.some(p=>p.id.replace(/^atlas\//,'')===players[0]))return
   }
   links.add(ids[0])
  }
 }
 if(links.size){
  const rows=[]
  for(const id of links){
   const game=games.get(id)
   if(!game||!(game.players.some(p=>mentioned.has(p.id))||game.clubs.some(c=>mentioned.has(c))))return
   const ref=pinned(game,'fixture-link',mentioned)
   if(!ref)return
   rows.push(ref)
  }
  return rows.length===1?rows[0]:rows
 }
 // A retrospective, transfer, or a repeated pairing without timing evidence
 // is never assigned to the most recent meeting.
 if(/총결산|결산|모음|역대|추억|강등되던|지난\s*시즌|년\s*전|재계약|영입|이적설|굿즈|역사|비교/.test(text))return
 const days=distinct([...text.matchAll(/((?:19|20)\d\d)[.년/-]\s*(\d\d?)[.월/-]\s*(\d\d?)(?!\d)/g)]
  .map(m=>m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0')))
 const explicit=days.length===1
 if(days.length>1||!explicit&&(!published||!/(전반|후반|선제골|결승골|동점골|역전골|멀티골|동점 헤더|경기 종료|원정|경기 결과|[0-9]\s*[-–대:]\s*[0-9])/.test(text)))return
 const years=[...text.matchAll(/((?:19|20)\d\d)\s*년/g)].map(m=>m[1])
 const dates=distinct([...text.matchAll(/(\d\d?)월\s*(\d\d?)일/g)].map(m=>m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0')))
 const compact=normalizeTeam(text)
 const rows=[]
 for(const game of games.values()){
  const age=Date.parse(published+':00+09:00')-Date.parse(game.time+':00+09:00')
  if(explicit?game.time.slice(0,10)!==days[0]:!(age>=0&&age<=60*3600000))continue
  if(years.some(y=>!game.time.startsWith(y))||dates.some(d=>game.time.slice(5,10)!==d))continue
  const pair=game.clubs.length===2&&game.clubs.every(c=>mentioned.has(c))
  const player=game.players.some(p=>mentioned.has(p.id)&&(mentioned.has(p.opponent)||namesOpponent(p,compact)))
  if(pair||player)rows.push([game,pair?'clubs':'player-opponent'])
 }
 if(!rows.length)return
 if(rows.length>1){
  // Refuse accidental cross-pairings in tags, credit lists and ambiguous
  // accounts. Each player must have their own sentence naming the opponent.
  const sentences=text.split(/\n+|[,;·]|[.!?]\s+/).filter(s=>!/[#]|https?:/.test(s)).map(normalizeTeam)
  const players=rows.flatMap(([g])=>g.players).filter(p=>p.label&&mentioned.has(p.id))
  const used=new Set(),refs=[]
  for(const [game] of rows){
   const evidence=game.players.filter(p=>mentioned.has(p.id)&&p.label&&sentences.some(s=>
    s.includes(simple(p.label))&&namesOpponent(p,s)&&/전(?:에서|을|의|으로)|전반|후반|골|도움|도왔|선발|교체/.test(s)&&
    !players.some(q=>q.id!==p.id&&s.includes(simple(q.label)))))
   if(evidence.length!==1||used.has(evidence[0].id))return
   used.add(evidence[0].id)
   refs.push(pinned(game,(explicit?'date-':'published-')+'player-opponent',new Set([evidence[0].id])))
  }
  return refs.sort((a,b)=>a.time.localeCompare(b.time))
 }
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
 const disputed=new Set()
 const games=fixtures(meta,archive,lookup,history,calendar,disputed)
 const films=[...(feed.videos||[]),...(feed.archive140?.videos||[])]
 const out={}
 for(const source of [feed,feed.archive140||{}])for(const tab of ['videos','shorts'])for(const clip of source[tab]||[]){
  const {id,title}=clip
  if(!/^[\w-]{11}$/.test(id)||!title||out[id])throw Error('Invalid or duplicate video ID')
  const hint=hints[id]||{}
  const old=feed.links140?.[id]||{}
  const description=String(hint.description||'').split(/(?:📌\s*자료 출처|(?:^|\n)\s*(?:(?:자료 |영상 )?출처\s*(?:[:：]|\n)|경기 영상\s*[:：]?\s*\n))/u)[0].trim()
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
  const review=roundups[id]||(reviewed[id]?[reviewed[id]]:null)
  const missing=[old.conflict,...(old.conflicts||[])].filter(Boolean)
  const prior=[old.game,...(old.games||[]),...missing].filter(Boolean)
  const fixed=review?review.map(([id,time,person])=>({id,time,person,via:'review'})):prior
  const refs=[],conflicts=[]
  for(const {id,time,via,person} of fixed){
   if(!digits(id)||!kickoff(time))continue
   const fixture=games.get(id)
   // Recheck each kickoff separately. A correction to one fixture must not
   // redirect the video or hide the other confirmed fixture in a roundup.
   if(fixture){
    if(fixture.time!==time||person&&(!mentioned.has(person)||!fixture.players.some(p=>p.id===person))){
     conflicts.push({id,time,via})
     continue
    }
    const ref=pinned(fixture,via,person?new Set([person]):mentioned)
    if(ref)refs.push(ref)
   }else if(disputed.has(id)||missing.some(p=>p.id===id))conflicts.push({id,time,via})
   else if(prior.some(p=>p.id===id&&p.time===time))refs.push({id,time,via})
  }
  if(!review&&!reviewedTags[id]&&!conflicts.length&&(description||(!old.description&&!old.published&&
   (item.published||title.includes('chukguchanggo.com')||/\d{4}[.년/-]/.test(title))))){
   const result=resolve(games,text,mentioned,item.published)
   const found=Array.isArray(result)?result:result?[result]:[]
   // A later RSS description can add a second game, never replace an old one.
   if(refs.every(r=>found.some(f=>r.id===f.id&&r.time===f.time)))
    for(const f of found)if(!refs.some(r=>r.id===f.id))refs.push(f)
  }
  if(conflicts.length===1)item.conflict=conflicts[0]
  else if(conflicts.length)item.conflicts=conflicts
  if(refs.length){
   if(refs.length===1)item.game=refs[0]
   else item.games=refs
   const clubs=distinct(refs.flatMap(g=>games.get(g.id)?.clubs||old.clubs||[])).filter(s=>known.has(s)&&!mentioned.has(s))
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
