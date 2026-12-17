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
  cache.set(path,{value,time:Date.now()})
  return value
 }
 async function load(index){
  const failed=[]
  const file=(path,test)=>read(path,test).catch(()=>{failed.push(path);return {}})
  const [book,translations,wire,...groups]=await Promise.all([
   file('/teams/data41/subscriptions/index.json',v=>v.teams&&v.events&&v.players&&v.leagues),
   file('/teams/cup-names.json',v=>v&&Object.keys(v).length),
   file('/news/wire.json',v=>Array.isArray(v.rows)),
   ...leagues.map(g=>file('/teams/data41/'+g+'.json',v=>Object.values(v).some(c=>Array.isArray(c.roster))))
  ])
  snapshot=build(index,book,translations,wire.rows||[],groups)
  return failed.length
 }
 function build(index,book,translations,wire,groups){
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
   const terms=keys([name,full,slug,...aliases.get(name)||[],...english,...tags])
   const item={kind:'club',id:'club-'+(slug||tid),title:full,url:extra?'/teams/?club='+tid:'/teams/'+slug+'/',category:existing?.category||'대회 참가 구단'}
   teams.set(tid,{tid,slug,name,terms,item,games:[],players:[]})
  }
  for(const [id,g] of Object.entries(book.events||{})){
   if(g[4]||!/^\/(?:match|live)\/\?[a-z0-9=&-]+$/i.test(g[6]))continue
   const ms=Date.parse(g[0]+':00+09:00')
   if(!Number.isFinite(ms))continue
   const item={kind:'match',id:'match-'+id,title:g[5],url:g[6],category:g[0].replace('T',' ')+' · '+(book.leagues[g[3]]||g[3]),ms}
   for(const tid of g.slice(1,3))teams.get(tid)?.games.push(item)
  }
  const own=new Map()
  for(const [id,p] of profiles){
   if(!/^\d+$/.test(id))own.set(book.players?.[id]+'|'+p.title.split(' 경기')[0],p)
  }
  const used=new Set()
  function add(team,raw,pid,position,no,profile){
   if(profile)used.add(profile.url)
   const name=profile?.title.split(' 경기')[0]||window.ccPlayerName(raw)
   const english=profile?.alias?.match(/^[a-zÀ-ž.' -]+/i)?.[0]||''
   const names=[name,raw,window.ccPlayerName(raw),english]
   if(english)names.push(english.trim().split(/\s+/).reverse().join(' '))
   if(profile?.category==='해외파')names.push(profile.id.slice(7).replaceAll('-',' '))
   const parts=unique([...names.flatMap(split),...(profile?.category==='선수 기록'?split(profile.alias||''):[])])
   const main=keys(names),terms=keys(parts)
   const category=[team?.name||profile?.desc.split(' · ')[0],position,no!=null?no+'번':''].filter(Boolean).join(' · ')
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
  return {teams,people,articles}
 }
 function profilesMatch(x,q){
  if(!['player','club'].includes(x.kind))return false
  return initials(x.title.split(' 경기')[0])===q||x.kind==='club'&&split(x.alias||'').some(k=>initials(k)===q)
 }
 function search(term,base){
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
 window.ccFinder70={load,search,counts:()=>({clubs:snapshot.teams.size,players:snapshot.people.size})}
})()
