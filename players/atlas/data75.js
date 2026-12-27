;(()=>{
 'use strict'
 const roles={keepers:'GK',defenders:'DF',midfielders:'MF',attackers:'FW'}
 const leagues={'eng.1':'47','esp.1':'87','ger.1':'54','ita.1':'55','fra.1':'53','kor.1':'9080','kor.2':'9116',other:''}
 const files={index:'/discovery-index.json',seasons:'/teams/data41/season47/calendar.json',careers:'/teams/data41/season47/careers.json',
  ...Object.fromEntries(Object.keys(leagues).map(k=>[k,'/teams/data41/'+k+'.json']))}
 const values={},cache=new Map()
 async function json(path){
  if(!cache.has(path))cache.set(path,fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(9500)}).then(r=>{
   if(!r.ok)throw Error(path)
   return r.json()
  }).catch(e=>{cache.delete(path);throw e}))
  return cache.get(path)
 }
 async function load(){
  const missing=[]
  await Promise.all(Object.entries(files).map(async([k,path])=>{
   if(values[k])return
   try{
    const doc=await json(path)
    if(!doc||!Object.keys(doc).length||k==='index'&&!Array.isArray(doc))throw Error(k)
    values[k]=doc
   }catch{missing.push(k)}
  }))
  return missing
 }
 const norm=s=>String(s||'').normalize('NFC').toLowerCase().replace(/\p{Script=Latin}/gu,c=>c.normalize('NFD')[0])
  .replace(/ø/g,'o').replace(/ı/g,'i').replace(/ł/g,'l').replace(/ß/g,'ss').replace(/[^\p{L}\d]/gu,'')
 const first=s=>norm(s).replace(/[^가-힣]/g,'').replace(/[가-힣]/g,c=>'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0)-44032)/588)])
 const terms=ss=>[...new Set(ss.flatMap(x=>[norm(x),first(x)]).filter(Boolean))]
 const names={'2. Bundesliga':'독일 2부','3. Liga':'독일 3부',Bundesliga:'분데스리가','Premier League':'프리미어리그',
  'Premier League 2':'잉글랜드 2군 리그','Major League Soccer':'MLS','Liga Portugal':'프리메이라리가',
  'Saudi Pro League':'사우디 프로리그','Süper Lig':'튀르키예 쉬페르리그','Serie A':'세리에 A',LaLiga:'라리가','Ligue 1':'리그 1',
  'FC Seoul':'FC서울','Manchester City':'맨체스터 시티',Chelsea:'첼시','Tottenham Hotspur':'토트넘 홋스퍼'}
 Object.assign(names,{
  'Ulsan HD FC':'울산 HD','Gangwon FC':'강원 FC','Daejeon Hana Citizen':'대전 하나 시티즌','Jeonbuk Hyundai Motors FC':'전북 현대',
  'Gimcheon Sangmu':'김천 상무','Pohang Steelers':'포항 스틸러스',"Busan I'Park":'부산 아이파크','Jeju SK':'제주 SK',
  'Gwangju FC':'광주 FC','Incheon United':'인천 유나이티드','Bucheon FC 1995':'부천 FC 1995','Suwon FC':'수원 FC',
  'Gyeongnam FC':'경남 FC','Daegu FC':'대구 FC','Seoul E-Land FC':'서울 이랜드','Suwon Samsung Bluewings':'수원 삼성',
  'Chungnam Asan FC':'충남아산 FC','Gimpo FC':'김포 FC','Free agent':'자유계약','Celtic':'셀틱','NY Red Bulls':'뉴욕 레드불스',
  'Hapoel Beer Sheva':'하포엘 베르셰바','Jagiellonia Białystok':'야기엘로니아 비아위스토크','Śląsk Wrocław':'실롱스크 브로츠와프',
  'Sydney FC':'시드니 FC','Bayern München':'바이에른 뮌헨','Bayer Leverkusen':'레버쿠젠','Borussia Dortmund':'도르트문트',
  'Paris Saint-Germain':'파리 생제르맹','Manchester United':'맨체스터 유나이티드','LAFC':'LAFC','RB Salzburg':'잘츠부르크',
  'Real Madrid':'레알 마드리드',Liverpool:'리버풀',Arsenal:'아스널',Barcelona:'바르셀로나',Dortmund:'도르트문트'
 })
 const ko=x=>Object.hasOwn(names,x)?names[x]:window.ccKo44?.(x)||x
 const label=x=>window.ccPlayerName?.(x)||x
 function build(k,pool,initial){
  const people=new Map(),clubs=new Map(),aliases=new Map(),index=values.index||[]
  const registered=new Set([...initial.map(x=>x.name),...index.filter(x=>x.kind==='player').map(x=>x.title.split(' 경기')[0])])
  const ids=new Map(Object.entries(values.careers||{}).map(([k,v])=>[k,String(v.id)]))
  for(const x of index)if(x.kind==='player'||x.kind==='club')aliases.set(x.id,x.alias||'')
  const priority=new Map()
  let i=0
  for(const p of [...k||[],...pool||[]])priority.set(String(p.id),i++)
  for(const code of Object.keys(leagues)){
   const season=values.seasons?.[leagues[code]]?.season
   for(const [slug,s] of Object.entries(values[code]||{})){
    const c=window.ccClubs30?.[slug]
    if(!c||!Array.isArray(s.roster))continue
    const extra=aliases.get('club-'+slug)||''
    const team={slug,tid:String(s.id),club:c.name,code,league:ko(c.league),season,day:s.day,
     words:terms([c.name,c.short,slug,...extra.split(/\s+/).filter(x=>!registered.has(x)&&!/^(경기|보는법|중계|일정|결과)$/.test(x)),...extra.match(/[a-zÀ-ž]+(?:[ .'-]+[a-zÀ-ž]+)*/gi)||[]])}
    clubs.set(team.tid,team)
    for(const [role,no,raw,,pid,stats] of s.roster){
     const id=String(pid)
     if(!roles[role]||!/^\d+$/.test(id)||!raw)continue
     const [goals,assists,rating,yellow,red]=stats||[]
     people.set(id,{...team,id,raw,name:label(raw),pos:roles[role],no,goals,assists,rating,yellow,red})
    }
   }
  }
  for(const p of [...k||[],...pool||[]]){
   const key=String(p.id),own=!/^\d+$/.test(key),meta=p.profile||{}
   const id=ids.get(key)||p.form?.source?.match(/\/players\/(\d+)/)?.[1]||key,prev=people.get(id)
   const team=prev||clubs.get(String(meta.team))||{}
   const [apps,goals,assists,minutes]=own?[Number.isFinite(p.starts+p.subs)?p.starts+p.subs:null,p.goals,p.assists,p.minutes]:p.stats
   people.set(id,{...team,id,key,own,kr:own||p.kr,raw:p.alias||team.raw||'',name:p.name,registration:p.registration,
    club:team.club||p.clubKo||ko(p.club),league:team.league||ko(p.league),slug:team.slug||p.slug,
    season:p.season||team.season,checked:p.checked,apps,minutes,goals,assists,no:meta.no??team.no,
    pos:p.pos||meta.pos||team.pos,height:meta.height,foot:meta.foot,starts:p.starts??meta.starts,
    recent:p.recent,detail:own?'/players/'+key+'/':p.kr?'/players/atlas/'+key+'/':null})
  }
  const missing=new Set(initial.filter(x=>x.own?!k:!pool).map(x=>x.name))
  const rows=[...people.values()].filter(p=>!missing.has(p.name))
  for(const p of rows){
   const alias=aliases.get('player-'+(p.key||p.id))||''
   const en=alias.match(/^[a-zÀ-ž.'-]+(?: [a-zÀ-ž.'-]+)?/i)?.[0]
   const raw=p.raw||en||''
   p.names=terms([p.name,raw,en,raw.split(' ').reverse().join(' '),p.own?p.key:'',p.id==='737066'?'홀란드':''])
   if(p.raw===p.name&&en)p.raw=en
   p.words=p.words||terms([p.club,p.slug])
   p.rank=priority.get(p.key)??1000
  }
  return rows.sort((a,b)=>a.rank-b.rank||a.name.localeCompare(b.name,'ko'))
 }
 function rank(p,q,tokens){
  if(!q)return 1
  if(p.names.includes(q))return 10
  if(p.names.some(s=>s.startsWith(q)))return 8
  if(p.names.some(s=>s.includes(q)))return 6
  if(p.words.includes(q))return 4
  if(p.words.some(s=>s.includes(q))||norm(p.league).includes(q))return 2
  for(const w of p.words){
   if(w.length<2||q.length<=w.length)continue
   const part=q.startsWith(w)?q.slice(w.length):q.endsWith(w)?q.slice(0,-w.length):''
   if(part&&p.names.some(s=>s.includes(part)))return 9
  }
  return tokens.length>1&&tokens.every(t=>p.names.some(s=>s.includes(t))||p.words.some(s=>s.includes(t)))?5:0
 }
 async function history(p){
  const primary=values.careers?.[p.key]
  if(primary&&String(primary.id)===p.id)return primary
  if(!/^\d+$/.test(p.id))return
  const d=await json('/teams/data41/players75/'+Number(p.id)%16+'.json')
  const item=d[p.id]
  if(item?.id===p.id&&(!p.tid||p.tid===item.team))return item
 }
 // Club transfer lists use names. Require a unique roster name and the same club.
 async function transfers(p,rows){
  if(!p.slug||!p.raw||rows.some(x=>x!==p&&norm(x.raw)===norm(p.raw)))return []
  const deals=[]
  for(const code of Object.keys(leagues)){
   const c=values[code]?.[p.slug]
   if(!c||String(c.id)!==p.tid)continue
   for(const [day,out,name,club] of c.moves||[]){
    if(norm(name)===norm(p.raw)&&club)deals.push([day,out?p.club:club,out?club:p.club])
   }
  }
  if(deals.length)return deals
  const d=await json('/transfer/seasons.json')
  return d.deals.filter(x=>x.latin&&norm(x.latin)===norm(p.raw)&&[x.srcId,x.toId].includes(p.slug)&&x.src&&x.to)
   .map(x=>[x.season,x.src,x.to,/임대/.test(x.type)])
 }
 window.ccAtlas75={load,build,rank,norm,ko,history,transfers}
})()
