// This module and its snapshots are requested only after a query. Keep the
// publishing index small and use the same ids and sources as the club screens.
;(()=>{
 'use strict'
 const leagues=['eng.1','esp.1','ger.1','ita.1','fra.1','kor.1','kor.2','other']
 const role={keepers:'골키퍼',defenders:'수비수',midfielders:'미드필더',attackers:'공격수'}
 const compact=v=>String(v||'').normalize('NFC').replace(/[^가-힣ㄱ-ㅎ\p{L}\d]/gu,'').toLowerCase()
 const norm=v=>compact(v).replace(/\p{Script=Latin}/gu,c=>c.normalize('NFD')[0]).replace(/ø/g,'o').replace(/ı/g,'i').replace(/ł/g,'l').replace(/ß/g,'ss')
 const initials=s=>compact(s).replace(/[^가-힣]/g,'').replace(/[가-힣]/g,c=>'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0)-44032)/588)])
 const unique=arr=>[...new Set(arr.filter(Boolean))]
 const split=s=>s.split(/[\s·-]+/)
 const keys=values=>unique(values.flatMap(s=>[norm(s),initials(s)]))
 // Keep age groups attached to the name, including alternate spellings.
 // Bare alias tokens and Korean initials can also identify the senior team.
 function clubKeys(name,values,alias=''){
  const age=norm(name).match(/u(\d\d)$/)?.[1]
  if(!age)return keys(values)
  const qualified=alias.match(/[가-힣a-zÀ-ž]+(?:[ -]*u[ -]?\d\d|\s*\d\d\s*세\s*이하)/gi)||[]
  return unique([...values,...qualified].map(norm)).filter(s=>s.length>3&&
   (s.endsWith('u'+age)||s.endsWith(age+'세이하')))
 }
 const clubPath=/^\/teams\/([a-z0-9-]+)\/$/
 const playerPath=/^\/players\/(?:atlas\/(?:#(\d+)|(\d+)\/)|([a-z0-9-]+)\/)$/
 const cache=new Map()
 let snapshot
 async function read(path,validate){
  const prev=cache.get(path)
  if(prev&&Date.now()-prev.time<300000)return prev.value
  const r=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(7500)})
  if(!r.ok)throw Error(path)
  const value=await r.json()
  if(!validate(value))throw Error(path)
  if(r.headers.get('X-CC-Saved')==='1')value.saved=true
  cache.set(path,{value,time:Date.now()})
  return value
 }
 async function load(index){
  const failed=[]
  const file=(path,test)=>read(path,test).catch(()=>{failed.push(path);return {}})
  const [book,translations,wire,records,rules,tv,...groups]=await Promise.all([
   file('/teams/data41/subscriptions/index.json',v=>v.teams&&v.events&&v.players&&v.leagues),
   file('/teams/cup-names.json',v=>v&&Object.keys(v).length),
   file('/news/wire.json',v=>Array.isArray(v.rows)),
   file('/records/finder105.json',v=>v.players&&v.clubs&&v.duels&&v.matches),
   file('/watch/listings.json',v=>v.matches&&v.competitions),
   window.ccBroadcast||import('/pulse/broadcast.js?v=171').then(()=>window.ccBroadcast).catch(()=>null),
   ...leagues.map(g=>file('/teams/data41/'+g+'.json',v=>Object.values(v).some(c=>Array.isArray(c.roster))))
  ])
  const next=build(index,book,translations,wire.rows||[],groups,tv)
  if(records.players){
   let guide=new Map()
   if(book.events&&rules.matches&&tv&&!rules.saved&&!book.saved){
    try{guide=tv.compile(book,rules,[])}catch{failed.push('tv')}
   }else if(!tv)failed.push('tv')
   next.answers=recordIndex(next,records,guide,book,tv)
   next.answers.briefs=index.filter(b=>b.kind==='brief'&&b.matchId&&b.kickoff&&/^\/news\/[a-z0-9-]+\/$/.test(b.url))
  }
  snapshot=next
  return failed.length
 }
 function build(index,book,translations,wire,groups,tv){
  const clubs=new Map(),profiles=new Map(),people=new Map(),teams=new Map(),aliases=new Map()
  for(const row of index){
   const club=clubPath.exec(row.url)
   if(club&&row.kind==='club')clubs.set(club[1],row)
   if(row.kind==='player'&&row.id.startsWith('player-')&&playerPath.test(row.url)&&['선수 기록','해외파'].includes(row.category)&&row.id!=='player-korean')profiles.set(row.id.slice(7),row)
  }
  for(const [en,ko] of Object.entries(translations)){
   if(!aliases.has(ko))aliases.set(ko,[])
   aliases.get(ko).push(en)
  }
  const playerNames=new Set([...profiles.values()].map(p=>p.title.split(' 경기')[0]))
  const roster=Object.assign({},...groups)
  const directory={...book.teams}
  for(const [slug,c] of Object.entries(roster)){
   if(clubs.has(slug)&&!directory[c.id])directory[c.id]=[clubs.get(slug).title.split(' 경기')[0],slug]
  }
  for(const [tid,[name,slug]] of Object.entries(directory)){
   if(!/^\d+$/.test(tid)||!name||/승자$|패자$/.test(name))continue
   const existing=clubs.get(slug)
   const extra=!slug
   if(!extra&&!existing&&!Object.hasOwn(roster,slug))continue
   const words=existing?.alias||''
   const full=existing?.title.split(' 경기')[0]||name
   const english=words.match(/[a-zÀ-ž]+(?:[ .'-]+[a-zÀ-ž]+)*/gi)||[]
   const tags=split(words).filter(x=>x.length>=2&&!playerNames.has(x)&&!/^(FC|SC|AC|city|united|man|real|경기|일정|중계|보는법)$/i.test(x)&&!existing.category.includes(x))
   const terms=clubKeys(name,[name,full,slug,...aliases.get(name)||[],...english,...tags,...teamWords(name)],words)
   const item={kind:'club',id:'club-'+(slug||tid),title:full,url:extra?'/teams/?club='+tid:'/teams/'+slug+'/',category:existing?.category||'대회 참가 구단'}
   teams.set(tid,{tid,slug,name,terms,item,games:[],players:[]})
  }
  const matchUrls=new Map(),events=new Map()
  for(const [id,g] of Object.entries(book.events||{})){
   if(!Array.isArray(g)||g[4]||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(g[0])||typeof g[5]!=='string'||!/^\/(?:match|live)\/\?[a-z0-9=&-]+$/i.test(g[6]))continue
   const ms=Date.parse(g[0]+':00+09:00')
   if(!Number.isFinite(ms))continue
   const ids=tv?.fixtureIds?.(book,id)||[id]
   if(id!==ids[0])continue
   const item={kind:'match',id:'match-'+id,title:g[5],url:g[6],category:g[0].replace('T',' ')+' · '+(book.leagues[g[3]]||g[3]),ms,stamp:g[0],mid:id}
   item.competition=g[3]
   events.set(id,item)
   // Index the same match object on both clubs for pair searches. Keep each
   // player's original route when the question is about a specific player.
   if(ids.length>1||g[6].startsWith('/match/?player=')){
    const links=ids.map(key=>book.events[key]?.[6]).filter(u=>/^\/match\/\?player=[a-z0-9-]+&date=\d{4}-\d{2}-\d{2}$/.test(u))
    if(links.length&&g[2])for(const [pid,tid] of Object.entries(book.players||{})){
     if(tid&&g.slice(1,3).includes(tid)&&/^[a-z0-9-]+$/.test(pid)&&tv?.eligible?.(book,pid,g[0])!==false)
      links.push('/match/?player='+pid+'&date='+g[0].slice(0,10))
    }
    item.links=unique(links)
    for(const url of item.links)matchUrls.set(url,item.url)
   }
   const clubs=ids.length===1?g.slice(1,3):new Set(ids.flatMap(key=>book.events[key].slice(1,3)))
   for(const tid of clubs)teams.get(tid)?.games.push(item)
  }
  const own=new Map()
  for(const [id,p] of profiles){
   if(!/^\d+$/.test(id))own.set(book.players?.[id]+'|'+p.title.split(' 경기')[0],p)
  }
  const used=new Set()
  function add(team,raw,pid,position,no,profile){
   const playerId=profile?.id.slice(7)
   const inactive=book.players?.[playerId]===null
   if(profile&&Object.hasOwn(book.players||{},playerId))team=teams.get(book.players[playerId])
   if(profile)used.add(profile.url)
   const name=profile?.title.split(' 경기')[0]||window.ccPlayerName(raw)
   const english=profile?.alias?.match(/^[a-zÀ-ž.' -]+/i)?.[0]||''
   const names=[name,raw,window.ccPlayerName(raw),english]
   if(english)names.push(english.trim().split(/\s+/).reverse().join(' '))
   if(profile?.category==='해외파')names.push(profile.id.slice(7).replaceAll('-',' '))
   const parts=unique([...names.flatMap(split),...(profile?.category==='선수 기록'?split(profile.alias||''):[])])
   const main=keys(names),terms=keys(parts)
   const category=inactive?'이전 소속팀 기록':[team?.name||profile?.desc.split(' · ')[0],position,no!=null?no+'번':''].filter(Boolean).join(' · ')
   const item={kind:'player',id:'member-'+pid,title:name,category,url:profile?.url||'/teams/'+team.slug+'/?tab=squad&member='+pid}
   const p={team,item,main,terms,raw,profile}
   people.set(item.url,p)
   if(team)team.players.push(p)
  }
  for(const team of teams.values()){
   const record=roster[team.slug]
   if(!record||String(record.id)!==team.tid)continue
   for(const [pos,no,raw,,pid] of record.roster){
    if(!Object.hasOwn(role,pos)||!raw||!/^\d+$/.test(pid))continue
    add(team,raw,pid,role[pos],no,profiles.get(String(pid))||own.get(team.tid+'|'+raw))
   }
  }
  for(const [id,p] of profiles)if(!used.has(p.url))add(teams.get(book.players?.[id]),p.title.split(' 경기')[0],id,'',null,p)
  const articles=[],seen=new Set()
  for(const row of wire){
   if(!Array.isArray(row))continue
   const [,iso,headline,url,source]=row
   const t=Date.parse(iso)
   if(!Number.isFinite(t)||Date.now()-t>14*86400000||t>Date.now()+300000||typeof headline!=='string'||!/^https:\/\/[a-z0-9.-]+\//i.test(url))continue
   const title=window.ccNewsTitle(headline),key=norm(title)
   if(!key||seen.has(key))continue
   seen.add(key)
   articles.push({key,item:{kind:'story',id:'wire-'+articles.length,url,title,category:source+' · '+new Date(t+32400000).toISOString().slice(0,10)}})
  }
  return {teams,people,articles,matchUrls,events}
 }
 function profilesMatch(x,q){
  if(!['player','club'].includes(x.kind))return false
  return initials(x.title.split(' 경기')[0])===q||x.kind==='club'&&split(x.alias||'').some(k=>initials(k)===q)
 }
 function original(term,base){
  if(!snapshot)return base
  const {teams,people,articles}=snapshot
  const raw=term.trim().slice(0,100)
  const intent=raw.match(/\s*(기사|뉴스|매거진|해설|일정|경기|중계|결과)$/)?.[1]
  const story=/^(기사|뉴스|매거진|해설)$/.test(intent)
  const q=norm(intent?raw.slice(0,-intent.length):raw)
  if(!q||intent==='매거진'||intent==='해설')return base
  const first=[],rest=[],linked=new Set(),matches=[],news=[],words=new Set()
  const prefixes=new Map()
  const addWord=s=>{const key=norm(s);if(key.length>=2&&/[가-힣a-z]/.test(key))words.add(key)}
  addWord(q)
  for(const team of teams.values()){
   const exact=team.terms.includes(q)
   const long=q.length>=2&&team.terms.some(x=>x.includes(q))
   if(exact||long){
    if(exact){
     linked.add(team)
     addWord(team.name)
     for(const p of team.players)rest.push(p.item)
    }
    if(!intent)(exact?first:rest).push(team.item)
   }
   for(const s of team.terms){
    if(s.length<2||s===q||q.length-s.length<2||/^[ㄱ-ㅎ]+$/.test(q)&&!raw.includes(' '))continue
    const tail=q.startsWith(s)?q.slice(s.length):q.endsWith(s)?q.slice(0,-s.length):''
    if(tail){if(!prefixes.has(team))prefixes.set(team,[]);prefixes.get(team).push(tail)}
   }
  }
  const ranked=[]
  for(const p of people.values()){
   const {team,main,terms,item}=p
   const score=x=>main.includes(x)?5:terms.includes(x)?4:x.length>=2&&main.some(k=>k.startsWith(x))?3:x.length>=2&&main.some(k=>k.includes(x))?2:0
   let rank=score(q)
   for(const tail of prefixes.get(team)||[]){
    const n=score(tail)
    if(n)rank=Math.max(rank,n+2)
   }
   if(!rank)continue
   ranked.push({p,rank})
   if(rank>=4){
    if(team)linked.add(team)
    addWord(item.title)
    addWord(split(item.title).at(-1))
   }
  }
  ranked.sort((a,b)=>b.rank-a.rank)
  for(const {p,rank} of ranked)(rank>=4?first:rest).push(p.item)
  for(const team of linked){
   addWord(team.name)
   const now=Date.now(),games=team.games
   const next=games.filter(g=>g.ms>=now).sort((a,b)=>a.ms-b.ms)
   const past=games.filter(g=>g.ms<now).sort((a,b)=>b.ms-a.ms)
   matches.push(...(intent==='결과'?past:[...next.slice(0,4),...past.slice(0,4)]).slice(0,8))
   if(!intent)rest.push(team.item)
  }
  const needles=[...words]
  const local=base.filter(x=>['mag','brief'].includes(x.kind))
  for(const {key,item} of articles)if(needles.some(w=>key.includes(w)))news.push(item)
  const result=new Map()
  function push(rows){
   for(const row of rows)if(!result.has(row.url))result.set(row.url,people.get(row.url)?.item||row)
  }
  if(story){
   push(local)
   push(news)
  }else if(intent){
   push(base.filter(x=>x.url.includes('?player=')))
   push(matches)
   push(base)
  }else{
   const direct=base.filter(x=>['club','player'].includes(x.kind)&&norm(x.title.split(' 경기')[0])===q)
   push(direct)
   if(/^[ㄱ-ㅎ]+$/.test(q)){
    push(base.filter(x=>profilesMatch(x,q)))
   }
   push(first)
   push(base)
   push(matches.slice(0,2))
   push(news.slice(0,2))
   push(rest)
   push(matches)
   push(news)
  }
  return [...result.values()]
 }
 // Match complete names first, then interpret the rest of the question.
 function recordIndex(data,records,guide,book,tv){
  const names=new Map(),clubs=new Map(),players=new Map(),spellings=new Map()
  function register(entity,aliases){
   for(const word of entity.player?keys(aliases):clubKeys(entity.team.name,aliases)){
    if((word.length<2&&word!==entity.name)||/^\d+$/.test(word))continue
    if(!names.has(word))names.set(word,new Set())
    names.get(word).add(entity)
    if(word.length>=3&&!/^[ㄱ-ㅎ]+$/.test(word))spellings.set(word,word.normalize('NFD'))
   }
  }
  const nicknames={
   'son-heung-min':['쏘니','소니','Sonny','흥민이','손흥민선수'],
   'lee-kang-in':['강인이','슛돌이','Kangin Lee'],
   'kim-min-jae':['괴물수비수','Minjae Kim'],
   'hwang-hee-chan':['황소','희찬이'],
   'man-utd':['맨유','맨체스터유나이티드','Man United','Manchester United','MUFC'],
   'man-city':['맨시티','Manchester City','MCFC'],arsenal:['아스날','아스널','거너스'],
   'real-madrid':['레알마드리드','레알'],barcelona:['바르사','바르셀로나'],
   psg:['파리생제르맹','PSG','파리생제르망'],tottenham:['토트넘','토튼햄','스퍼스','Tottenham Hotspur'],
   'bayern-munich':['바이에른','바이언','뮌헨','FC Bayern','바이에른뮌헨'],atletico:['ATM','AT마드리드','아틀레티코','아틀레티코마드리드'],
   'club-brugge':['브뤼헤','클럽브뤼허'],dortmund:['BVB','도르트문트'],liverpool:['리버풀','LFC'],
   'real-sociedad':['소시에다드'],gladbach:['묀헨','묀헨글라트바흐'],celtic:['셀틱','셀틱FC'],
   porto:['포르투','FC포르투'],nacional:['나시오날','CD나시오날'],rangers:['레인저스','레인저스FC']
  }
  for(const team of data.teams.values()){
   const id=team.slug,info=records.clubs[id]
   if(!Array.isArray(info)||!info[0])continue
   const entity={id,team,name:info[0],last:info[1],item:team.item}
   clubs.set(id,entity)
   register(entity,[team.name,info[0],id,...team.terms,...nicknames[id]||[]])
  }
  const international=new Map()
  for(const person of data.people.values()){
   const id=person.profile?.id.slice(7),info=records.players[id]
   if(!info&&/^\d+$/.test(id)&&person.profile.category==='선수 기록'){
    const entity={id,name:person.item.title,player:true}
    // Atlas can compare these players but they have no Korean season archive.
    for(const word of new Set([...person.main,...person.terms])){
     if(word.length<2||/^\d+$/.test(word))continue
     if(!international.has(word))international.set(word,new Set())
     international.get(word).add(entity)
    }
   }
   if(!Array.isArray(info)||!info[0]||players.has(id))continue
   const [name,club,last,form]=info,team=book.players?.[id]===null?null:data.teams.get(String(book.players?.[id]))||person.team
   const entity={id,name,club,last,form,team,item:person.item,player:true,profile:records.profiles?.[id]}
   players.set(id,entity)
   const en=person.profile.alias?.match(/^[a-zÀ-ž.' -]+/i)?.[0].trim()||''
   register(entity,[name,en,en.split(/\s+/).reverse().join(' '),id,...person.main,...nicknames[id]||[]])
  }
  const matches=Object.entries(records.matches).filter(([id,row])=>/^\d+$/.test(id)&&Array.isArray(row)&&typeof row[0]==='string'&&Array.isArray(row[3])&&Array.isArray(row[4])).sort((a,b)=>b[1][0].localeCompare(a[1][0]))
  const playerNames=[...names].filter(([,hits])=>hits.size===1&&hits.values().next().value.player)
   .map(([name])=>name).sort((a,b)=>b.length-a.length)
  const archive=new Map()
  for(const [id,[t,title]] of matches){
   const score=records.finals?.[id],teams=records.finalTeams?.[id]
   if(!teams||!validScore(score))continue
   const [a,b,people]=teams,kr=people.map(([side,slug])=>[side,null,null,null,slug])
   archive.set(id,{t,names:title.split(' vs '),state:'post',a,b,kr,score})
  }
  return {names,spellings,clubs,players,international,matches,playerNames,records,archive,events:data.events,teams:data.teams,appearances:records.appearances,clubHistory:records.clubHistory,
   duels:records.duels,meetings:records.meetings,recentPairs:records.recentPairs,months:records.months,roundups:records.roundups,guide,book,tv,calendar:!!book.events,saved:records.saved||book.saved}
 }
 function closeEnough(a,b){
  if(Math.abs(a.length-b.length)>1)return false
  if(a.length>b.length)return closeEnough(b,a)
  let i=0
  while(i<a.length&&a[i]===b[i])i++
  if(a.length<b.length)return a.slice(i)===b.slice(i+1)
  return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
 }
 function identify(query,index,fuzzy=false){
  const one=s=>{
   const hits=index.names.get(s)
   return hits?.size===1?[...hits][0]:null
  }
  const exact=one(query)
  if(exact)return {who:exact}
  // Either team can be named first. Never substitute an unrelated pair.
  for(let i=query.length-1;i>=1;i--){
   const left=one(query.slice(0,i))
   if(!left||left.player)continue
   const tail=query.slice(i),right=one(tail)||one(tail.replace(/^(vs|대|와|과|하고|랑|이랑)/,''))
   if(right&&!right.player&&left!==right)return {who:left,other:right}
  }
  if(!fuzzy||query.length<3||query.length>32||index.names.has(query)||!/^[가-힣a-z]+$/.test(query))return {}
  const normalized=query.normalize('NFD'),hits=new Set()
  for(const [word,letters] of index.spellings){
   // A swapped Korean syllable can change multiple decomposed letters.
   if((closeEnough(normalized,letters)||query.length>=4&&query.length===word.length&&closeEnough(query,word))&&one(word))hits.add(one(word))
  }
  return hits.size===1?{who:[...hits][0],corrected:true}:{}
 }
 // Dates and dayparts always follow Korean kickoff time, even for visitors abroad.
 const dayMs=86400000
 const kst=ms=>new Date(ms+32400000).toISOString().slice(0,10)
 const bands={새벽:[0,6],아침:[6,9],오전:[0,12],오후:[12,18],저녁:[18,21],밤:[18,30]}
 function windowFor(raw,now){
  const date=raw.match(/(?:(\d{4})\s*[년./-]\s*)?(\d{1,2})\s*[월./-]\s*(\d{1,2})(?:\s*일(?!정))?/)
  const rest=norm(date?raw.replace(date[0],''):raw)
  const night=!date&&rest.match(/지난밤|어젯밤|어제밤|오늘밤/)?.[0]
  if(night){
   const view=night.startsWith('오늘')?'night':'lastnight'
   const start=window.ccBroadcast?.period?.(view,now)?.[0]??
    Date.parse(kst(now-6*3600000)+'T18:00:00+09:00')-(view==='lastnight'?dayMs:0)
   const target=kst(start),endDate=kst(start+12*3600000)
   return {target,endDate,view,text:rest.replace(night,''),part:night,label:target+' 18:00 ~ '+endDate+' 06:00',
    fits:t=>t.length>=16&&t>=target+'T18:00'&&t<endDate+'T06:00'}
  }
  // 모레이렌스 is a club name, not a request for the day after tomorrow.
  const relative=rest.match(/그제|어제|오늘|내일|모레(?!이렌스)/)?.[0]
  const weekend=rest.match(/(?:지난|이번|다음)?주말/)?.[0]
  const week=weekend?(weekend==='주말'?'이번주':weekend.slice(0,-1)):rest.match(/지난주|이번주|다음주/)?.[0]
  const part=rest.match(/새벽|아침|오전|오후|저녁|밤/)?.[0]
  let target='',endDate=''
  if(week&&!relative&&!date){
   const weekday=(new Date(now+32400000).getUTCDay()+6)%7
   const monday=now+dayMs*({지난주:-7,이번주:0,다음주:7}[week]-weekday)
   target=kst(monday+(weekend?5:0)*dayMs);endDate=kst(monday+6*dayMs)
  }else if(date){
   const year=Number(kst(now).slice(0,4))
   const days=date[1]?[Number(date[1])]:[year,year-1,year+1]
   const nearest=days.map(y=>Date.UTC(y,+date[2]-1,+date[3]))
    .sort((a,b)=>Math.abs(a-now)-Math.abs(b-now))[0]
   if(new Date(nearest).getUTCMonth()+1!==+date[2]||new Date(nearest).getUTCDate()!==+date[3])return
   target=kst(nearest)
  }else if(relative||part){
   target=kst(now+dayMs*({그제:-2,어제:-1,오늘:0,내일:1,모레:2}[relative]||0))
  }
  const text=(part?rest.replace(part,''):rest).replace(weekend||week||'','')
  const [start,end]=bands[part]||[0,24]
  const inRange=t=>endDate?t.slice(0,10)>=target&&t.slice(0,10)<=endDate:t.startsWith(target)
  const fits=(t,monthDay=false)=>{
   if(part&&t.length<16)return false
   const hour=+t.slice(11,13),dawn=part==='밤'&&hour<6
   const day=dawn?kst(Date.parse(t.slice(0,10)+'T00:00:00+09:00')-dayMs):t
   return (monthDay?day.slice(5,10)===target.slice(5,10):inRange(day))&&(!part||dawn||hour>=start&&hour<end)
  }
  const label=target+(endDate?' ~ '+endDate:'')+(part?' '+part+' ('+String(start).padStart(2,'0')+'–'+String(end%24).padStart(2,'0')+'시)':'')
  return {text,target,endDate,part,label,fits,relative,noYear:!!date&&!date[1]}
 }
 function channelFor(index,g){
  const tv=g&&index.guide.get(g.mid)
  if(!tv)return '중계 미확인'
  return window.ccBroadcast.description(tv)+(tv.type==='league'?' · 개별 편성 미확인':'')
 }
 function validScore(score){
  return Array.isArray(score)&&score.length===2&&score.every(n=>Number.isInteger(n)&&n>=0&&n<100)
 }
 function resultFeed(index){
  const feed=new Map(index.archive)
  if(!index.saved){
   if(Date.now()-checked<30000)for(const [id,r] of Object.entries(live||{})){
    if(/^\d+$/.test(id)&&r?.source==='FotMob'&&r.u?.endsWith('#'+id)&&Array.isArray(r.kr))feed.set(id,r)
   }
   for(const [id,r] of window.ccDay?.snapshot?.(true)||[]){
    if(r.state!=='pre'||!feed.has(id))feed.set(id,r)
   }
  }
  return feed
 }
 function performance(status,minutes,rating,goals,assists){
  return [status+(Number.isInteger(minutes)?' '+minutes+'분':''),goals>0?goals+'골':'',assists>0?assists+'도움':'',
   rating>0&&rating<=10?'평점 '+rating:''].filter(Boolean).join(' · ')
 }
 function resultCard(index,game,feed){
  if(game.ms>Date.now())return
  const [id,r]=index.tv?.findRecord?.(index.book,game.mid,feed)||[]
  if(!r||!['post','in'].includes(r.state)||!validScore(r.score))return
  const parts=[r.state==='post'?'종료':'진행 중',game.title.replace(' vs ',' '+r.score.join('–')+' ')]
  if(validScore(r.decision?.pens))parts.push('승부차기 '+r.decision.pens.join('–'))
  for(const p of r.kr||[]){
   const slug=String(p[4]).replace(/^atlas\//,''),name=index.players.get(slug)?.name||p[2]
   const stats=r.stats?.find(x=>x[1]===p[1]&&x[0]===p[0])
   const row=index.appearances?.[slug]?.find(x=>x[0]===id&&x[1]===r.t)
   const text=stats?performance(p[5],stats[4],stats[3],stats[8],stats[9]):row?performance(...row.slice(4,9)):p[5]
   if(name&&text)parts.push(name+' '+text)
  }
  const url=game.url.startsWith('/match/?player=')?'/match/?day='+id:game.url
  return {...game,url,recordId:id,detail:parts.join(' · '),sensitive:true,saved:index.saved}
 }
 function overseas(index,period,duels=false){
  const byMatch=new Map()
  for(const p of index.players.values()){
   for(const g of p.team?.games||[]){
    if(!period.fits(g.stamp)||index.tv?.eligible?.(index.book,p.id,g.stamp)===false)continue
    if(!byMatch.has(g.mid))byMatch.set(g.mid,{game:g,players:new Map()})
    const sides=byMatch.get(g.mid).players
    if(!sides.has(p.team.name))sides.set(p.team.name,new Set())
    sides.get(p.team.name).add(p.name)
   }
  }
  const items=[...byMatch.values()].sort((a,b)=>a.game.ms-b.game.ms)
  if(!items.length&&!duels)return [{id:'kr-'+period.target,kind:'match',url:'/watch/?'+(period.view?'view='+period.view:'date='+period.target),
   category:period.label+' · 한국시간',title:'해외파 소속팀 일정',
   detail:index.calendar?'이 시간대에 등록된 경기가 없어요.':'일정 확인 중 · 중계표 보기',saved:index.saved}]
  const feed=resultFeed(index)
  return items.flatMap(({game,players})=>{
   const sides=game.title.split(' vs ')
   const matchup=sides.length===2&&players.size===2&&sides.every(n=>players.has(n))
   if(duels&&!matchup)return []
   const title=matchup?sides.map(n=>[...players.get(n)].join(' · ')).join(' vs ')+' 맞대결':
    [...players.values()].flatMap(side=>[...side]).join(' · ')+' 소속팀 경기'
   const result=resultCard(index,game,feed)
   return {...(result||game),saved:index.saved,title,...(duels?{url:meetingUrl(index,game,feed),sensitive:!!result}:{}),
    category:game.stamp.replace('T',' ')+' 한국시간'+(period.part?' · '+period.part:''),
    detail:result?.detail||game.title+' · '+(game.ms<Date.now()-3*3600000?'결과 확인 중':channelFor(index,game))}
  })
 }
 function duelRow(index,key,who,other){
  const standalone=index.duels[key],fixture=!standalone&&!index.meetings?.[key]&&index.recentPairs?.[key]
  const info=index.meetings?.[key]||fixture
  if(!standalone&&(!Array.isArray(info)||!/^\d+$/.test(info[7])))return
  const [first,last]=key.split('--')
  const [day,home,x,y,a,d,b,mid]=info||[standalone[0],...standalone[1]]
  if(![first,last].includes(home)||![x,y].every(Number.isInteger))return
  const left=who.team.name,right=other.team.name
  const homeName=home===who.id?left:right
  const awayName=home===who.id?right:left
  const score=day+' · '+homeName+' '+x+'–'+y+' '+awayName
  const counted=[a,d,b].every(n=>Number.isInteger(n)&&n>=0)&&a+d+b>0
  const category=counted?left+(fixture?' 기준 · 확인된 ':' 기준 · 최근 ')+(a+d+b)+'경기':'맞대결'
  const summary=counted?(who.id===first?a:b)+'승 '+d+'무 '+(who.id===first?b:a)+'패 · ':''
  return {kind:'record',id:'duel-'+key,url:standalone?'/records/duels/'+key+'/':fixture?'/match/?fixture='+mid:'/match/?game='+mid+'#h2h',
   title:left+' vs '+right+' 상대 전적',category,detail:summary+score,sensitive:true}
 }
 function seasonAnswer(who,intent,row){
  if(/평점/.test(intent))return {...row,detail:'시즌 평균 평점 미제공 · 최근 경기 평점 보기',url:row.url+'#recent99'}
  const field=/공격포인트/.test(intent)?'points':/득점|골/.test(intent)?'goals':/도움/.test(intent)?'assists':/출전/.test(intent)?'apps':''
  const season=who.profile?.season
  if(!Array.isArray(season)||season.length!==5||!season[0])return {...row,detail:'이번 시즌 기록 미확인 · 시즌별 기록 보기'}
  const [year,apps,goals,assists,checked]=season
  const stats={apps:[apps,'경기 출전'],goals:[goals,'골'],assists:[assists,'도움']}
  const values=[...new Set([field,...Object.keys(stats)])].filter(k=>k&&k!=='points')
   .map(k=>Number.isInteger(stats[k][0])?stats[k].join(''):'').filter(Boolean)
  if(field==='points'&&Number.isInteger(goals)&&Number.isInteger(assists))values.unshift('공격포인트 '+(goals+assists)+'개')
  return {...row,url:row.url+(field&&field!=='points'?'#'+field:''),sensitive:true,
   category:[year,who.profile?.currentClub,'공식전 합계'].filter(Boolean).join(' ')+' · '+checked+' 기준',detail:values.join(' · ')||'기록 미확인'}
 }
 // Unlike a club schedule, an appearance follows the player across transfers.
 // The archive supplies both the match identity and every stat shown below.
 const leagueAliases={
  프리미어리그:['epl','잉글랜드프리미어리그'],분데스리가:['독일분데스리가'],
  리그1:['리그앙','프랑스리그앙'],efl챔피언십:['챔피언십'],mls:['메이저리그사커','미국mls'],
  uefa챔피언스리그:['챔피언스리그','챔스','ucl'],uefa유로파리그:['유로파리그','유로파','uel'],
  uefa콘퍼런스리그:['콘퍼런스리그','컨퍼런스리그','uecl'],포르투갈프리메이라리가:['프리메이라리가']
 }
 const leagueWords=name=>[norm(name),...leagueAliases[norm(name)]||[]]
 // Only competitions with a standings view. Cup brackets and individual
 // player rankings have different routes and must not be treated as tables.
 const extraTables={61:'프리메이라리가',9084:'프리미어리그 2',71:'튀르키예 쉬페르리그',
  146:'독일 2부 분데스리가',208:'독일 3부 리가',38:'오스트리아 분데스리가'}
 const tables={
  47:['epl','pl','잉글랜드프리미어리그','premierleague','프리미엄리그','피엘'],
  87:['스페인라리가','laliga','프리메라리가'],54:['독일분데스리가','분데스','bundesliga'],
  55:['세리에','이탈리아세리에a','seriea'],53:['리그앙','프랑스리그앙','ligue1'],
  42:['uefa챔피언스리그','챔스','ucl'],73:['uefa유로파리그','유로파','uel'],
  9080:['케이리그1','k리그','케이리그','kleague1'],9116:['케이리그2','k리그','케이리그','kleague2'],
  130:['메이저리그사커','미국mls'],223:['j리그','제이리그','일본j1리그'],
  61:['포르투갈프리메이라리가','포르투갈1부','포르투갈1부리그','포르투갈리그','리가포르투갈','primeiraliga','ligaportugal'],
  9084:['pl2','프리미어리그u21','잉글랜드프리미어리그2','premierleague2','epl2'],
  71:['쉬페르리그','슈페르리그','튀르키예리그','터키리그','터키쉬페르리그','superlig'],
  146:['2분데스리가','분데스리가2','분데스리가2부','독일2부','독일2부리그','2bundesliga'],
  208:['3리가','독일3부','독일3부리그','독일3리가','3liga'],
  38:['오스트리아리그','오스트리아1부','austrianbundesliga']
 }
 const tableName=(index,code)=>extraTables[code]||index.book.leagues?.[code]
 const rankPattern=/^(?:현재|실시간|최신|이번시즌)?(.+?)의?(?:현재|실시간|최신|이번시즌|구단|팀)?(?:순위표?|순의|standings|table|몇위(?:야|인가요|인지)?)(?:알려줘|보여줘|보기)?$/
 const rankQuery=text=>text.replace(/^순위표?(.+)$/,'$1순위').match(rankPattern)
 const tableWords=(index,k)=>[norm(tableName(index,k)),...tables[k]].filter(Boolean)
 function clubTable(index,word){
  const find=key=>{
   const hits=index.names.get(key)
   const club=key==='레알'?index.clubs.get('real-madrid'):hits?.size===1?hits.values().next().value:null
   if(!club||club.player||!/^[a-z0-9-]+$/.test(club.id))return
   const league=club.item.category
   const code=Object.keys(tables).find(k=>tableName(index,k)===league)
   return {club,league,code}
  }
  const key=word.replace(/의?(?:현재)?리그$/,'')
  const hit=find(word)||find(key)||find(key.replace(/^fc|fc$/g,''))
  if(hit)return hit
  // Accept "맨유 EPL 순위" only when the club plays in the requested league.
  for(const k of Object.keys(tables))for(const name of tableWords(index,k)){
   const other=word.startsWith(name)?word.slice(name.length):word.endsWith(name)?word.slice(0,-name.length):''
   const match=other&&find(other)
   if(match?.code===k)return match
  }
 }
 // The analysis snapshot includes every team's results and form. Fetch it
 // only for a club's rank; a league search needs no extra data.
 const rankFiles=new Map()
 const overseasPath='/teams/data41/overseas166.json'
 const tableFile=code=>extraTables[code]?overseasPath:'/records/analysis102/clubs.json'
 function needsRank(term){
  const m=rankQuery(norm(term.slice(0,100)))
  if(!m||!snapshot?.answers)return
  const index=snapshot.answers
  if(Object.keys(tables).some(k=>tableWords(index,k).includes(m[1]))||/득점|도움|선수|평점|공격포인트/.test(m[1]))return
  const hit=clubTable(index,m[1])
  if(hit&&!hit.code||!hit&&index.names.has(m[1]))return
  const path=hit?tableFile(hit.code):overseasPath,previous=rankFiles.get(path)
  if(!previous||Date.now()-previous.time>=(previous.data?300000:30000))return path
 }
 async function loadRank(path){
  const data=await read(path,v=>v&&typeof v==='object'&&!Array.isArray(v)).catch(()=>null)
  rankFiles.set(path,{data,time:Date.now()})
 }
 function divisions(){
  const data=rankFiles.get(overseasPath)?.data
  const latest=new Map()
  for(const d of Object.values(data||{})){
   if(!d||!Object.hasOwn(extraTables,d.league)||!Array.isArray(d.table)||d.total!==d.table.length||!/^\d{4}-\d\d-\d\d$/.test(d.day))continue
   if(!latest.has(d.league)||latest.get(d.league).day<d.day)latest.set(d.league,d)
  }
  return latest
 }
 function tableOnlyClub(word){
  // A team without its own club page can still open the full league table.
  // Keep the U21 suffix even when matching a nickname like 맨유.
  const hits=[]
  for(const [code,d] of divisions())for(const row of d.table){
   if(!Array.isArray(row)||!/^\d+$/.test(row[1])||typeof row[2]!=='string')continue
   const age=norm(row[2]).endsWith('u21')?'u21':''
   const name=age?norm(row[2]).slice(0,-3):row[2]
   if(teamWords(name).some(s=>s+age===word)){
    hits.push({club:{id:row[1],name:row[2],team:{tid:row[1]}},league:extraTables[code],code})
   }
  }
  if(hits.length===1)return hits[0]
 }
 function ranking({club,league,code}){
  const data=rankFiles.get(tableFile(code))?.data,tid=club.team.tid
  if(!data||data.saved)return
  let day,rank
  if(extraTables[code]){
   const table=divisions().get(code)
   const line=table?.table.find(row=>Array.isArray(row)&&row[1]===tid)
   if(!line)return
   day=table.day;rank=[line[0],line[3],line[8]]
  }else{
   const team=data[tid]
   if(team?.slug!==club.id||team.league!==league)return
   day=team.rankDay;rank=team.rank
  }
  if(!Array.isArray(rank)||rank.length<3||!rank.every(Number.isInteger)||rank[0]<1||rank[1]<1||
     rank[2]>rank[1]*3||!/^\d{4}-\d\d-\d\d$/.test(day)||day>kst(Date.now())||day<kst(Date.now()-7*dayMs))return
  return rank[0]+'위 · 승점 '+rank[2]+' · '+rank[1]+'경기 ('+day.slice(5).replace('-','.')+' 기준)'
 }
 function standings(index,text){
  const m=rankQuery(text)
  if(!m)return
  const choices=Object.entries(tables).flatMap(([code,aliases])=>{
   const name=tableName(index,code)
   if(!name)return []
   const words=[norm(name),...aliases]
   const exact=words.includes(m[1])
   // A different division (J2, Serie B, Premier League 2) is not a typo.
   const typo=m[1].length>=4&&/^[가-힣]+$/.test(m[1])&&words.some(w=>/^[가-힣]{4,}$/.test(w)&&closeEnough(m[1].normalize('NFD'),w.normalize('NFD')))
   if(!exact&&!typo)return []
   return [{kind:'record',id:'standing-'+code,url:'/competitions/'+code+'/#standings',title:name+' 순위표',
    category:'대회 순위',detail:extraTables[code]?'전체 구단 순위와 승점':'구단별 승점과 잔여 경기',correction:exact?null:name}]
  })
  const exact=choices.filter(r=>!r.correction)
  if(exact.length)return exact
  const hit=clubTable(index,m[1])||tableOnlyClub(m[1])
  if(hit){
   const {club,league,code}=hit
   if(!code)return [{...club.item,id:'standing-'+club.id,detail:'구단 정보와 경기 일정'}]
   const detail=ranking(hit)
   return [{kind:'record',id:'standing-'+club.id,url:'/competitions/'+code+'/?team='+club.id+'#standings',
    category:league,title:club.name+' 리그 순위',detail:detail||league+' 순위표에서 보기',sensitive:!!detail},club.item].filter(Boolean)
  }
  if(choices.length===1)return choices
 }
 function seasonStats(index,who,year,text,league){
  const profile=who.profile||{},regular=profile.league
  const current=profile.season?.[0]===year
  const official=current?profile.season:profile.years?.find(r=>r[0]===year)
  const cupOnly=/컵대회|컵경기/.test(text)
  const leagueOnly=!!league||text.includes('정규리그')
  const field=/공격포인트/.test(text)?'points':/득점|골/.test(text)?'goals':/도움/.test(text)?'assists':
   /출전시간|몇분/.test(text)?'minutes':/선발/.test(text)?'starts':/출전/.test(text)?'apps':''
  const summary=(apps,goals,assists,minutes,starts)=>{
   const values={apps:[apps,'경기'],goals:[goals,'골'],assists:[assists,'도움'],minutes:[minutes,'분'],starts:[starts,'경기 선발'],
    points:[Number.isInteger(goals)&&Number.isInteger(assists)?goals+assists:null,'공격포인트']}
   const fields=field==='goals'&&text.includes('도움')?['goals','assists']:field?[field]:['apps','goals','assists']
   return fields.map(k=>Number.isInteger(values[k][0])?values[k].join(''):'').filter(Boolean).join(' ')
  }
  const lines=[]
  if(cupOnly&&profile.cup?.[0]===year&&!league){
   const line=summary(...profile.cup.slice(1))
   if(line)lines.push('컵대회 '+line)
   else if(field==='assists'&&profile.cup[1]!=null)lines.push('컵대회 도움 미확인')
  }
  if(!cupOnly&&regular?.[0]===year&&(!league||leagueWords(regular[1]).includes(norm(league)))&&!text.includes('공식전')){
   const line=summary(...regular.slice(2,7))
   if(line)lines.push(regular[1]+' 정규리그 '+line)
  }
  if(official&&!leagueOnly&&!cupOnly){
   const line=summary(...official.slice(1,4))
   if(line)lines.push('공식전 합계 '+line)
  }
  const anchor=official?'#season-'+year.replace(/\/(\d\d)$/,'-20$1'):''
  const scope=cupOnly?'cup':leagueOnly?'league':'all'
  const focus=current&&profile.currentClub&&lines.length
  const url=focus?'/players/season/?player='+who.id+'&scope='+scope:'/records/players/'+who.id+'/'+anchor
  return [{kind:'record',id:'year-'+who.id,person:who.name,category:year+' 시즌'+(focus?' · '+profile.currentClub:''),title:who.name+' 시즌 기록',
   url,sensitive:!!lines.length,saved:index.saved,
   detail:lines.join(' · ')||'이 조건의 시즌 기록은 아직 없어요.'}]
 }
 function seasonSearch(raw,index,now){
  if(!/20\d\d|개막|정규\s*리그|컵\s*(?:대회|경기)|공식전|프리\s*시즌|시즌\s*첫/.test(raw))return
  // Keep a full calendar date in the date parser. 2026/27 is a season.
  if(/20\d\d\s*[년./-]\s*\d{1,2}\s*[월./-]\s*\d/.test(raw))return
  const token=raw.match(/(20\d\d)(?:\s*[-/]\s*(\d{4}|\d{2}))?(?!\d)\s*년?/)
  if(token?.[2]&&String(+token[1]+1).slice(-token[2].length)!==token[2])return
  const year=token?token[1]+(token[2]?'/'+token[2].slice(-2):''):''
  const text=norm(token?raw.replace(token[0],''):raw)
  if(year&&(metricPattern.test(text)||/평점$/.test(text))){
   return appearanceAnswers(index,{text:text.replace('시즌',''),year,label:year+' 시즌'},now)
  }
  const opener=/개막|시즌첫/.test(text),pre=text.includes('프리시즌')
  let rest=text.replace(/개막경기|개막전|개막|시즌첫경기|정규리그|컵대회|컵경기|프리시즌|이번시즌|시즌|다음|경기|일정|시간|언제|몇시|킥오프|알려줘|보여줘|몇개|몇분|몇|기록|성적|스탯|공식전|출전|선발|득점수?|골수?|도움|공격포인트|이야/g,'')
  const comps=index.records.competitions||{}
  let code,league
  for(const [key,name] of Object.entries(index.book.leagues||{})){
   const word=leagueWords(name).find(a=>rest.startsWith(a)||rest.endsWith(a))
   if(word){code=key;league=name;rest=rest.replace(word,'');break}
  }
  const who=single(index,rest.replace(/의$/,''))
  if(rest&&!who||!who&&!code)return
  const asksFixture=opener||pre||/일정|다음|언제|몇시|킥오프|첫경기/.test(text)
  const asksStat=/컵대회|컵경기|공식전|골|도움|득점|출전|선발|몇분|기록|성적|스탯|공격포인트/.test(text)
  const hasYear=year&&(who?.profile?.years?.some(r=>r[0]===year)||who?.profile?.league?.[0]===year)
  if(who?.player&&!asksFixture&&(asksStat||hasYear&&!text.includes('경기'))){
   const season=year||who.profile?.league?.[0]||who.profile?.season?.[0]
   if(season)return seasonStats(index,who,season,text,league)
  }
  if(who&&!who.team||pre&&(opener||!who))return
  const games=who?who.team.games:[...index.events.values()]
  if(who&&!code&&!pre){
   const regular=who.profile?.league?.[1]
   code=Object.keys(comps).find(k=>regular&&leagueWords(index.book.leagues[k]).includes(norm(regular)))||
    games.find(g=>['47','87','54','55','53','9080','9116','130','223'].includes(g.competition))?.competition
   league=index.book.leagues?.[code]||regular
  }
  const [season,first]=comps[code]||[]
  if(!pre&&(!league||year&&year!==season||opener&&!first)){
   if(who?.player&&year&&!asksFixture)return seasonStats(index,who,year,text,league)
   return
  }
  const fixtures=games.filter(g=>pre?g.competition==='프리시즌'&&(!year||g.stamp.startsWith(year.slice(0,4))):
   g.competition===(code||league)&&(!first||g.stamp>=first)).sort((a,b)=>a.ms-b.ms)
  const selected=opener?fixtures.slice(0,1):fixtures.filter(g=>g.ms>=now)
  const eligible=selected.filter(g=>!who?.player||index.tv?.eligible?.(index.book,who.id,g.stamp)!==false)
  const label=pre?'프리시즌':[season,league,opener?'개막전':text.includes('정규리그')?'정규리그':''].filter(Boolean).join(' ')
  const rows=[]
  if(!who&&code&&!pre&&!opener){
   const start=fixtures.find(g=>g.stamp===first)
   rows.push({kind:'match',id:'competition-'+code,url:'/competitions/'+code+'/',title:label+' 경기 일정',
    category:'대회 일정 · 한국시간',detail:start?'개막전 '+first.replace('T',' ')+' · '+start.title:'시즌 일정 보기',saved:index.saved})
  }
  const feed=resultFeed(index)
  for(const g of eligible.slice(0,12)){
   if(opener&&(who?g.ms-Date.parse(first+':00+09:00')>7*dayMs:g.stamp!==first))continue
   const result=resultCard(index,g,feed)
   rows.push({...g,title:g.title,person:who?.player?who.name:null,category:label+' · '+g.stamp.replace('T',' ')+' 한국시간',
    url:result?.url||g.url,saved:index.saved,sensitive:!!result,detail:result?.detail||
     (who?.player?who.name+' 소속팀 · ':'')+(g.ms<now?'결과 확인 중':channelFor(index,g))})
  }
  return rows.length?rows:undefined
 }
 function appearanceMatch(index,who,row,terms){
  const [id,,opponent,competition,,,,,,tid]=row
  const league=norm(competition),leagues=[league,...leagueAliases[league]||[]]
  if(leagues.some(x=>terms.has(x)))return true
  // A player's former club is only relevant while the player represented it.
  const club=norm(index.clubHistory?.[who.id]?.[id])
  if(club){
   const aliases=[club]
   if(club===norm(who.club)&&who.team?.name)aliases.push(norm(who.team.name))
   for(const alias of unique(aliases)){
    if(terms.has(alias)||leagues.some(c=>terms.has(c+alias)||terms.has(alias+c)))return true
   }
  }
  const team=index.teams.get(String(tid))
  const opponents=[...teamWords(opponent),norm(team?.name)]
  // The short report sometimes uses a longer spelling of the same club.
  const recent=who.profile?.recent?.find(g=>g[0]===id)
  if(recent)opponents.push(norm(recent[2]))
  for(const word of team?.terms||[]){
   const hits=index.names.get(word)
   if(hits?.size!==1)continue
   const [club]=hits
   if(!club.player&&club.team===team)opponents.push(word)
  }
  for(const word of unique(opponents)){
   for(const name of [word,word+'전']){
    if(terms.has(name)||leagues.some(c=>terms.has(c+name)||terms.has(name+c)))return true
   }
  }
  return false
 }
 function relatedReports(index,who,id,stamp){
  return index.briefs.filter(b=>String(b.matchId)===id&&b.kickoff===stamp&&b.date<=kst(Date.now()))
   .map(b=>({...b,title:who.name+' · '+(b.type==='preview'?'경기 프리뷰':'경기 리포트'),
    detail:b.title,person:who.name,sensitive:true}))
 }
 // Include short names only for known aliases. In particular, never drop
 // every '시티' or '유나이티드' suffix when matching two clubs.
 const teamAliases={'블랙번로버스':['블랙번','blackburn'],버밍엄시티:['버밍엄'],마더웰:['머더웰','motherwell'],
  oh뢰번:['뢰번','ohleuven'],킬마녹:['kilmarnock','킬마넉'],lafc:['로스앤젤레스fc'],스포르팅샤를루아:['샤를루아'],
  울버햄프턴:['울버햄튼','울브스','wolves'],fc포르투:['포르투','porto'],cd나시오날:['나시오날','nacional'],
  스완지시티:['스완지'],셀타비고:['셀타'],퀸즈파크레인저스:['qpr'],클럽브뤼헤:['브뤼헤','클럽브뤼허'],
  발렌시아:['발렌시아cf','valencia'],아틀레티코마드리드:['at마드리드','atm'],바이에른뮌헨:['뮌헨','바이언'],
  레인저스:['레인저스fc'],맨체스터시티:['맨시티','맨씨티'],맨체스터유나이티드:['맨유','맨체스터유나이티드fc'],
  애스턴빌라:['아스톤빌라'],브라이턴:['브라이튼'],아우스트리아빈:['오스트리아빈'],브렌트퍼드:['브렌트포드']}
 function teamWords(name){
  const key=norm(name)
  return [key,...teamAliases[key]||[]]
 }
 function pairSearch(index,subject,dates,now){
  const query=subject.replace(/(?:경기|결과|스코어|일정|몇시|언제)+$/,'')
  if(query.length<4||/상대전적|전적|비교|분석|평점|기록|하이라이트/.test(query))return
  if(!index.pairs){
   index.pairs=new Map()
   for(const game of index.events.values()){
    const sides=game.title.split(' vs ')
    if(sides.length!==2)continue
    for(const home of teamWords(sides[0]))for(const away of teamWords(sides[1])){
     for(const key of [home+away,away+home]){
      if(!index.pairs.has(key))index.pairs.set(key,[])
      index.pairs.get(key).push(game)
     }
    }
   }
  }
  const games=index.pairs.get(query.replace('vs',''))
  if(!games)return
  const feed=resultFeed(index),past=[],future=[]
  for(const g of games){
   if(dates.target&&!dates.fits(g.stamp))continue
   const card=resultCard(index,g,feed)
   if(card)past.push(card)
   else if(g.ms>=now)future.push({...g,detail:channelFor(index,g),saved:index.saved})
  }
  past.sort((a,b)=>b.ms-a.ms)
  future.sort((a,b)=>a.ms-b.ms)
  const rows=/결과|스코어/.test(subject)?past:/일정|몇시|언제/.test(subject)?future:[...past,...future]
  return rows.length?rows:undefined
 }
 const metrics={
  태클:'tackles',가로채기:'interceptions',인터셉트:'interceptions',패스성공률:'passPct',패스성공:'completed',패스:'passes',
  볼터치:'touches',터치:'touches',클리어링:'clearances',걷어내기:'clearances',볼회수:'recoveries',리커버리:'recoveries',
  수비행동:'defensiveActions',유효슈팅:'onTarget',슈팅:'shots',기회창출:'chances',박스안터치:'boxTouches',기대득점:'xg',xg:'xg'
 }
 const metricPattern=new RegExp('('+Object.keys(metrics).sort((a,b)=>b.length-a.length).join('|')+')(?:횟수|개수|몇회|몇개|수)?(?:기록|통계|알려줘|보여줘)?$')
 function metricText(index,who,id,word){
  const values=index.records.stats?.[who.id]?.[id]
  if(!values)return ''
  const get=key=>values[index.records.statFields.indexOf(key)]
  const field=metrics[word],n=get(field)
  if(!Number.isFinite(n))return ''
  if(field==='passes'||field==='completed'){
   const done=get('completed'),total=get('passes'),rate=get('passPct')
   if(Number.isFinite(done)&&Number.isFinite(total))return '패스 '+done+'/'+total+'회 성공'+(Number.isFinite(rate)?' ('+rate+'%)':'')
  }
  return word+' '+n+(field==='passPct'?'%':field==='xg'?'':'회')
 }
 function nextOpponent(index,who,terms,dates,now){
  const team=who.team
  if(!team)return
  const games=team.games.filter(g=>g.ms>=now&&(!dates.target||dates.fits(g.stamp))&&
   index.tv?.eligible?.(index.book,who.id,g.stamp)!==false).sort((a,b)=>a.ms-b.ms)
  for(const g of games){
   const event=index.book.events[g.mid],sides=g.title.split(' vs ')
   const side=event[2]?(event[1]===team.tid?0:1):sides.indexOf(team.name)
   if(side<0||sides.length!==2)continue
   const name=norm(sides[1-side]),rival=index.teams.get(event[2-side])
   const hit=[...terms].some(t=>{
    const key=t.replace(/전$/,'')
    return teamWords(name).includes(key)||rival&&single(index,key)?.team===rival
   })
   if(hit)return {...g,person:who.name,category:'다음 맞대결 · '+g.stamp.replace('T',' ')+' 한국시간',
    detail:who.name+' 소속팀 · '+(index.book.leagues[g.competition]||g.competition)+' · '+channelFor(index,g),saved:index.saved}
  }
 }
 function appearanceAnswers(index,dates,now){
  const all=/(?:전체|모든)경기|경기별/.test(dates.text)
  const metric=dates.text.match(metricPattern)
  const text=dates.text.replace(metric?.[0]||'','').replace(dates.relative||'','').replace(/최근|지난/,'').replace(/(?:전체|모든)경기|경기별/,'')
  if(/중계|일정|방송|채널|킥오프|다음|시즌|비교|이적|몇시|언제|어디/.test(text))return
  const suffix=text.match(/(?:평점|출전시간|출전|선발|라인업|명단|여부|몇분|경기|기록|결과|스코어|스탯|분석|리포트|공격포인트|득점|도움|골|통계|성적|알려줘|보여줘|stats|record)+$/)?.[0]||''
  const subject=text.slice(0,text.length-suffix.length)
  const alias=index.playerNames.find(key=>subject.includes(key))
  if(!alias)return
  const [who]=index.names.get(alias)
  const games=index.appearances?.[who.id]
  if(!Array.isArray(games))return
  const query=subject.replace(alias,'')
  const terms=new Set([query,query.replace(/^(?:의|은|는|이|가|vs|상대|와|과|대)/,'')])
  const scoped=!terms.has('')
  const result=/결과|스코어/.test(suffix)
  if(!scoped&&!dates.target&&!all&&!metric&&!result&&!dates.year)return
  if(/선발|라인업|명단/.test(suffix)&&dates.target>=kst(now))return
  const asksStat=metric||result||/평점|출전|몇분|기록|스탯|분석|리포트|공격포인트|득점|도움|골|통계|성적|stats|record/.test(suffix)
  const next=scoped&&!asksStat&&!all&&!/최근|지난|명단|선발|라인업/.test(dates.text)&&nextOpponent(index,who,terms,dates,now)
  // Month/day without a year may point to the next calendar year for fixtures.
  // For stats, only completed games from that month and day can answer.
  const pastDay=dates.noYear&&asksStat,today=kst(now)
  let matches=games.filter(row=>{
   if(!Array.isArray(row)||!/^(\d+|\d{4}-\d\d-\d\d)$/.test(row[0])||typeof row[1]!=='string'||!row[2]||!row[3]||!row[4])return false
   const stamp=row[1]
   if(dates.year&&index.records.appearanceSeasons?.[who.id]?.[row[0]]!==dates.year)return false
   if(pastDay&&stamp.slice(0,10)>today)return false
   if(dates.target&&!dates.fits(stamp,pastDay))return false
   return !scoped||appearanceMatch(index,who,row,terms)
  })
  if(pastDay&&matches.length){
   const day=matches[0][1].slice(0,10)
   matches=matches.filter(row=>row[1].startsWith(day))
  }
  if(metric)matches=matches.filter(row=>metricText(index,who,row[0],metric[1]))
  // Scores can be corrected before the next player archive is published.
  // Prefer the feed only for that exact player and match, keeping older logs.
  let current
  if(!all&&!scoped&&!metric&&!pastDay&&(result||dates.target&&(!suffix||suffix==='경기'))){
   const feed=resultFeed(index)
   const latest=matches[0]?.[1]||''
   for(const g of who.team?.games||[]){
    if(g.ms>now||g.stamp<latest||current&&g.ms<=current.ms||dates.target&&!dates.fits(g.stamp))continue
    const card=resultCard(index,g,feed)
    if(!card||!feed.get(card.recordId)?.kr?.some(p=>p[4]===who.id||p[4]==='atlas/'+who.id))continue
    current={...card,person:who.name}
   }
  }
  if(!matches.length){
   if(current)return [current]
   if(next)return [next]
   if(metric||dates.year)return [{kind:'record',id:'metric-'+who.id,url:'/players/season/?player='+who.id,title:who.name+' · '+(metric?.[1]||'평점'),
    category:dates.label||'경기별 기록',detail:'이 조건의 경기 기록이 없어요.',person:who.name,saved:index.saved}]
   if(!dates.target||!asksStat||/선발|라인업|명단/.test(suffix))return
   // Today's report can be published while the archive is still updating.
   if(!scoped&&!dates.part&&!dates.endDate){
    const recent=reportAnswer(who,suffix,dates.target)
    if(recent)return [{...recent,person:who.name,saved:index.saved}]
   }
   return [{kind:'record',id:'season-'+who.id,url:'/players/season/?player='+who.id,title:who.name+' 시즌 전체 경기',
    category:pastDay?dates.target.slice(5):dates.label,detail:'조건에 맞는 경기 기록이 없어요.',person:who.name,saved:index.saved}]
  }
  const cards=matches.map(([id,stamp,opponent,competition,status,minutes,rating,goals,assists])=>{
   const time=Number.isInteger(minutes)&&minutes>=0?' '+minutes+'분':''
   const detail=[status+time,Number.isFinite(rating)&&rating>0&&rating<=10?'평점 '+rating:'평점 미제공']
   if(metric)detail.unshift(metricText(index,who,id,metric[1]))
   if(result||!suffix&&!metric||suffix==='경기'){
    const scores=index.records.appearanceScores?.[who.id]?.[id]
    const team=index.clubHistory?.[who.id]?.[id]
    if(team&&scores&&validScore(scores.slice(0,2))&&typeof scores[2]==='boolean'){
     const [a,b,home]=scores
     detail.unshift('종료',home?team+' '+a+'–'+b+' '+opponent:opponent+' '+b+'–'+a+' '+team)
    }
    if(goals>0)detail.push(goals+'골')
    if(assists>0)detail.push(assists+'도움')
   }else if(/골|득점|도움|공격포인트/.test(suffix)){
    if(Number.isInteger(goals))detail.push(goals+'골')
    if(Number.isInteger(assists))detail.push(assists+'도움')
   }
   return {kind:'record',id:'analysis-'+who.id+'-'+id,url:'/players/analysis/?player='+who.id+'&game='+id,
    title:who.name+' · '+opponent+'전',category:stamp.slice(0,10)+' · '+competition,detail:detail.join(' · '),
    sensitive:true,person:who.name,saved:index.saved}
  })
  if(current){
   const pos=matches.findIndex(row=>row[0]===current.recordId)
   if(pos!==-1)cards.splice(pos,1)
   cards.unshift(current)
  }
  if(!scoped&&!dates.target)return cards
  const related=relatedReports(index,who,matches[0][0],matches[0][1])
  cards.splice(1,0,...related)
  if(next)cards.unshift(next)
  return cards
 }
 function reportAnswer(who,intent,date){
  const wanted=/평점/.test(intent)
  const rows=who.profile?.recent
  if(!Array.isArray(rows))return
  const games=rows.filter(g=>Array.isArray(g)&&g[1]&&g[2]&&/^(?:\d+|\d{4}-\d\d-\d\d)$/.test(g[0]))
  const rated=games.filter(g=>Number.isFinite(g[3])&&g[3]>0&&g[3]<=10)
  const g=date?games.find(g=>g[1]===date):wanted?rated[0]||games[0]:games[0]
  if(!g)return
  let detail=rated.includes(g)?'평점 '+g[3]:'평점 미제공'
  if(wanted&&!date&&rated.length>1){
   const avg=rated.reduce((sum,x)=>sum+x[3],0)/rated.length
   detail+=' · 최근 '+games.length+'경기 중 '+rated.length+'경기 평균 '+avg.toFixed(2)
  }
  return {kind:'record',id:'analysis-'+who.id,url:'/players/analysis/?player='+who.id+'&game='+g[0],
   title:who.name+' · '+g[2]+'전',category:g[1]+' · 경기 분석',detail,sensitive:true}
 }
 // Search only for complete, unambiguous identities when constructing a deep link.
 function single(index,word,atlas=false){
  const hits=index.names.get(word)||(atlas&&index.international.get(word))
  if(hits?.size===1)return hits.values().next().value
 }
 const mediaWords=/(?:경기\s*)?(?:하이라이트|하일라이트|highlights?)(?:\s*영상)?|쇼츠|숏츠|shorts|롱폼|긴\s*영상|동영상|영상|유튜브/i
 function movieParts(raw){
  const m=raw.match(mediaWords)
  if(!m)return
  const query=raw.replace(mediaWords,' ').trim().replace(/\s+/g,' ')
  const suffix=norm(m[0])
  return [raw,norm(query),suffix,query]
 }
 // A bare pair can be a shared video, a comparison, or a real fixture.
 // Never turn an unrecognised third player into a pair.
 function duo(index,text){
  if(!index||text.length<4)return
  for(const k of index.playerNames){
   if(!text.startsWith(k))continue
   const one=single(index,k),rest=text.slice(k.length)
   const other=single(index,rest)||single(index,rest.replace(/^(?:vs|대|하고|이랑|랑|과|와)/,''))
   if(other?.player&&one!==other)return [one,other]
  }
 }
 function vsPlayers(index,subject){
  const clean=subject.replace(/(?:중계|편성|방송|채널|경기|킥오프|일정|몇시|언제|어디서|어디|맞대결|코리안더비|한국인더비|시간|결과|스코어|다음|알려줘|보여줘|볼수있어)/g,'')
  const pair=duo(index,clean)
  if(pair)return {pair,bare:clean===subject}
 }
 const meetingPattern=/^(?:(?:다음|최근|중계|방송|일정))?(?:한국인|한국선수|코리안|해외파)(?:맞대결|더비)(?:중계|방송|경기|일정|시간|언제|몇시)?$/
 function meetingUrl(index,g,feed){
  const [mid]=index.tv?.findRecord?.(index.book,g.mid,feed)||[]
  return mid&&/^\d+$/.test(mid)?'/match/?day='+mid:g.url
 }
 function playerMeeting(index,subject,dates,now){
  if(meetingPattern.test(subject)){
   if(dates.target)return overseas(index,dates,true)
   const recent=subject.startsWith('최근')
   const options=overseas(index,{fits:t=>{
    const kick=Date.parse(t+':00+09:00')
    return recent?kick<=now:kick>=now-3*3600000
   }},true)
   return (recent?options.reverse():options).slice(0,5)
  }
  const parsed=vsPlayers(index,subject)
  if(!parsed)return
  const {pair,bare}=parsed
  const [a,b]=pair,feed=resultFeed(index)
  const onlyFinal=/결과|스코어/.test(subject)
  const eligible=(p,g)=>index.tv?.eligible?.(index.book,p.id,g.stamp)!==false
  const rows=[]
  if(a.team&&b.team&&a.team!==b.team){
   for(const g of a.team.games){
    if(!b.team.games.includes(g)||!eligible(a,g)||!eligible(b,g)||dates.target&&!dates.fits(g.stamp))continue
    const fixture=index.book.events[g.mid],sides=g.title.split(' vs ')
    // Both teams must belong to this fixture. Never infer a matchup from
    // kickoff time, two appearances for the same team or a shared league.
    const ordered=fixture[2]?[fixture[1],fixture[2]]:sides.map(name=>pair.find(p=>p.team.name===name)?.team.tid)
    if(!ordered.includes(a.team.tid)||!ordered.includes(b.team.tid))continue
    const result=resultCard(index,g,feed)
    if(!result&&(onlyFinal||g.ms<now-3*3600000))continue
    if(result&&g.ms<now-3*3600000&&!dates.target&&!onlyFinal)continue
    const names=ordered.map(t=>pair.find(p=>p.team.tid===t).name)
    const url=meetingUrl(index,g,feed)
    rows.push({...g,url,title:names.join(' vs ')+' 맞대결',category:g.stamp.replace('T',' ')+' 한국시간',
     detail:result?.detail||g.title+' · '+channelFor(index,g),saved:index.saved,sensitive:!!result})
   }
  }
  rows.sort((l,r)=>onlyFinal?r.ms-l.ms:l.ms-r.ms)
  if(!bare||dates.target)return rows
  const [left,right]=[a,b].sort((x,y)=>x.id.localeCompare(y.id))
  const query=left.name+' '+right.name
  if(library){
   const videos=collections(query+' 영상',index)
   if(videos?.length)rows.push(...videos)
  }
  rows.push({kind:'record',id:'compare-'+left.id+'-'+right.id,url:'/players/compare/?left='+left.id+'&right='+right.id,
   title:left.name+' vs '+right.name,category:'선수 비교',detail:'시즌 기록과 최근 경기 비교'})
  return rows
 }
 let library,loadedAt=0
 function videoCatalog(){
  if(window.ccVideoCatalog103)return Promise.resolve(window.ccVideoCatalog103)
  return new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='/insights/videos103.js?v=173'
   script.setAttribute('data-catalog137','')
   const timer=setTimeout(()=>{script.remove();reject(Error('video catalog'))},4500)
   script.onload=()=>{clearTimeout(timer);script.remove();resolve(window.ccVideoCatalog103)}
   script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('video catalog'))}
   document.head.append(script)
  })
 }
 async function loadVideos(){
  const get=(url,valid)=>window.cc103?.load?window.cc103.load(url):read(url,valid)
  try{
   const [catalog,feed,meta]=await Promise.all([videoCatalog(),
    get('/news/youtube.json',v=>Array.isArray(v.videos)||Array.isArray(v.shorts)),
    get('/records/links103.json',v=>v.players&&v.clubs)])
   const rows=catalog(feed,meta)
   library=rows.length&&!feed.saved&&!meta.saved?rows:null
  }catch{library=null}finally{loadedAt=Date.now()}
 }
 function filmResults(items){
  return (items||[]).filter(v=>/^[\w-]{11}$/.test(v.id)&&v.published&&v.title).slice(0,3).map(v=>{
   const kind=v.type==='long'?'롱폼':'쇼츠'
   return {kind:'video',id:'film-'+v.id,url:'/videos/'+(v.id.startsWith('_')?'v':'')+v.id+'/',title:v.title,sensitive:true,
    category:'축구창고 · '+kind,detail:[v.published.slice(0,10).replaceAll('-','.'),v.duration].filter(Boolean).join(' · ')}
  })
 }
 function collections(raw,index){
  const text=norm(raw)
  const recap=text.match(/^(?:한국)?(?:해외파)?(주간|월간)?(?:결산|정리|리뷰)$/)
  if(recap&&(recap[1]||text.includes('해외파'))){
   const period=recap[1]==='주간'?'week':recap[1]==='월간'?'month':''
   const summary={kind:'record',id:'roundups',url:'/records/roundups/',title:'해외파 주간·월간 결산',category:'해외파',detail:'기간별 출전 시간과 공격포인트'}
   const groups=(index.roundups?.[period]||[]).slice(0,3).flatMap(day=>{
    if(!(period==='week'?/^\d{4}-\d\d-\d\d$/:/^\d{4}-\d\d$/).test(day))return []
    const [y,m,d]=day.split('-').map(Number)
    const label=y+'년 '+m+'월'+(d?' '+d+'일 주간':'')
    return [{...summary,id:'roundup-'+day,url:summary.url+period+'/'+day+'/',title:'해외파 '+recap[1]+' 결산',category:label}]
   })
   return [...groups,summary]
  }
  const movie=movieParts(raw)
  if(movie){
   const fixed=identify(movie[1],index,true)
   const who=single(index,movie[1],true)||(fixed.corrected?fixed.who:null)
   const highlight=/하이라이트|하일라이트|highlight/.test(movie[2])
   const query=!who&&!['축구창고','축구'].includes(movie[1])?movie[3]:''
   const entity=who&&(/^\d+$/.test(who.id)?'atlas/'+who.id:who.id)
   const type=/쇼츠|숏츠|shorts/.test(movie[2])?'shorts':/롱폼|긴영상/.test(movie[2])?'long':''
   const label=type==='shorts'?'쇼츠':type?'롱폼':'영상'
   const pool=library?.filter(v=>(!type||type===v.type)&&(!entity||v.tags.some(t=>t.id===entity)))
   const matches=!pool||!query?pool:window.ccVideoCatalog103.search?.(pool,query)||
    pool.filter(v=>norm([v.title,v.topic,...v.tags.flatMap(t=>t.terms)].join(' ')).includes(norm(query)))
   if(highlight&&who?.player){
    const games=index.appearances?.[who.id]||[]
    const video=matches?.length?[{kind:'video',id:'related-'+entity,url:'/videos/?entity='+encodeURIComponent(entity),
     title:who.name+' 관련 영상',category:'축구창고 유튜브 · '+matches.length+'편',detail:matches[0].title,sensitive:true,person:who.name}]:[]
    const reports=games.flatMap(g=>relatedReports(index,who,g[0],g[1])).slice(0,3)
    const last=games[0]
    if(last)reports.push({kind:'record',id:'last-'+who.id,url:'/players/analysis/?player='+who.id+'&game='+last[0],
     category:last[1].slice(0,10),title:who.name+' · '+last[2]+'전 경기 분석',detail:last[3],person:who.name})
    return [...video,...reports,...filmResults(matches)]
   }
   if(matches&&!matches.length||query&&!matches)return
   const url='/videos/'+(type?type+'/':'')+(entity?'?entity='+encodeURIComponent(entity):query?'?q='+encodeURIComponent(query):'')
   const title=(who?.name||query||'축구창고')+' '+label
   return [{kind:'video',id:'video-'+type+'-'+(entity||'all'),url,title,person:who?.player?who.name:null,
    category:'축구창고 유튜브'+(matches?' · '+matches.length+'편':''),detail:matches?.[0]?.title,sensitive:true,correction:fixed.corrected?who?.name:null},
    ...filmResults(matches)]
  }
  if(text==='구단비교'||text==='팀비교')return [{kind:'record',id:'clubs139',url:'/teams/compare/',title:'구단 비교',category:'홈·원정 성적과 상대 전적'}]
  if(text.endsWith('비교')||text.includes('vs')&&!duo(index,text)){
   const query=text.replace(/(?:선수|기록|스탯|시즌|구단|팀|홈원정)?비교$/,'')
   const clubs=identify(query,index)
   if(clubs.other&&text.endsWith('비교')&&!text.endsWith('전적비교')){
    const a=clubs.who,b=clubs.other
    return [{kind:'record',id:'clubs-'+a.id+'-'+b.id,url:'/teams/compare/?left='+a.id+'&right='+b.id,
     title:a.name+' vs '+b.name,category:'구단 비교',detail:'홈·원정 성적과 맞대결'}]
   }
   // Match all names; never turn an unrecognised third player into a pair.
   function group(rest,players){
    if(!rest)return players.length>=2?players:null
    if(players.length>=4)return
    for(let i=Math.min(rest.length,40);i>=2;i--){
     const who=single(index,rest.slice(0,i),true)
     if(!who?.player||players.includes(who))continue
     const tail=rest.slice(i),separator=tail.match(/^(?:vs|이랑|랑|하고|과|와|대)/)?.[0]
     const result=group(tail,[...players,who])||(separator&&tail.length>separator.length&&group(tail.slice(separator.length),[...players,who]))
     if(result)return result
    }
   }
   const people=group(query,[])
   if(people){
    const keys=['left','right','third','fourth']
    const params=people.map((p,i)=>keys[i]+'='+encodeURIComponent(p.id)).join('&')
    return [{kind:'record',id:'compare-'+people.map(p=>p.id).join('-'),url:'/players/compare/?'+params,
     title:people.map(p=>p.name).join(people.length>2?' · ':' vs '),category:'선수 비교',detail:'시즌 기록과 최근 경기 비교'}]
   }
  }
 }
 function monthAnswer(text,index,now){
  const m=text.match(/(?:(\d{4})년)?(1[012]|0?[1-9])월(?!\d|별)/)
  if(!m)return
  const rest=text.replace(m[0],'').replace(/(?:의)?(?:공식전|출전시간|출전|경기|기록|골|도움|득점|공격포인트|평균|평점|성적|몇분|시간|스탯|알려줘)*$/,'')
  const who=single(index,rest)
  if(!who?.player)return
  const month=m[2].padStart(2,'0'),today=kst(now)
  const year=m[1]||String(+today.slice(0,4)-Number(month>today.slice(5,7)))
  const key=year+'-'+month,base='/players/season/?player='+encodeURIComponent(who.id)
  const title=who.name+' '+year+'년 '+Number(month)+'월 기록'
  const rows=(index.months?.[who.id]||[]).filter(r=>Array.isArray(r)&&r[0]===key)
  if(!rows.length)return [{kind:'record',id:'month-'+who.id,url:base,title,category:'시즌 기록',detail:'해당 월의 경기 기록이 없어요.',person:who.name}]
  return rows.map(([,period,club,apps,minutes,goals,assists,rating])=>{
   const url=base+'&period='+encodeURIComponent(period)+'&month='+key
   const detail=[apps+'경기 출전',minutes!=null?minutes+'분':'출전 시간 미확인',goals!=null?goals+'골':'',assists!=null?assists+'도움':'',
    rating!=null?'평균 평점 '+rating:''].filter(Boolean).join(' · ')
   return {kind:'record',id:'month-'+who.id+'-'+period,url,title,category:club,detail,person:who.name,sensitive:true,saved:index.saved}
  })
 }
 function freeTv(index,dates,now){
  const day=dates.target||kst(now)
  const url='/watch/?date='+day+'&status=free'
  const games=index.tv?.select(index.book,index.guide,{view:'date',day,type:'free'},now)||[]
  const top=games.filter(g=>g.info.type==='official'&&!g.info.withdrawn&&!g.info.unlisted)
  const title=(day===kst(now)?'오늘 ':'')+'무료 중계'
  const summary={id:'tv-free-'+day,kind:'match',url,title,category:day+' · 한국시간',
   detail:!index.guide.size?'편성 확인 중':top.length?'무료 중계 '+top.length+'경기':'현재 무료로 확정된 중계가 없어요.'}
  return [summary,...top.slice(0,5).map(g=>({kind:'match',id:'tv-'+g.id,title:g.title,url:url+'#tv-event-'+g.id,
   category:g.t.slice(11)+' · 무료 중계',detail:g.info.name}))]
 }
 // A lineup is useful for seconds rather than the five-minute search snapshot.
 // Only request it on a lineup query. Never promote a cached squad to confirmed.
 let live={},checked=0
 const videoQuery=term=>!!movieParts(term.slice(0,100))||!!duo(snapshot?.answers,norm(term.slice(0,100)))
 const needsVideos=term=>videoQuery(term)&&Date.now()-loadedAt>=(library?300000:30000)
 function needsLineup(term){
  if(Date.now()-checked<30000)return false
  const raw=term.slice(0,100)
  if(/선발|명단|라인업|지난밤|어젯밤|오늘밤|어제밤|결과|스코어|해외파|한국선수|코리안더비|한국인맞대결|한국인더비/.test(norm(raw)))return true
  const dates=windowFor(raw,Date.now())
  if(!dates)return false
  const subject=dates.text.replace(dates.relative||'','')
  return meetingPattern.test(subject)||!!vsPlayers(snapshot?.answers,subject)
 }
 const needs=term=>needsVideos(term)||needsLineup(term)||!!needsRank(term)
 async function prepare(term){
  const video=needsVideos(term)?loadVideos():null
  const rank=needsRank(term)
  await Promise.all([video,rank&&loadRank(rank),needsLineup(term)&&loadLineup()])
 }
 async function loadLineup(){
  live={}
  try{
   const r=await fetch('/pulse/lineups.json',{cache:'no-cache',signal:AbortSignal.timeout(4000)})
   if(r.ok&&r.headers.get('X-CC-Saved')!=='1')live=await r.json()
  }catch{}finally{checked=Date.now()}
 }
 function lineup(index,who,games,dates,now){
  const day=dates.target||kst(now)
  const current=games.filter(g=>dates.target?dates.fits(g.stamp):g.stamp.startsWith(day))
  if(!current.length&&!dates.target){
   const next=games.find(g=>g.ms>now)
   if(next)current.push(next)
  }
  if(!current.length)return [{kind:'match',id:'squad-'+who.id,url:'/players/schedule/?player='+who.id,
   title:who.name+' 선발 명단',category:day,detail:index.calendar?'등록된 소속팀 경기가 없어요.':'경기 일정 확인 중'}]
  const data=Date.now()-checked<30000?live:{}
  return current.map(game=>{
   const playerUrl=game.links?.find(u=>u.startsWith('/match/?player='+who.id+'&'))
   let role
   if(!index.saved){
    for(const [id,r] of Object.entries(data||{})){
     if(r?.t!==game.stamp||!Array.isArray(r.kr))continue
     if(id!==game.mid&&!index.tv?.fixtureIds?.(index.book,id,r).includes(game.mid))continue
     const row=r.kr.find(p=>p[4]===who.id||p[4]==='atlas/'+who.id)
     if(row){role=row[5];break}
    }
   }
   const label=role==='선발'?(game.ms>now?'선발 확정':'선발'):role==='명단 대기'&&game.ms>now?'선발 명단 발표 전':
    ['벤치','명단 제외','교체','교체 출전','벤치 미출전'].includes(role)?role:'선발 여부 미확인'
   return {...game,url:playerUrl||game.url,title:who.name+' · '+label,category:game.stamp.replace('T',' ')+' 한국시간',detail:game.title}
  })
 }
 // Only move whole request words. A player, club and date are never guessed
 // from the leftover fragments of a title, a season or an unknown nickname.
 function ordered(raw,index){
  const stat=/^(?:출전시간|몇분|평점|기록|스탯|성적|분석|골|도움|득점|공격포인트|중계|방송|일정|맞대결|결과|스코어|슈팅|유효슈팅|태클|패스|패스성공률|터치|기회창출)$/
  const words=raw.trim().split(/\s+/)
  if(words.length<2||!words.some(w=>stat.test(w))||mediaWords.test(raw))return {raw}
  const rest=words.filter(w=>!stat.test(w))
  if(!rest.length||rest.length>4)return {raw}
  const request=words.filter(w=>stat.test(w)).join(' ')
  let correction
  if(rest.length===2){
   const recognized=rest.map(w=>single(index,norm(w)))
   for(const [i,word] of rest.entries()){
    if(recognized[i]||!recognized[1-i]||!(/^[가-힣a-zA-Z]{3,}$/.test(word)))continue
    if(/^(?:지난|다음|최근|오늘|내일|이번|어제|시즌|프리|정규|전체|새벽|특집|리포트|하이라이트)/.test(word))continue
    const match=identify(norm(word),index,true)
    if(!match.corrected||!match.who.player&&!recognized[1-i].player)continue
    correction=rest[i]=match.who.name
   }
  }
  return {raw:[...rest,request].join(' '),correction}
 }
 function relatedGames(raw,index){
  const text=norm(raw)
  if(/기사|뉴스|매거진|해설|이적|비교|20\d\d|\d+월|\d+일|이번주|다음주|어제|오늘|내일|모레|지난|주말|새벽|밤|시즌|개막|일정|시간|몇시|언제|결과|라인업|출전|선발|경기별|중계|방송|스코어|전적|명단|맞대결/.test(text))return []
  const movie=movieParts(raw)
  if(!movie&&(/평점|기록|골|득점|도움|스탯|통계|분석|슈팅|태클|패스|점유율|경기|순위/.test(text)||metricPattern.test(text)))return []
  if(movie){
   const q=ordered(movie[3],index)
   const dates=windowFor(q.raw,Date.now())
   if(!dates||dates.target)return []
   const cards=appearanceAnswers(index,dates,Date.now())||[]
   const reports=cards.filter(r=>r.id.startsWith('analysis-'))
   if(reports.length)return reports.slice(0,2).map(r=>({...r,recommendation:true,category:'관련 경기 · '+r.category}))
  }
  const words=raw.trim().split(/\s+/).map(w=>single(index,norm(w))).filter(Boolean)
  const names=new Set(words)
  if(!names.size&&mediaWords.test(raw)){
   const key=index.playerNames.find(w=>w.length>=3&&text.includes(w))
   if(key)names.add(single(index,key))
  }
  if(names.size!==1)return []
  const [who]=names,now=Date.now()
  return (who.team?.games||[]).filter(g=>g.ms>now&&(!who.player||index.tv?.eligible?.(index.book,who.id,g.stamp)!==false))
   .sort((a,b)=>a.ms-b.ms).slice(0,2).map(g=>({...g,recommendation:true,saved:index.saved,
    category:'관련 경기 · '+g.stamp.replace('T',' ')+' 한국시간',detail:who.name+' · '+channelFor(index,g)}))
 }
 // A date-only fixture belongs in a date search, never in kickoff, broadcast
 // or daypart results as a synthetic midnight match.
 function heldClubGames(index,who,day){
  const {book,tv}=index,team=who.team?.tid
  if(!team||who.player&&(book.players?.[who.id]!==team||tv?.eligible?.(book,who.id,day)===false))return []
  const flags={pending:'잠정 일정 · 시간 미정',tbd:'시간 미정',postponed:'경기 연기',cancelled:'경기 취소'}
  return book.clubFixtures.flatMap(mid=>{
   const row=book.events?.[mid]
   if(!/^\d+$/.test(mid)||book.aliases?.[mid]||!Array.isArray(row))return []
   const [t,a,b,code,state,title]=row
   if(typeof t!=='string'||t.slice(0,10)!==day||a===b||team!==a&&team!==b||!title)return []
   const status=flags[state]||(!state&&t.length===10?'시간 미정':'')
   if(!status)return []
   return [{kind:'match',id:'match-'+mid,mid,title,url:'/match/?fixture='+mid,
    category:day+' · '+status,detail:book.leagues?.[code]||code}]
  })
 }
 function answer(raw,index){
  const textOnly=norm(raw.slice(0,100))
  const shortcuts=standings(index,textOnly)||collections(raw.slice(0,100),index)||monthAnswer(textOnly,index,Date.now())||seasonSearch(raw.slice(0,100),index,Date.now())
  if(shortcuts)return shortcuts
  const now=Date.now(),dates=windowFor(raw.slice(0,100),now)
  if(!dates)return []
  const {text,target}=dates
  if(!dates.endDate&&!dates.part&&/^(?:오늘|어제|내일|모레|그제)?무료(?:축구)?(?:중계|방송)(?:경기|일정)?$/.test(text))return freeTv(index,dates,now)
  if(!text&&!target||/(뉴스|기사|해설|매거진|이적|영상|쇼츠|하이라이트)$/.test(text))return []
  if(/^(기록실|축구기록실|해외파기록실)$/.test(text))return [{kind:'record',title:'축구 기록실',category:'선수·구단·상대 전적',id:'book',url:'/records/'}]
  const subject=text.replace(dates.relative||'','')
  const players=playerMeeting(index,subject,dates,now)
  if(players)return players
  if(target&&/^(?:(?:한국)?해외파|한국인?선수|코리안리거)(?:선수|경기|중계|축구|일정|결과|시간|누구|몇시|알려줘|보여줘)*$/.test(subject))return overseas(index,dates)
  if(target&&/^(?:에|의)?(?:하는|열리는|예정된)?(?:해외)?(?:축구)?(?:경기)?(?:결과|일정|시간|몇시|중계|방송|중계일정|뭐있어|뭐해)?(?:알려줘|보여줘|보기)?$/.test(subject)){
   const feed=resultFeed(index)
   const games=[...index.events.values()].filter(g=>dates.fits(g.stamp)).sort((a,b)=>a.ms-b.ms)
   const results=subject.includes('결과')
   const rows=games.flatMap(g=>{
    const result=resultCard(index,g,feed)
    if(result)return [result]
    const url=index.book.clubFixtures?.includes(g.mid)&&/^\d+$/.test(g.mid)?'/match/?fixture='+g.mid:g.url
    return results?[]:[{...g,url,detail:g.ms<now?'결과 확인 중':channelFor(index,g),saved:index.saved}]
   })
   // A time-bounded query must not mix in unrelated matches from the text index.
   if(!rows.length)rows.push({id:'schedule-'+target,kind:'match',url:'/watch/?'+(dates.view?'view='+dates.view:'date='+target),
    category:dates.label+' · 한국시간',title:'날짜별 경기 일정·중계',saved:index.saved,
    detail:!index.calendar?'일정 확인 중':results?'확인된 경기 결과가 없어요.':'이 시간대에 등록된 경기가 없어요.'})
   return rows.map(g=>({...g,dated:true,category:g.stamp?g.category.replace(' · ',' 한국시간 · '):g.category}))
  }
  const pairs=pairSearch(index,subject,dates,now)
  if(pairs)return pairs
  if(/일정|다음|몇시|언제|중계|방송|채널/.test(subject)){
   const query=subject.replace(/일정|다음|경기|몇시|언제|중계|방송|채널/g,'')
   const alias=index.playerNames.find(key=>query.includes(key))
   if(alias&&query!==alias){
    const next=nextOpponent(index,single(index,alias),new Set([query.replace(alias,'').replace(/^vs/,'')]),dates,now)
    if(next)return [next]
   }
  }
  const appearances=appearanceAnswers(index,dates,now)
  if(appearances)return appearances
  const prefix=text.match(/^(오늘|내일|어제|모레|그제|다음|최근|이번주|이번시즌)/)?.[0]||''
  const body=target?text.slice(prefix.length).replace(/(?:시간미정|잠정일정|미정|잠정)(?:경기|일정)?$/,'일정'):text.slice(prefix.length)
  const suffix=body.match(/(?:의|은|는|이|가)?(?:오늘|내일|모레|그제|어제|다음|최근|지난|이번|마지막|시즌별|시즌|월별|상대별|이적전후|전체|경기력변화|소속팀|경기별|경기|5경기|10경기|몇시에|몇시|몇분|몇개|몇|시간|언제|어디서|어디|봐요|봐|볼수있어|볼수있나요|보여줘|알려줘|하나요|해요|인가요|하니|하지|해|야|이야|일정|중계|방송|채널|킥오프|선수|출전|선발|라인업|명단|여부|확정|기록|결과|성적|스탯|통계|평점|평균|득점수|득점|도움|골수|골|공격포인트|스코어|상대전적|전적|맞대결|전적비교|분석|리포트|h2h|stats|score|schedule|record)+$/)?.[0]||''
  // Prefer the full name before interpreting a final syllable as a particle.
  let entity=body.slice(0,body.length-suffix.length)
  let match=identify(body,index)
  if(match.who)entity=body
  else if(suffix){
   const longer=entity+suffix[0]
   match=identify(longer,index)
   if(match.who)entity=longer
  }
  const intent=prefix+body.slice(entity.length)
  const {who,other,corrected}=match.who?match:identify(entity,index,true)
  if(!who)return []
  const period=intent.match(/(5|10)경기/)?.[1]
  const analysis=/평점|분석|리포트/.test(intent)
  const showLog=analysis||period||/기록|출전|몇분|선발|득점|도움|골|공격포인트|통계|성적|스탯|stats|record/.test(intent)
  const result=/결과|스코어|지난|최근|score/.test(intent)
  const broadcast=/중계|방송|채널|어디|볼수/.test(intent)
  const schedule=target||broadcast||/일정|언제|몇시|킥오프|다음|schedule/.test(intent)||(!showLog&&!result&&intent.includes('경기'))
  if(!other&&/상대전적|맞대결|h2h/.test(intent)&&who.player)return []
  const rows=[]
  const record=(path,title,category,detail='',sensitive=false)=>({kind:'record',id:'record-'+path,url:'/records/'+path+'/',title,category,detail,sensitive})
  const name=who.name,team=who.team
  const pair=other?[who.id,other.id].sort().join('--'):''
  const games=(team?.games||[]).filter(g=>(!who.player||index.tv?.eligible?.(index.book,who.id,g.stamp)!==false)&&
   (!other||other.team?.games.includes(g))).sort((a,b)=>a.ms-b.ms)
  const next=games.find(g=>g.ms>=now)
  const matching=target?games.filter(g=>dates.fits(g.stamp)):[]
  const fixture=target?matching.find(g=>g.ms>=now)||matching[0]:next
  const channel=channelFor(index,fixture)
  const description=fixture?fixture.title+' · '+channel:''
  const missing=!index.calendar?'일정 확인 중':target?dates.label+' · 등록 경기 없음':'등록된 다음 경기 없음'
  const label=fixture?(target?'경기 시간':'다음 경기')+' · '+fixture.stamp.replace('T',' ')+' 한국시간':missing
  const playerLink=who.player&&fixture?.links?.find(url=>url.startsWith('/match/?player='+who.id+'&'))
  const game=fixture?{...fixture,url:playerLink||fixture.url,category:label,detail:channel}:null
  if(!who.player&&(target||result)&&!broadcast&&!/상대전적|맞대결|h2h/.test(intent)){
   const feed=resultFeed(index)
   const finished=(target?matching:games).filter(g=>g.ms<=now).reverse().map(g=>resultCard(index,g,feed)).filter(Boolean)
   if(finished.length&&(result||!target||matching.every(g=>g.ms<=now)))rows.push(...finished.slice(0,target?5:1))
  }
  if(other){
   const meeting=duelRow(index,pair,who,other)
   if(schedule&&game&&!/상대전적|맞대결|h2h/.test(intent))rows.push(game)
   if(meeting)rows.push(meeting)
   if(/상대전적|맞대결|h2h|전적비교/.test(intent))rows.push({kind:'record',id:'clubs-'+pair,
    url:'/teams/compare/?left='+who.id+'&right='+other.id,title:who.name+' vs '+other.name,category:'구단 비교',detail:'이번 시즌 홈·원정 성적 비교'})
   if(game)rows.push(game)
   if(!rows.length&&games.length&&!target)rows.push(games.at(-1))
  }else{
   const club=who.player?index.clubs.get(team?.slug):who
   const clubLink=club&&record('schedule/'+club.id,club.name+' 경기 일정과 결과','구단 일정')
   const last=club?.last
   const latest=last&&record('schedule/'+club.id,club.name+' 최근 경기 결과',last[0].slice(0,10),(index.tv?.title?.(last[1])||last[1])+' · '+last[2].join('–'),true)
   if(!intent&&!target)rows.push(who.item)
   if(schedule&&!showLog&&!result){
    const dated=target&&!dates.endDate&&Array.isArray(index.book.clubFixtures)
    const held=dated&&!game&&!dates.part?heldClubGames(index,who,target):[]
    if(dated&&game&&index.book.clubFixtures.includes(game.mid)&&/^\d+$/.test(game.mid)){
     game.url='/match/?fixture='+game.mid
     rows.push(game)
    }
    if(held.length)rows.push(...held)
    else if(who.player){
     const link=/^\d+$/.test(who.id)?who.item.url:'/players/schedule/?player='+who.id
     const calendar=index.book.players?.[who.id]===null
      ?{kind:'player',id:'next-'+who.id,url:who.item.url,title:name+' 선수 기록',category:'소속팀 미확정',detail:'이전 소속팀 · '+who.club}
      :{kind:'match',id:'next-'+who.id,url:link,title:name+' 소속팀 일정·중계',category:label,detail:description||who.club}
     if(game&&broadcast){
      const day=fixture.stamp.slice(0,10)
      const tv={...calendar,id:'watch-'+who.id,url:'/watch/?date='+day+'&player='+who.id,title:name+' 중계 정보'}
      if(channel==='중계 미확인')rows.push(calendar)
      rows.push(tv)
     }else if(game&&intent.includes('다음')){
      rows.push({...game,title:name+' · '+game.title})
     }
     if(!game||!broadcast)rows.push(calendar)
    }else{
     rows.push({...clubLink,category:label,detail:description||club.name})
    }
    if(game)rows.push({...game,category:fixture.category,detail:'경기 상세 보기'})
   }
   if(who.player){
    if(/선발|명단|라인업/.test(intent)&&!period&&!/최근|지난|시즌|기록|통계|성적/.test(intent)){
     rows.unshift(...lineup(index,who,games,dates,now))
    }
    const center={kind:'record',id:'season-'+who.id,url:'/players/season/?player='+encodeURIComponent(who.id),title:name+' 시즌 전체 경기',category:'월별·상대별 기록과 이적 전후 비교'}
    const deep=/월별|상대별|이적전후|전체|경기력변화/.test(intent)
    if(deep)rows.unshift(center)
    const g=who.last||{}
    const detail=[g.date,g.opponent&&(window.ccKo44?.(g.opponent)||g.opponent),g.status,g.minutes!=null?g.minutes+'분':'',g.goals!=null?g.goals+'골':'',g.assists!=null?g.assists+'도움':'',g.rating!=null?'평점 '+g.rating:''].filter(Boolean).join(' · ')
    const log=record('appearances/'+who.id,name+' 경기별 출전 기록',who.club,detail,true)
    let season=record('players/'+who.id,name+' 시즌 기록','출전·골·도움')
    if(/시즌/.test(intent)&&!deep)season=seasonAnswer(who,intent,season)
    if(analysis&&!/시즌/.test(intent)&&period!=='10'){
     const report=reportAnswer(who,intent,target)
     if(report)rows.push(report)
    }
    if(period&&who.form?.[period]){
     const [n,apps,minutes,goals,assists,avg,rated]=who.form[period]
     log.title=name+' 최근 '+n+'경기'
     log.detail=[apps+'경기 출전',minutes!=null?minutes+'분':'',goals!=null?goals+'골':'',assists!=null?assists+'도움':'',analysis&&rated?'평균 평점 '+avg+' ('+rated+'경기)':''].filter(Boolean).join(' · ')
    }else if(target&&g.date!==target){
     log.detail=dates.label+' 출전 기록 미확인'
    }
    if(result&&!showLog&&latest&&(!target||dates.fits(last[0])))rows.push(latest)
    if(!intent&&!target&&game)rows.push(log,game,season)
    else rows.push(...(/시즌/.test(intent)?[season,log]:[log,season]))
    if(!deep)rows.push(center)
   }
   if((result||!intent||showLog)&&latest&&(!target||dates.fits(last[0])))rows.push(latest)
   if(!schedule&&game)rows.push(game)
   if(clubLink)rows.push(target&&result&&(!last||!dates.fits(last[0]))?
    {...clubLink,detail:dates.label+' 종료 기록 미확인'}:clubLink)
   rows.push(who.item)
  }
  const archived=index.matches.filter(([, [t,,,clubs,people]])=>
    (!target||dates.fits(t))&&(who.player?people.includes(who.id):clubs.includes(who.id)&&(!other||clubs.includes(other.id))))
  for(const [id,[t,title,league]] of archived.slice(0,5)){
   const score=index.records.finals?.[id]
   const item=record('matches/'+id,index.tv?.title?.(title)||title,t.slice(0,10)+' · '+league,validScore(score)?'종료 · '+score.join('–'):'',true)
   if(target&&result&&!rows[0]?.detail)rows.unshift(item)
   else rows.push(item)
  }
  return rows.map(item=>({...item,person:who.player?name:null,correction:corrected?name:null,saved:index.saved}))
 }
 function search(term,base){
  const rows=original(term,base)
  if(!snapshot?.answers)return rows
  const {raw,correction}=ordered(term.slice(0,100),snapshot.answers)
  const primary=answer(raw,snapshot.answers)
  if(correction&&primary.length)primary[0]={...primary[0],correction}
  if(primary[0]?.id?.startsWith('standing-')||primary[0]?.dated)return primary
  if(!primary.length&&!rows.length)return relatedGames(raw,snapshot.answers)
  if(!primary.length&&!snapshot.matchUrls.size)return rows
  const seen=new Set()
  return [...primary,...rows].filter(item=>{
   const key=snapshot.matchUrls.get(item.url)||item.url
   if(seen.has(key))return false
   seen.add(key)
   return true
  })
 }
 window.ccFinder70={load,search,needs,prepare,counts:()=>({clubs:snapshot.teams.size,players:snapshot.people.size})}
})()
