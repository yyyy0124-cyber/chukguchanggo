// A league split uses one season and one competition. Head-to-head results
// may span several seasons and competitions, always in home / away order.
;(()=>{
 'use strict'
 const leagues={'eng.1':'47','esp.1':'87','ita.1':'55','ger.1':'54','fra.1':'53','kor.1':'9080','kor.2':'9116','usa.1':'130'}
 const cups={'42':'챔피언스리그','73':'유로파리그'}
 const slug=/^[a-z0-9-]+$/
 const digits=/^\d+$/
 function scores(text){
  if(!/^\d{1,2}[-–]\d{1,2}$/.test(text))return
  return text.split(/[-–]/).map(Number)
 }
 const valid=pair=>Array.isArray(pair)&&pair.length===2&&pair.every(n=>Number.isInteger(n)&&n>=0&&n<100)
 const stamp=ms=>new Date(ms+32400000).toISOString().slice(0,16)
 function leagueData(calendar,code){
  const row=calendar?.[code]
  return row?.season&&Array.isArray(row.games)?row:null
 }
 function teams(clubs,meta){
  const result=new Map()
  for(const [tid,id] of Object.entries(meta.teams)){
   if(!digits.test(tid)||!slug.test(id)||!Object.hasOwn(clubs,id)||!meta.clubs?.[id])continue
   const {name,code,league}=clubs[id],short=meta.clubs[id][1]
   result.set(id,{tid,id,league,code:leagues[code],name:name==='아스날'?'아스널':name,short:short||name})
  }
  return result
 }
 function matches(data,pair,now=Date.now()){
  const {calendar,history,duels,pulse,extras={}}=data
  const at=stamp(now),day=at.slice(0,10)
  const ids=pair.map(t=>t.id),key=ids.slice().sort().join('--')
  const meetings=new Map(),pending=[],clubs=pair.map(c=>{
   const league=leagueData(calendar,c.code)
   return {...c,season:league?.season||'',updated:league?.day||'',partial:!c.code,games:[]}
  })
  for(const [date,[host,x,y]] of Object.entries(duels?.[key]||{})){
   const i=ids.indexOf(host)
   if(i<0||date>day||!/^\d{4}-\d\d-\d\d$/.test(date)||!valid([x,y]))continue
   meetings.set(date,{date,home:i,goals:[x,y],href:'/records/duels/'+key+'/'})
  }
  const pairSide=(a,b)=>a===pair[0].tid&&b===pair[1].tid?0:a===pair[1].tid&&b===pair[0].tid?1:-1
  // Historical FotMob matches are not present in the current season's fixture router.
  for(const sections of Object.values(history||{})){
   for(const series of sections){
    for(const [t,a,b,score,id] of series.games){
     const i=pairSide(String(a),String(b)),goals=scores(score)
     if(i<0||!goals||!digits.test(id)||t>at)continue
     const date=t.slice(0,10)
     meetings.set(date,{date,home:i,goals,href:'https://www.fotmob.com/match/'+id})
    }
   }
  }
  const seen=new Set()
  function add(club,t,home,goals,opponent,href,id){
   const tag=club.id+'/'+id
   if(seen.has(tag))return
   seen.add(tag)
   const [gf,ga]=home?goals:goals.slice().reverse()
   club.games.push({t,home,gf,ga,opponent,href})
  }
  // A few overseas leagues have no full fixture calendar. Use confirmed league
  // games from the player's current team, excluding cup ties and former clubs.
  for(const [i,club] of clubs.entries()){
   if(!club.partial)continue
   const league=club.league==='프리메이라리가'?'포르투갈 프리메이라리가':club.league
   const games=(extras[club.id]||[]).filter(g=>g.team===club.tid&&g.competition===league&&
    g.date<=day&&/^\d{4}(?:\/\d{4})?$/.test(g.season)&&digits.test(g.id)&&typeof g.home==='boolean'&&
    g.opponent&&scores(g.score)&&Date.parse(g.kickoff)<=now).sort((a,b)=>b.date.localeCompare(a.date))
   club.season=games[0]?.season||''
   club.updated=games[0]?.date||''
   for(const g of games){
    if(g.season!==club.season)continue
    const goals=scores(g.score)
    if(!g.home)goals.reverse()
    const href=/^\/(?:records\/matches\/\d+\/|players\/analysis\/\?player=[\w-]+&game=\d+)$/.test(g.href)?g.href:'https://www.fotmob.com/match/'+g.id
    add(club,g.kickoff.slice(0,16),g.home,goals,g.opponent,href,g.id)
    if(g.opponentId===clubs[1-i].tid)meetings.set(g.date,{date:g.date,home:g.home?i:1-i,goals,href})
   }
  }
  for(const [code,league] of Object.entries(calendar)){
   const unsure=new Set((league.tentative||[]).map(String))
   for(const [t,a,b,score,id] of league.games){
    const home=String(a),away=String(b),i=pairSide(home,away)
    const date=t.slice(0,10),href='/match/?fixture='+id
    if(!digits.test(id)||home===away||!league.teams[home]||!league.teams[away])continue
    const live=pulse?.[id]
    if(unsure.has(String(id))||Object.hasOwn(league.interruptions||{},id)||live&&live.t!==t){
     if(i>=0)meetings.delete(date)
     continue
    }
    if(t>at){
     if(i>=0&&!score&&(!live||live.state==='pre'))pending.push({t,home:i,href,league:cups[code]||clubs[i].league})
     continue
    }
    const goals=live?(live.state==='post'&&live.complete&&!live.fastSource&&live.names?.length===2&&valid(live.score)?live.score:null):scores(score)
    if(!goals){
     if(i>=0)meetings.delete(date)
     continue
    }
    if(i>=0)meetings.set(date,{date,home:i,goals,href})
    for(const club of clubs){
     if(code!==club.code||![home,away].includes(club.tid))continue
     const host=home===club.tid
     add(club,t,host,goals,league.teams[host?away:home],href,id)
    }
   }
  }
  for(const club of clubs)club.games.sort((a,b)=>b.t.localeCompare(a.t))
  return {clubs,key,day,meetings:[...meetings.values()].sort((a,b)=>b.date.localeCompare(a.date)),
   next:pending.sort((a,b)=>a.t.localeCompare(b.t))[0]}
 }
 function tally(games){
  const n=games.length
  let w=0,d=0,l=0,gf=0,ga=0,clean=0
  for(const g of games){
   if(g.gf>g.ga)w++
   else if(g.gf===g.ga)d++
   else l++
   gf+=g.gf;ga+=g.ga
   if(g.ga===0)clean++
  }
  return {n,w,d,l,gf,ga,clean,gd:gf-ga,rate:n?100*w/n:null,forAvg:n?gf/n:null,againstAvg:n?ga/n:null}
 }
 const modes={all:'전체',home:'홈',away:'원정',split:'홈 vs 원정'}
 function compare(result,mode){
  const rows=result.clubs.map((c,i)=>{
   const filter=mode==='split'?(i?'away':'home'):mode
   const games=c.games.filter(g=>filter==='all'||g.home===(filter==='home'))
   return {...c,venue:modes[filter],games,stats:tally(games)}
  })
  const duel=tally(result.meetings.map(({home,goals})=>({gf:goals[home],ga:goals[1-home]})))
  return {...result,mode,rows,duel}
 }
 const api={teams,matches,tally,compare,modes}
 if(typeof module!=='undefined'&&module.exports)module.exports=api
 else window.ccClub139=api
})()
