// Shared analysis views. Only request the dataset for the open view.
;(()=>{
 'use strict'
 const valid=n=>Number.isFinite(n)&&n>=0
 const sum=a=>a.reduce((s,n)=>s+n,0)
 const played=g=>['선발','교체','출전'].includes(g.status)
 const avg=a=>a.length?sum(a)/a.length:null
 function summary(games){
  const apps=games.filter(played)
  const starts=apps.some(g=>g.status==='출전')?null:apps.filter(g=>g.status==='선발').length
  const total=k=>apps.every(g=>valid(g[k]))?sum(apps.map(g=>g[k])):null
  const rated=apps.map(g=>g.rating).filter(n=>n>0&&n<=10&&valid(n))
  return {apps:apps.length,starts,minutes:total('minutes'),goals:total('goals'),assists:total('assists'),
   rate:starts!=null&&apps.length?100*starts/apps.length:null,rating:avg(rated),rated:rated.length}
 }
 function scenario(points,id,opponent,bonus){
  if(id===opponent||![0,1,3].includes(bonus)||!valid(points[id])||!valid(points[opponent]))return
  const total=points[id]+bonus
  const others=Object.keys(points).filter(k=>k!==id).map(k=>points[k]+(k===opponent?(bonus===1?1:3-bonus):0))
  if(!others.every(valid))return
  return [total,1+others.filter(n=>n>total).length,1+others.filter(n=>n>=total).length]
 }
 function intervals(r){
  if(!r.complete||r.fastSource||!r.shots?.length||!['in','post'].includes(r.state))return []
  const extra=r.decision?.extra||r.shots.some(s=>s[3]>90)||r.events?.some(e=>e[0]>90)
  const end=r.state==='post'?(extra?120:90):r.clock==='HT'?45:parseInt(r.clock,10)-1
  if(!valid(end)||end>120)return []
  const rows=[]
  for(const [m,added,side,type,incoming,outgoing] of r.events||[]){
   if(type!=='교체'||added||!Number.isInteger(m)||!m||m>=end||![0,1].includes(side))continue
   const span=Math.min(15,m-1,end-m)
   if(span<1)continue
   const counts=[[0,0],[0,0]]
   for(const [team,,,minute,,,extraTime] of r.shots){
    if(![0,1].includes(team)||extraTime||!valid(minute)||minute===m||Math.abs(minute-m)>span)continue
    counts[team][Number(minute>m)]++
   }
   rows.push({m,side,incoming,outgoing,counts,span})
  }
  return rows
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={summary,scenario,intervals};return}
 if(window.ccAnalysis102)return
 if(!document.querySelector('link[href*="/insights/analysis102.css"]')){
  const sheet=document.createElement('link')
  sheet.rel='stylesheet';sheet.href='/insights/analysis102.css?v=102';document.head.append(sheet)
 }
 const node=(tag,text,cls)=>{
  const el=document.createElement(tag)
  if(text!=null)el.textContent=text
  if(cls)el.className=cls
  return el
 }
 function box(...parts){
  const el=node('div',null,'tile102')
  el.append(...parts.filter(Boolean))
  return el
 }
 function group(...parts){
  const el=node('div',null,'grid102')
  el.append(...parts.filter(Boolean))
  return el
 }
 const title=s=>node('h3',s),note=s=>node('p',s,'note102')
 const name=s=>window.ccPlayerName?.(s)||s
 const ko=s=>window.ccKo44?.(s)||s
 const fmt=(n,s='',digits=0)=>valid(n)?Number(n.toFixed(digits))+s:'–'
 const date=t=>t.slice(5,10).replace('-','.')
 const future=t=>Date.parse(t+':00+09:00')>Date.now()
 function row(left,right,cls=''){
  const el=node('div',null,'row102 '+cls)
  el.append(node('span',left),node('b',right))
  return el
 }
 function link(text,url){
  const a=node('a',text+' ›','link102')
  if(/^\/(?!\/)[^\\]*$/.test(url))a.href=url
  return a
 }
 function button(text,click){
  const b=node('button',text)
  b.type='button';b.onclick=click
  return b
 }
 function picker(label,items,change){
  const el=node('select')
  el.setAttribute('aria-label',label)
  for(const [k,v] of items)el.add(new Option(v,k))
  el.onchange=()=>change(el.value)
  return el
 }
 function tabs(options,show){
  const el=node('div',null,'tabs102')
  for(const [k,v] of options){
   const b=button(v,()=>{
    for(const x of el.children)x.setAttribute('aria-pressed',String(x===b))
    show(k)
   })
   el.append(b)
  }
  el.firstChild.click()
  return el
 }
 const cache={}
 function load(key){
  if(!cache[key])cache[key]=fetch('/records/analysis102/'+key+'.json',{cache:'no-cache',signal:AbortSignal.timeout(9000)})
   .then(r=>{if(!r.ok)throw Error();return r.json()}).catch(err=>{delete cache[key];throw err})
  return cache[key]
 }
 function protect(content){
  const warning=note('결과 숨김이 켜져 있어요. 설정에서 해제하면 분석 기록을 볼 수 있어요.')
  content.before(warning)
  const check=()=>{
   try{content.hidden=JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on===true}catch{}
   warning.hidden=!content.hidden
  }
  check()
  document.addEventListener('cc-spoiler',check)
  addEventListener('storage',check)
  addEventListener('pageshow',check)
 }
 function metrics(p,games){
  const [apps,goals,assists,minutes]=p.stats
  const s=games?summary(games):{apps,goals,assists,minutes,starts:p.starts,rate:apps&&valid(p.starts)?p.starts*100/apps:null}
  const el=node('div',null,'numbers102')
  for(const [k,v] of [['출전',fmt(s.apps,'경기')],['선발',fmt(s.starts,'회')],['선발 비율',fmt(s.rate,'%')],['출전 시간',fmt(s.minutes,'분')],['득점',fmt(s.goals,'골')],['도움',fmt(s.assists,'개')]]){
   const stat=node('div')
   stat.append(node('span',k),node('strong',v))
   el.append(stat)
  }
  return el
 }
 function graph(games){
  const chart=node('div',null,'plot102'),caption=note('')
  const keys=[['minutes','출전 시간','분'],['goals','득점','골'],['assists','도움','개'],['rating','평점','점']]
  const controls=tabs(keys,k=>{
   const [,label,unit]=keys.find(x=>x[0]===k)
   const values=games.map(g=>played(g)&&valid(g[k])&&(k!=='rating'||g[k]>0&&g[k]<=10)?g[k]:null)
   const max=Math.max(...values,k==='rating'?10:k==='minutes'?90:1)
   chart.replaceChildren()
   for(const [i,g] of games.entries()){
    const line=row(date(g.date)+'  '+ko(g.opponent),fmt(values[i],unit,2))
    line.firstChild.append(node('small',g.status+' · '+ko(g.competition)))
    const bar=node('span',null,'bar102'),fill=node('i')
    fill.style.width=(100*(values[i]||0)/max)+'%'
    bar.append(fill);line.append(bar);chart.append(line)
   }
   const measured=values.filter(valid)
   caption.textContent=label+' 기록 '+measured.length+'경기 · '+(k==='rating'?'평균 '+fmt(avg(measured),'점',2):'합계 '+fmt(measured.length?sum(measured):null,unit))+' · 최신순'
  })
  return box(controls,caption,chart)
 }
 function change(games){
  if(games.length<10)return note('최근 공식전 기록이 10경기 쌓이면 두 구간을 비교할 수 있어요.')
  const before=summary(games.slice(5,10)),now=summary(games.slice(0,5))
  const el=box(title('직전 5경기에서 최근 5경기까지'),note(date(games[9].date)+' ~ '+date(games[5].date)+'  →  '+date(games[4].date)+' ~ '+date(games[0].date)))
  for(const [k,label,unit] of [['starts','선발','회'],['minutes','출전 시간','분'],['goals','득점','골'],['assists','도움','개'],['rating','평점','점']]){
   const a=before[k],b=now[k]
   if(!valid(a)||!valid(b))continue
   const delta=Number((b-a).toFixed(2))
   el.append(row(label,fmt(a,unit,2)+' → '+fmt(b,unit,2)+'  ('+(delta>0?'+':'')+delta+')'))
  }
  el.append(note('평점 집계 대상은 직전 '+before.rated+'경기, 최근 '+now.rated+'경기예요.'))
  return el
 }
 function seasons(p){
  const el=box(title('시즌별 공격포인트'))
  for(const [year,clubs,[apps,goals,assists]] of p.years||[]){
   const pace=apps&&valid(goals)&&valid(assists)?(goals+assists)/apps:null
   el.append(row(year,fmt(apps,'경기')+' · '+fmt(goals,'골')+' '+fmt(assists,'도움')),
    note(clubs+' · 경기당 '+fmt(pace,'개',2)))
  }
  el.append(note('성인팀 공식 대회 합산 · 진행 중인 시즌 포함 · '+p.careerDay+' 기준'))
  return el
 }
 function opponents(games){
  const map=new Map()
  for(const g of games){
   const opponent=ko(g.opponent)
   if(!map.has(opponent))map.set(opponent,[])
   map.get(opponent).push(g)
  }
  const el=node('details')
  el.append(node('summary','상대별 기록 · 최근 '+games.length+'경기'))
  for(const [key,list] of map){
   const s=summary(list)
   el.append(row(key,s.apps+'경기 출전 · '+fmt(s.goals,'골')+' '+fmt(s.assists,'도움')))
  }
  return el
 }
 function competition(p){
  const el=box(title('같은 포지션의 선수들'))
  if(p.out)el.append(note(p.out[0]+' 명단 · '+p.out[1]))
  if(p.peers?.length){
   el.append(note(p.club+' 선수단 분류 · '+p.squadDay+' 기준'))
   for(const [who,g,a,r,own] of [...p.peers].sort((x,y)=>y[4]-x[4]||y[3]-x[3])){
    el.append(row(own?p.name:name(who),fmt(g,'골')+' '+fmt(a,'도움')+' · '+fmt(r,'점',2),own?'self102':''))
   }
   el.append(link('팀 구성과 결장 정보','/teams/'+p.slug+'/?tab=analysis'))
  }else el.append(note('소속팀의 포지션별 명단이 아직 없어요.'))
  return el
 }
 function playerView(host,key,p){
  const content=node('div'),games=p.games
  const options=[]
  if(games.length)options.push(['5','최근 '+Math.min(5,games.length)+'경기'])
  if(games.length>5)options.push(['10','최근 '+games.length+'경기'])
  options.push(['season','시즌 전체'])
  const selector=tabs(options,v=>{
   const sample=v==='season'?null:games.slice(0,Number(v))
   const caption=sample?'최근 공식전 '+sample.length+'경기 · 컵대회 포함':p.season+' '+p.league+' · 리그 기록'
   const total=!sample&&!p.stats.some(valid)?box(title('리그 기록 미집계'),note('시즌 합계가 아직 없어요. 확인된 경기별 기록은 최근 경기에서 볼 수 있어요.')):
    box(title(caption),metrics(p,sample),note('선발 비율은 출전 경기 중 선발로 뛴 비율이에요.'))
   if(sample?.length)total.append(opponents(sample))
   if(sample){
    const left=node('div')
    left.append(total)
    if(sample.length===10)left.append(change(games))
    content.replaceChildren(group(left,graph(sample)))
   }
   else content.replaceChildren(group(total,change(games)),seasons(p))
  })
  const more=group(competition(p),box(title('시즌 리포트'),link('시즌별 추이와 경기 기록','/records/players/'+key+'/'),
   link('해외파 주간 베스트 11','/week-xi/?tab=kr'),link(p.name+' 선수 정보','/players/'+(/^\d+$/.test(key)?'atlas/':'')+key+'/')))
  host.replaceChildren(note(p.club+' · '+p.pos+' · '+p.day+' 기준'),selector,content,more)
 }
 async function players(host){
  host.textContent='선수 기록을 불러오고 있어요.'
  try{
   const data=await load('players'),body=node('div')
   const items=Object.entries(data).sort(([,a],[,b])=>a.name.localeCompare(b.name,'ko')).map(([k,p])=>[k,p.name+' · '+p.club])
   const select=picker('분석할 선수',items,k=>{
    const url=new URL(location.href);url.searchParams.set('analysis',k)
    history.replaceState(history.state,'',url)
    playerView(body,k,data[k])
   })
   const id=new URL(location.href).searchParams.get('analysis')
   select.value=Object.hasOwn(data,id)?id:items[0][0]
   host.replaceChildren(select,body)
   protect(body)
   playerView(body,select.value,data[select.value])
  }catch{host.replaceChildren(button('선수 기록 다시 불러오기',()=>players(host)))}
 }

 function record(games){
  const wins=games.filter(([x,y])=>x>y).length,draw=games.filter(([x,y])=>x===y).length
  return wins+'승 '+draw+'무 '+(games.length-wins-draw)+'패'
 }
 function projection(d,id,next){
  if(!next||!d.points||!d.rank)return
  const el=box(title('다음 리그 경기 결과에 따른 순위'),note(d.rankDay+' 순위표 · 현재 '+d.rank[0]+'위, 승점 '+d.rank[2]),link(next[2],next[3]))
  for(const [k,label] of [[3,'승리'],[1,'무승부'],[0,'패배']]){
   const result=scenario(d.points,id,next[5],k)
   if(!result)return
   const [n,a,b]=result
   el.append(row(label,'승점 '+n+' · '+(a===b?a:a+'~'+b)+'위'))
  }
  el.append(note('이 경기만 반영한 가정이에요. 승점이 같으면 가능한 순위를 모두 표시해요.'))
  return el
 }
 function venues(d){
  const result=box(title('홈과 원정 성적'),note([d.season,d.league,d.updated].filter(Boolean).join(' · ')))
  for(const [i,games] of d.splits.entries()){
   if(!games.length)continue
   const sums=games.map(([,x,y])=>[x,y])
   result.append(row((i?'원정':'홈')+' '+games.length+'경기',record(sums)),
    note('경기당 '+fmt(avg(sums.map(g=>g[0])),'득점',2)+' · '+fmt(avg(sums.map(g=>g[1])),'실점',2)))
  }
  return d.splits.flat().length?result:null
 }
 function calendar(list){
  const el=box(title('대회별 남은 일정'))
  if(!list.length){el.append(note('시간이 확정된 다음 경기가 없어요.'));return el}
  for(const league of new Set(list.map(g=>g[1]))){
   const games=list.filter(g=>g[1]===league)
   const part=node('details')
   part.append(node('summary',league+' · '+games.length+'경기'))
   for(const [t,,who,url] of games)part.append(link(date(t)+' '+t.slice(11)+'  '+who,url))
   el.append(part)
  }
  el.append(note('현재 편성된 경기 중 시작 시간이 확정된 일정만 집계해요. 한국 시간 기준이에요.'))
  return el
 }
 function lineup(d,squad,next,pulse,id){
  const el=box(title('최근 선발 포메이션'))
  for(const [t,opp,shape] of d.shapes.slice(0,5))el.append(row(date(t)+'  '+ko(opp),shape||'미확인'))
  if(!d.shapes.length)el.append(note('공식 선발 명단이 아직 없어요.'))
  if(!next)return el
  const r=pulse?.[new URL(next[3],location.origin).searchParams.get('fixture')]
  const side=r?.state==='pre'&&r.t===next[0]?[r.a,r.b].findIndex(v=>v===d.slug||String(v)===id):-1
  const official=side>=0&&r.l?.[side]?.[1]?.length===11
  const unavailable=new Set((squad?.roster||[]).filter(p=>p[3]).map(p=>p[2]))
  if(side>=0)for(const [team,,who] of r.out||[])if(side===team)unavailable.add(who)
  const group=official?r.l[side][1].map(x=>x[1]):d.xi.filter(who=>!unavailable.has(who)&&squad?.roster.some(p=>p[2]===who))
  if(!group.length)return el
  el.append(title(official?'다음 경기 선발 명단':'다음 경기 선발 후보'),link(next[2],next[3]),
   note(official?'발표 포메이션 · '+r.l[side][0]:date(d.shapes[0][0])+' 선발 중 현 선수단에서 확인된 '+group.length+'명입니다. 부상·징계 명단에 오른 선수는 제외했어요.'))
  el.append(node('div',group.map(name).join(' · '),'list102'))
  return el
 }
 async function club(host,slug,getSquad,go,fetchLocal){
  const [data,pulse]=await Promise.all([load('clubs'),fetchLocal('/pulse/lineups.json')])
  const found=Object.entries(data).find(([,v])=>v.slug===slug)
  if(!found){host.textContent='분석할 구단 기록이 아직 없어요.';return}
  const [id,d]=found
  let squad=getSquad()
  if(!squad){
   const code=window.ccClubs30?.[slug]?.code
   const file=/^(eng|esp|fra|ita|ger)\.1$|^kor\.[12]$/.test(code)?code:'other'
   squad=(await fetchLocal('/teams/data41/'+file+'.json'))?.[slug]
  }
  if(squad&&String(squad.id)!==id)squad=null
  const schedule=d.schedule.filter(([t])=>future(t)),next=schedule[0]
  const roster=box(title('선수단 구성'),note(d.day+' 명단 기준'))
  const roles={keepers:'골키퍼',defenders:'수비수',midfielders:'미드필더',attackers:'공격수'}
  if(squad)for(const [key,label] of Object.entries(roles)){
   const players=squad.roster.filter(r=>r[0]===key)
   const part=node('details')
   part.append(node('summary',label+' · '+players.length+'명'),note(players.map(p=>name(p[2])).join(' · ')))
   roster.append(part)
  }
  for(const [i,[t,coach]] of d.coaches.slice().reverse().entries())roster.append(row(i?'이전 감독':'감독',name(coach)+' · '+t))
  if(d.coaches.length)roster.append(note('감독 이름 옆은 명단에서 처음 확인한 날짜예요.'))
  roster.append(button('부상·징계 명단',()=>go('absent')),button('영입·방출 이력',()=>go('moves')))
  const body=node('div')
  if(next){
   const intro=box(title('다음 경기 · '+date(next[0])+' '+next[0].slice(11)),link(next[2],next[3]))
   if(next[4].length)intro.append(row('최근 맞대결 '+next[4].length+'경기',record(next[4])))
   body.append(intro)
  }
  body.append(group(venues(d),projection(d,id,schedule.find(x=>x[5]))),
   group(lineup(d,squad,next,pulse,id),roster),calendar(schedule))
  host.classList.add('a102')
  host.replaceChildren(body)
  protect(body)
 }
 function swaps(el,r,state){
  const rows=intervals(r)
  if(!rows.length)return
  const chart=node('div')
  const pick=picker('교체 시점',rows.map(({m,side,incoming},i)=>[i,m+'′ '+r.names[side]+' · '+name(incoming)]),i=>{
   const {m,counts,span,incoming,outgoing,side}=rows[i]
   state.choice=[m,side,incoming,outgoing].join('|')
   chart.replaceChildren(row('투입',name(incoming)),row('교체 아웃',name(outgoing)),
    note((m-span)+'~'+(m-1)+'분  →  '+(m+1)+'~'+(m+span)+'분 · 교체 시점과 추가 시간 제외'))
   for(const [j,[a,b]] of counts.entries())chart.append(row(r.names[j],a+'회 → '+b+'회'))
  })
  pick.selectedIndex=Math.max(0,rows.findIndex(s=>[s.m,s.side,s.incoming,s.outgoing].join('|')===state.choice))
  pick.onchange()
  el.append(box(title('교체 전후 슈팅'),pick,chart))
 }
 let current={}
 async function match(host,r,key,fixture){
  if(!host.isConnected)return
  if(current.key!==key)current={key}
  const state=current
  const before=r.state==='pre'
  const lines=node('div')
  const heading=before?'경기 전 관전 포인트':r.state==='in'?'전술과 경기 흐름':'주요 선수와 다음 경기'
  const details=node('details')
  details.append(node('summary',heading),lines)
  details.open=!!state.open
  details.ontoggle=()=>{if(details.isConnected)state.open=details.open}
  host.className='a102'
  if(!before)swaps(lines,r,state)
  if(lines.children.length){
   details.firstChild.textContent='교체 전후 슈팅과 팀 분석'
   host.append(details)
  }
  const data=await load('clubs').catch(()=>({}))
  if(!host.isConnected)return
  const pair=[r.a||fixture?.[1],r.b||fixture?.[2]]
  const clubs=pair.map(k=>data[k]||Object.values(data).find(x=>x.slug===k))
  if(before&&r.h2h?.length)lines.append(row('최근 맞대결 · '+r.names[0]+' 기준',record(r.h2h)))
  const sides=group()
  for(const [i,d] of clubs.entries()){
   const team=box(title(r.names[i]))
   const form=r.form?.[i]
   if(before&&typeof form==='string'&&/^[WDL]+$/.test(form))team.append(row('최근 '+form.length+'경기',[...form].map(x=>({W:'승',D:'무',L:'패'})[x]).join(' ')))
   const prev=d?.shapes.find(([t])=>t<r.t&&t.slice(0,10)!==r.t.slice(0,10))
   const shape=r.l?.[i]?.[0]
   if(prev?.[2])team.append(row(date(prev[0])+' '+ko(prev[1])+'전',prev[2]))
   if(shape)team.append(row('이번 경기 선발',shape))
   if(prev?.[2]&&shape&&shape!==prev[2])team.append(note('직전 확인 경기와 선발 배치가 달라졌어요.'))
   if(!before&&r.complete&&!r.fastSource){
    const star=(r.stats||[]).filter(s=>s[0]===i&&s[4]>0&&valid(s[3])&&s[3]>0).sort((a,b)=>b[3]-a[3])[0]
    if(star)team.append(row('최고 평점',name(star[2])+' '+fmt(star[3],'점',2)))
   }
   const next=d?.schedule.find(([t])=>t>r.t&&future(t))
   if(next&&!before){
    const days=Math.round((Date.parse(next[0].slice(0,10))-Date.parse(r.t.slice(0,10)))/86400000)
    team.append(note('다음 일정 · '+date(next[0])+' '+next[1]+(days>0&&days<=7?' · '+days+'일 간격':'')),link(next[2],next[3]))
   }
   if(d)team.append(link('팀 분석','/teams/'+d.slug+'/?tab=analysis'))
   if(team.children.length>1)sides.append(team)
  }
  if(sides.children.length)lines.append(sides)
  if(lines.children.length){if(!details.isConnected)host.append(details)}
  else host.remove()
 }
 window.ccAnalysis102={club,match}
 const hub=document.querySelector('#analysis102')
 if(hub){
  const start=()=>{if(hub.open&&!hub.dataset.ready){hub.dataset.ready='1';players(document.querySelector('#players102'))}}
  hub.addEventListener('toggle',start)
  if(new URL(location.href).searchParams.has('analysis'))hub.open=true
  start()
 }
})()
