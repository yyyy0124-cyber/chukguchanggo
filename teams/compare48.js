(()=>{
 'use strict'
 const main=document.querySelector('main[data-team=directory]'),clubs=window.ccClubs30,state=window.ccSeason34
 if(!main||!clubs||!state)return
 const make=(tag,text='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n}
 const ko=v=>window.ccKo44?.(v)||v
 const title=k=>ko(clubs[k].name)
 const area=make('details','','box');area.id='compare48'
 const head=make('summary','간단 비교'),controls=make('div','','select48'),panel=make('div')
 const prompt=make('p','두 구단의 시즌 기록과 최근 맞대결을 확인하세요.')
 const q=new URLSearchParams(location.search)
 const keys=Object.keys(clubs).filter(k=>!/^club-\d+$/.test(k)).sort((a,b)=>title(a).localeCompare(title(b),'ko'))
 const fav=window.ccFollowing?.chosen()||[]
 const first=keys.includes(q.get('left'))?q.get('left'):fav[0]||'arsenal'
 const other=[q.get('right'),...fav,'man-city','arsenal'].find(k=>keys.includes(k)&&k!==first)
 const selectors=[first,other].map((selected,i)=>{
  const select=make('select')
  select.setAttribute('aria-label',i?'두 번째 구단':'첫 번째 구단')
  const groups=new Map()
  for(const k of keys){
   const league=clubs[k].departed?'기타':clubs[k].league||'기타'
   if(!groups.has(league)){
    const group=make('optgroup');group.label=league;groups.set(league,group);select.append(group)
   }
   groups.get(league).append(new Option((fav.includes(k)?'★ ':'')+title(k),k))
  }
  select.value=selected;select.onchange=()=>draw(true)
  return select
 })
 const swap=make('button','⇄');swap.type='button';swap.setAttribute('aria-label','구단 순서 바꾸기')
 swap.onclick=()=>{const [a,b]=selectors;[a.value,b.value]=[b.value,a.value];draw(true)}
 controls.append(selectors[0],swap,selectors[1])
 area.append(head,prompt,controls,panel)
 main.querySelector('.directory').before(area)
 const cache=new Map()
 function load(path){
  if(!cache.has(path))cache.set(path,fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(7000)}).then(r=>{
   if(!r.ok)throw Error()
   return r.json()
  }).catch(()=>{cache.delete(path);return null}))
  return cache.get(path)
 }
 const group=id=>state[clubs[id].code]?clubs[id].code:'other'
 const url='/teams/data41/'
 let rev=0
 async function draw(remember){
  const pass=++rev,ids=selectors.map(s=>s.value)
  selectors.forEach((s,i)=>{for(const o of s.options)o.disabled=o.value===ids[1-i]})
  if(remember){
   const u=new URL(location.href)
   u.searchParams.set('left',ids[0]);u.searchParams.set('right',ids[1]);u.hash='compare48'
   history.replaceState(null,'',u)
  }
  const links=make('div','','pair48')
  for(const id of ids){
   const c=clubs[id],a=make('a')
   a.href='/teams/'+id+'/'
   if(window.ccMark?.match)a.innerHTML=ccMark.match(c.name)
   a.append(make('b',title(id)),make('small',c.league));links.append(a)
  }
  const body=make('div')
  const detailed=make('a','홈·원정 성적과 맞대결 비교 ›','venue139')
  detailed.href='/teams/compare/?left='+ids[0]+'&right='+ids[1]
  panel.replaceChildren(links,detailed,body)
  const season=ids.map(id=>state[clubs[id].code]?.table[id])
  function label(t){body.append(make('h3',t))}
  function row(t,vals){
   if(vals.every(v=>v==null))return
   const line=make('div','','metric48')
   line.append(make('b',vals[0]??'–'),make('small',t),make('b',vals[1]??'–'))
   body.append(line);return line
  }
  if(season.some(Boolean)){
   label('정규리그')
   for(const [key,name] of [[0,'순위'],[1,'경기'],[2,'승점'],[8,'득점'],[9,'실점'],[3,'득실차']])row(name,season.map(x=>key===0&&!x?.[1]?null:x?.[key]))
  }
  const wait=make('p','경기 기록을 확인하고 있어요.');body.append(wait)
  const [calendar,...files]=await Promise.all([load(url+'season47/calendar.json'),...ids.map(k=>load(url+(clubs[k].rosterCode||group(k))+'.json'))])
  if(pass!==rev)return
  wait.remove()
  const teams=files.map((data,i)=>{
   const t=data?.[ids[i]]
   return t&&(clubs[ids[i]].departed||season[i]?.[1]===0)?{...t,stats:null}:t
  })
  if(teams.some(x=>x?.stats)){
   label('공격과 수비')
   for(const [j,name] of [[0,'경기당 득점'],[1,'경기당 실점'],[2,'평균 점유율'],[6,'경기당 유효슈팅'],[3,'무실점 경기']]){
    row(name,teams.map(t=>Number.isFinite(t?.stats?.[j])?t.stats[j]+(j===2?'%':''):null))
   }
   body.append(make('small',teams.map(t=>t?.day||'미제공').join(' / ')+' 기준 · 각 소속 리그 기록'))
  }
  const byTeam=teams.map(t=>Number(t?.id))
  const played=Object.values(calendar||{}).flatMap(d=>d.games).filter(g=>g[3]&&byTeam.some(id=>id===g[1]||id===g[2])).sort((a,b)=>b[0].localeCompare(a[0]))
  const run=byTeam.map(id=>played.filter(g=>g[1]===id||g[2]===id).slice(0,5).map(g=>{
   const [x,y]=g[3].split('-').map(Number)
   const gd=g[1]===id?x-y:y-x
   return gd>0?'승':gd<0?'패':'무'
  }))
  if(run.some(s=>s.length)){
   label('최근 5경기')
   const form=row('최근순',run.map(s=>s.length?s.join(' '):null))
   form.classList.add('form48')
   body.append(make('small','달력에 등록된 11개 대회 기준 · 왼쪽부터 최근 경기'))
   const formStats=byTeam.map(id=>{
    const rows=played.filter(g=>g[1]===id||g[2]===id).slice(0,5)
    if(!rows.length)return null
    const scores=rows.map(g=>{const v=g[3].split('-').map(Number);return g[1]===id?v:v.reverse()})
    if(scores.some(a=>a.length!==2||!a.every(Number.isInteger)))return null
    return [0,1].map(i=>scores.reduce((s,a)=>s+a[i],0)).concat(scores.filter(a=>!a[1]).length)
   })
   for(const [j,name] of ['득점 합계','실점 합계','무실점 경기'].entries())row(name,formStats.map(v=>v?.[j]))
  }
  label('맞대결')
  if(!calendar||!teams.every(Boolean)){
   const retry=make('button','기록 다시 불러오기');retry.type='button';retry.onclick=()=>draw(false);body.append(retry);return
  }
  const games=played.filter(g=>byTeam.includes(g[1])&&byTeam.includes(g[2]))
  const results=new Map()
  for(const [t,a,b,score,mid] of games){
   const nums=score.split('-').map(Number)
   results.set(t.slice(0,10),[...(a===byTeam[0]?nums:nums.reverse()),mid])
  }
  if(group(ids[0])===group(ids[1])&&group(ids[0])!=='other'){
   const file=await load('/match/'+group(ids[0])+'.json')
   if(pass!==rev)return
   const pair=Object.entries(window.ccPulse?.games||{}).filter(([,g])=>ids.includes(g[1])&&ids.includes(g[2]))
   const archived=await load('/match/games.json')
   if(pass!==rev)return
   for(const [k,g] of [...pair,...Object.entries(archived||{})]){
    if(!ids.includes(g[1])||!ids.includes(g[2]))continue
    for(const [d,home,x,y] of file?.[k]?.h||[]){
     if(!results.has(d)&&Number.isInteger(x)&&Number.isInteger(y))results.set(d,home===(g[1]===ids[0])?[x,y]:[y,x])
    }
   }
  }
  const last=[...results].sort(([a],[b])=>b.localeCompare(a)).slice(0,5)
  if(!last.length){body.append(make('p','보유한 경기 기록에 두 구단의 맞대결이 없습니다.'));return}
  const wins=last.filter(([,v])=>v[0]>v[1]).length,draws=last.filter(([,v])=>v[0]===v[1]).length
  row(draws+'무',[wins+'승',(last.length-wins-draws)+'승'])
  for(const [d,[x,y]] of last)row(d.replaceAll('-','.'),[x,y])
  body.append(make('small','확인된 맞대결 중 최근 '+last.length+'경기 · 선택한 구단 순서'))
 }
 area.ontoggle=()=>{if(area.open)draw(false)}
 if(location.hash==='#compare48'||q.has('left')){area.open=true;requestAnimationFrame(()=>area.scrollIntoView({block:'start'}))}
})()
