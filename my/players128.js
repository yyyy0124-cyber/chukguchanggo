// Match and news feeds are shared by everyone. Selection stays on this device.
;(()=>{
 'use strict'
 const reader=typeof module==='object'&&module.exports?require('../news/reader.js'):window.ccReader
 const day=86400000
 const date=t=>new Date(t+32400000).toISOString().slice(0,10)
 const uid=id=>String(id||'').replace(/^atlas\//,'')
 const profile=id=>'/players/'+(/^\d+$/.test(id)?'atlas/':'')+id+'/'
 const allowed=url=>reader.safe(url)&&url.startsWith('https://')
 const briefDate=stamp=>String(stamp).slice(5,10).replace('-','.')
 function headlines(data,people,hidden,now=Date.now()){
  const result=[],seen=new Set(),titles=new Set()
  for(const row of data.rows){
   if(!Array.isArray(row))continue
   const [,stamp,title,url,outlet,,clock,health]=row
   const at=Number.isFinite(clock)?clock:Date.parse(stamp)
   if(!Number.isFinite(at)||at>now||now-at>7*day||!title||health?.miss>=2||hidden.includes(outlet)||!allowed(url)||seen.has(url))continue
   const subject=reader.subject(title)
   const matched=people.filter(person=>reader.follows(person,subject))
   if(!matched.length)continue
   const norm=reader.norm(title)
   if(titles.has(norm))continue
   titles.add(norm);seen.add(url)
   result.push({date:date(at),at,title,url,outlet,name:matched.map(p=>p.label).join(' · ')})
  }
  return result.sort((a,b)=>b.at-a.at)
 }
 function transfers(data,people,hidden,now=Date.now()){
  const seen=new Set(),items=[]
  const recent=x=>x.day&&x.day<=date(now)&&x.day>=date(now-6*day)
  for(const x of [...data.deals,...data.reports]){
   if(!recent(x)||!x.name||!x.to||hidden.includes(x.site)||!allowed(x.url)||seen.has(x.url))continue
   const player=people.find(p=>x.player?uid(x.player)===p.id:x.name===p.name&&[x.src,x.to].includes(p.club))
   if(!player)continue
   if(!x.type&&data.deals.some(d=>d.type!=='재계약'&&d.name===x.name&&d.to===x.to&&d.day>=x.day))continue
   const label=x.type?'공식 · '+x.type:(x.agreement?'합의 보도':x.stage||'이적설')+' · 미확정'
   const title=x.type?x.name+' · '+x.to+' '+x.type:x.details||x.name+' · '+x.to
   items.push({date:x.day,name:player.name,label,title,url:x.url,outlet:x.site||'공식 발표'})
   seen.add(x.url)
  }
  return items.sort((a,b)=>b.date.localeCompare(a.date))
 }
 if(typeof module==='object'&&module.exports){module.exports={headlines,transfers};return}
 const root=document.getElementById('players128')
 if(!root||!reader)return
 const node=(tag,text,cls)=>{
  const n=document.createElement(tag)
  if(text)n.textContent=text
  if(cls)n.className=cls
  return n
 }
 const link=(href,title,cls)=>{
  const a=node('a',title,cls);a.href=href
  if(href.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}
  return a
 }
 function button(title,fn){const b=node('button',title);b.type='button';b.onclick=fn;return b}
 const selected=()=>{
  const ids=['cc.favoritePlayers.v1','cc.favoriteAtlas.v1'].flatMap(k=>{
   try{const v=JSON.parse(localStorage.getItem(k));return Array.isArray(v)?v.filter(id=>typeof id==='string'):[]}catch{return []}
  })
  return reader.interests(ids,[],{}).map(p=>({...p,key:p.id.slice(7)}))
 }
 const muted=()=>{try{return !!JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on}catch{return false}}
 const options='/players/korean/?edit=1'
 const box=node('div',null,'list128'),heading=node('div',null,'title128'),tabs=node('div',null,'tabs128')
 const filter=node('select'),status=node('p',null,'note128'),more=button('더 보기',()=>{limit+=5;render()})
 filter.setAttribute('aria-label','관심 선수 선택')
 filter.onchange=()=>{limit=5;render()}
 heading.append(node('h2','관심 선수'),filter,link(options,'편집'))
 tabs.setAttribute('role','group');tabs.setAttribute('aria-label','관심 선수 소식')
 status.setAttribute('role','status')
 const labels=['경기 결과','뉴스','이적 소식']
 let mode=new URLSearchParams(location.search).get('tab')==='news'?1:0,turn=0,limit=5
 labels.forEach((v,i)=>tabs.append(button(v,()=>{mode=i;limit=5;render()})))
 root.append(heading,tabs,status,box,more)
 const cache=new Map()
 function load(path,valid){
  const prev=cache.get(path)
  if(prev&&Date.now()-prev.at<180000)return prev.promise
  const promise=fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(10000)})
   .then(res=>{if(!res.ok)throw Error();return res.json()})
   .then(data=>{if(!valid(data))throw Error();return data})
   .catch(e=>{cache.delete(path);throw e})
  cache.set(path,{at:Date.now(),promise})
  return promise
 }
 const reports=()=>load('/records/reports127.json',d=>d?.version===1&&Array.isArray(d.players))
 function result({p,g},hide){
  const row=node('div',null,'result128')
  const team=link(profile(p.id),p.name,'name128')
  const match=link('/players/analysis/?'+new URLSearchParams({player:p.id,game:g.id||g.date}),'','match128')
  const top=node('strong',g.opponent+'전')
  const detail=[g.status]
  if(['선발','교체','출전','교체 출전'].includes(g.status)){
   if(Number.isFinite(g.stats?.minutes))detail.push(g.stats.minutes+'분')
   if(g.stats?.goals>0)detail.push(g.stats.goals+'골')
   if(g.stats?.assists>0)detail.push(g.stats.assists+'도움')
  }
  if(!hide&&g.score)top.append(node('b',' '+g.score))
  match.append(top,node('small',hide?'스포일러 방지 중':detail.join(' · ')))
  row.append(team,match,node('time',briefDate(g.date)))
  const go=link(match.href,'분석 ›','go128')
  go.setAttribute('aria-label',p.name+' '+g.opponent+'전 분석')
  row.append(go)
  return row
 }
 function article(item){
  const a=link(item.url,'','article128')
  a.append(node('small',[item.name,item.label,item.outlet,briefDate(item.date)].filter(Boolean).join(' · ')),
   node('strong',item.title+' ↗'))
  return a
 }
 async function render(){
  const serial=++turn,hide=muted(),people=selected(),who=filter.value
  const chosen=who?people.filter(p=>p.key===who):people
  for(const [i,b] of [...tabs.children].entries())b.setAttribute('aria-pressed',String(i===mode))
  tabs.hidden=!people.length
  filter.hidden=people.length<2
  box.replaceChildren();more.hidden=true
  if(!people.length){
   status.textContent='관심 선수를 고르면 경기 결과와 소식을 여기서 볼 수 있어요.'
   box.append(link(options,'관심 선수 고르기 →','go128'))
   return
  }
  if(hide&&mode){status.textContent='스포일러 방지 설정으로 기사 제목을 가렸어요.';return}
  status.textContent='소식을 불러오는 중…'
  try{
   let items=[]
   const hidden=reader.pref('hidden')
   if(mode===1){
    const wire=await load('/news/wire.json',d=>Array.isArray(d?.rows))
    items=headlines(wire,chosen,hidden)
   }else{
    const data=await reports()
    const roster=data.players.filter(p=>chosen.some(c=>c.key===p.id))
    if(mode===2){
     const deals=await load('/transfer/records.json',d=>Array.isArray(d?.reports)&&Array.isArray(d?.deals))
     items=transfers(deals,roster,hidden)
    }else{
     items=roster.flatMap(p=>(p.games||[]).map(g=>({p,g})))
      .sort((a,b)=>b.g.date.localeCompare(a.g.date)||a.p.name.localeCompare(b.p.name,'ko'))
    }
   }
   if(serial!==turn)return
   const short=items.slice(0,limit)
   const empty=['아직 확인된 경기 결과가 없어요.','최근 7일간 관련 뉴스가 없어요.','최근 7일간 이적 소식이 없어요.']
   status.textContent=!items.length?empty[mode]:mode?'최근 7일 · 원문으로 연결됩니다.':hide?'경기 결과를 가렸어요.':'선수 소속팀 점수를 먼저 표시해요.'
   box.replaceChildren(...short.map(item=>mode?article(item):result(item,hide)))
   more.hidden=limit>=items.length
  }catch{
   if(serial!==turn)return
   status.textContent='소식을 불러오지 못했어요.'
   box.append(button('다시 시도',render))
  }
 }
 function refresh(){
  const current=filter.value,people=selected()
  filter.replaceChildren(new Option('전체 '+people.length+'명',''))
  for(const p of people)filter.add(new Option(p.label,p.key))
  if(people.some(x=>x.key===current))filter.value=current
  limit=5;render()
 }
 document.addEventListener('cc-favorites',refresh)
 document.addEventListener('cc-spoiler',render)
 window.addEventListener('storage',e=>{
  if(!e.key||['cc.favoritePlayers.v1','cc.favoriteAtlas.v1','cc.spoiler.v1','cc.news.hidden'].includes(e.key))refresh()
 })
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()})
 window.addEventListener('online',refresh)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()})
 refresh()
})()
