(()=>{'use strict';
function matchReview(game) {
 const r=game.review
 const report=r&&r.date===game.date&&r.opponent===game.opponent?r:null
 const played=!/미출전|결장|명단 제외|미출장|출전 안/.test(game.status)&&/선발|교체 출전|교체 \d|풀타임|^출전|교체 투입/.test(game.status)
 const validUrl=url=>typeof url==='string'&&/^https:\/\/[a-z0-9.-]+\//i.test(url)
 const profile=played&&/^https:\/\/(?:www\.)?fotmob\.com\/(?:[a-z-]+\/)?(?:players|matches)\//i.test(report?.fotmob)?report.fotmob:null
 const rating=profile&&Number.isFinite(report.rating)&&report.rating>0&&report.rating<=10?report.rating:null
 const h=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 const link=(url,text)=>validUrl(url)?`<a href="${h(url)}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`:''
 const summary=report&&validUrl(report.source)&&typeof report.summary==='string'?report.summary:''
 const mark=rating!=null?`<strong class="mr-rating">풋몹 평점 <b>${rating.toFixed(1)}</b> / 10</strong>`:
   `<small>${!played?'평점 대상 외':profile&&report.rating===null?'풋몹 평점 없음':'평점 미확인'}</small>`
 const html=`<section class="mr" aria-label="경기 요약과 평점"><div class="mr-info"><strong>${h(game.status)}</strong>${mark}</div>
 ${summary?'<p>'+h(summary)+'</p>':''}
 <div class="mr-links">${link(game.source,'경기 기록')}${summary&&report.source!==game.source&&report.source!==profile?link(report.source,'요약 출처'):''}${link(profile,'풋몹 기록')}</div></section>`
 return {played,rating,html}
}
if(typeof module==='object'&&module.exports){module.exports={matchReview};return}
window.ccMatchReview=matchReview
let scheduleTV,calendar165,calendarError=false
function fixtureTools(){
 const matchLink=(id,day,key)=>{
  const row=/^\d+$/.test(String(key))&&window.ccLineups?.records()[key]
  if(row&&row.t?.slice(0,10)===day)return window.ccDay?.href(key,row)||'/match/?day='+key
  return '/match/?player='+encodeURIComponent(id)+'&date='+encodeURIComponent(day)
 }
 const h=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 const link=(url,txt)=>/^https:\/\/[a-z0-9.-]+\//i.test(url)?`<a href="${h(url)}" target="_blank" rel="noopener noreferrer">${h(txt)} ↗</a>`:h(txt)
 const kst=t=>new Date(t+32400000).toISOString().slice(0,10)
 const day=(date,now)=>{let wd='일월화수목금토'[new Date(date+'T12:00:00+09:00').getUTCDay()]
 return (date===kst(now)?'오늘 ':date===kst(now+86400000)?'내일 ':'')+(date.slice(0,4)===kst(now).slice(0,4)?'':date.slice(0,4)+'.')+date.slice(5).replace('-','.')+' ('+wd+')'}
 const path=id=>'/players/'+(/^\d+$/.test(id)?'atlas/':'')+id+'/',schedule='/players/schedule/'
 function left(ms){
 if(ms<=0)return '결과 확인 중'
 const n=Math.ceil(ms/60000),d=Math.floor(n/1440),hr=Math.floor(n%1440/60),m=n%60
 return (d?d+'일 ':'')+(hr?hr+'시간 ':'')+(!d&&m?m+'분 ':'')+'후'
 }
 const active=p=>!['out_of_contract','pending'].includes(p.registration?.status)
 const dates=window.ccDates165
 const project=(p,now)=>dates?.project(calendar165,p,now)||{fixtures:p.fixtures||[],waiting:[]}
 const games=(ps,now)=>ps.filter(active).flatMap(p=>project(p,now).fixtures.filter(g=>/^\d{4}-\d\d-\d\dT\d\d:\d\d:00\+09:00$/.test(g.kickoff)&&Number.isFinite(Date.parse(g.kickoff))&&g.opponent&&(g.source||g.event)&&!(p.latest?.date===g.kickoff.slice(0,10)&&p.latest?.opponent===g.opponent)).map(g=>({...g,p,t:Date.parse(g.kickoff),date:g.kickoff.slice(0,10),time:g.kickoff.slice(11,16)}))).sort((a,b)=>a.t-b.t)
 function waiting(list,now){
  const rows=new Map()
  for(const p of list.filter(active))for(const g of project(p,now).waiting){
   const id=g.event.id
   if(!rows.has(id))rows.set(id,{...g,members:[]})
   rows.get(id).members.push(g)
  }
  return [...rows.values()]
 }
 function changes(g){
  const items=g.event?.changes
  if(!items?.length)return ''
  const rows=items.slice().reverse().map(([,before,from,after,to,at])=>
   `<li><time>${h(at.slice(0,10).replaceAll('-','.'))} 변경</time><span>${h(dates.stamp(before,from))} → ${h(dates.stamp(after,to))}</span></li>`)
  return `<details class="fx-history165" data-event="${h(g.event.id)}"><summary>일정 변경 이력${rows.length>1?' · '+rows.length+'건':''}</summary><ol>${rows.join('')}</ol></details>`
 }
 function tentative(g){
  const {id,state,names}=g.event
  const people=g.members.map(x=>`<a href="${path(x.p.id)}">${h(x.p.name)} →</a>`).join(' · ')
  const detail=state!=='cancelled'&&/^\/match\/\?(?:fixture|game)=\d+$/.test(g.event.href)?`<a class="game33" href="${g.event.href}">경기 상세 →</a>`:''
  return `<article class="fx-game fx-wait165" data-fixture="${h(id)}">
   <div class="fx-line"><b>${h(dates.stateText(state))}${state==='pending'?' · 시간 미정':''}</b><small>${h(g.competition)}</small></div>
   ${matchup(...names)}<div class="fx-player"><span>${people}</span>${detail}</div>${changes(g)}</article>`
 }
function combine(matches){
 const grouped=[],byFixture=new Map(),byTeams=new Map()
 for(const match of matches){
  const teams=[match.t,match.competition,...[match.p.club,match.opponent].sort()].join('|')
  const key=/^\d+$/.test(match.key)?match.t+'|'+match.key:null
  let current=byFixture.get(key)||byTeams.get(teams)
  if(!current||key&&current.key&&String(current.key)!==String(match.key)){
   current={...match,members:[]}
   grouped.push(current)
  }
  if(!current.members.some(x=>x.p.id===match.p.id))current.members.push(match)
  if(!current.broadcast&&match.broadcast)current.broadcast=match.broadcast
  if(key){current.key=match.key;byFixture.set(key,current)}
  byTeams.set(teams,current)
 }
 return grouped
}
function participants(g,personal=false){
 return (g.members||[g]).map(x=>`<div class="fx-player">${personal?h(x.p.name):`<a href="${path(x.p.id)}">${h(x.p.name)} →</a>`}<small>${g.members?.length>1?h(x.p.club)+' · ':''}${lineup(x)}</small></div>`).join('')
}
 const namesOf=g=>(g.members||[g]).map(x=>x.p.name).join(' · ')
 function broadcast(b){
 if(!b||!b.url||!b.name)return '국내 중계 미확인'
 const labels={official:'국내 중계',league:'리그 중계사',guide:'예상 중계'}
 return Object.hasOwn(labels,b.type)?labels[b.type]+' · '+link(b.url,b.name):'국내 중계 미확인'
 }
 function verifiedRole(g){
  const side=g.venue==='홈'?0:g.venue==='원정'?1:-1
  const slug=/^\d+$/.test(g.p.id)?'atlas/'+g.p.id:g.p.id
  for(const [id,r] of Object.entries(window.ccLineups?.records()||{})){
   if(!/^\d+$/.test(id)||r.source!=='FotMob'||!r.u?.endsWith('#'+id)||g.key&&String(g.key)!==id||r.t!==g.kickoff.slice(0,16))continue
   const role=r.kr?.find(p=>p[0]===side&&p[4]===slug&&p[3]===g.p.club)?.[5]
   if(role&&!['출전 미확인','명단 대기'].includes(role))return h(role)
  }
 }
 const lineup=g=>verifiedRole(g)||(g.lineup?.url&&['선발','교체 명단','명단 제외'].includes(g.lineup.status)?link(g.lineup.url,g.lineup.status):'출전 미확정')
 const clock=(g,now)=>`<time datetime="${h(g.kickoff)}">${day(g.date,now)} <b>${g.time}</b></time>`
 const versus=g=>h(g.p.club)+' <span>vs</span> '+h(g.opponent)
 function matchup(home,away,score){
  const badge=window.ccMark?.match||window.ccMark
  const side=t=>`<div>${badge?.(t)||''}<strong>${h(t)}</strong></div>`
  return `<div class="duel28">${side(home)}<b>${h(score||'VS')}</b>${side(away)}</div>`
 }
 function stream(b){
  const info=broadcast(b)
  if(info==='국내 중계 미확인')return info
  const target=/쿠팡플레이/.test(b.name)?'https://www.coupangplay.com/':/SPOTV NOW/i.test(b.name)?'https://www.spotvnow.co.kr/football':/Apple TV/i.test(b.name)?'https://tv.apple.com/kr/channel/mls/tvs.sbd.7000':''
  return target?info+' <a class="watch28" href="'+target+'" target="_blank" rel="noopener noreferrer">플랫폼 열기 ↗</a>':info
 }
 function scheduleGames(list,now){
   const ids=new Set(list.filter(active).map(p=>String(p.id)))
   const covered=new Set(),played=[]
   for(const pair of window.ccDay?.shortlist?.().korean||[]){
     const [,r]=pair
     if(r.state==='pre'||!r.t.startsWith(kst(now)))continue
     const members=r.kr.map(p=>p[4].replace(/^atlas\//,'')).filter(id=>ids.has(id))
     if(!members.length)continue
     const t=Date.parse(r.t+':00+09:00')
     for(const id of members)covered.add(id+'|'+t)
     played.push({t,date:r.t.slice(0,10),pair})
   }
   const remaining=games(list,now).filter(g=>!covered.has(g.p.id+'|'+g.t))
   const held=waiting(list,now).filter(g=>!played.some(x=>x.pair[0]===g.event.id))
   return [...combine(remaining),...played,...held].sort((a,b)=>a.date.localeCompare(b.date)||(a.t??Infinity)-(b.t??Infinity))
 }
 function days(list,now,view,date,resultSort){
   const today=kst(now),results=view==='results'
   const dates=results?list.filter(p=>p.latest&&(resultSort==='played'?matchReview(p.latest).played:resultSort==='rating'?matchReview(p.latest).rating!=null:true)).map(p=>p.latest.date):scheduleGames(list,now).filter(g=>inView(g,now,view)).map(g=>g.date)
   const counts=new Map()
   for(const d of dates)counts.set(d,(counts.get(d)||0)+1)
   const visible=new Set([...counts.keys(),...Array.from({length:view==='changes'?0:8},(_,i)=>kst(now+(results?-1:1)*i*86400000))])
   if(date)visible.add(date)
   if(!visible.size)return ''
   const dayList=[...visible].sort()
   if(results)dayList.reverse()
   const label=results?'명':'경기'
   const short=view==='changes'&&dayList.length<=4
   return `${short?'':'<button type="button" aria-label="앞 날짜 보기" data-move="-1">‹</button>'}<div class="strip28">${dayList.map(d=>{
    const wd='일월화수목금토'[new Date(d+'T12:00:00+09:00').getUTCDay()]
    const count=counts.get(d)||0
    return `<button type="button" data-day="${h(d)}" aria-pressed="${view==='today'?d===today:d===date}" aria-label="${h(d)} ${wd}요일 ${count}${label}"><small>${d===today?'오늘':wd}</small><b>${h(d.slice(5).replace('-','.'))}</b><span>${count?count+label:'—'}</span></button>`
   }).join('')}</div>${short?'':'<button type="button" aria-label="뒤 날짜 보기" data-move="1">›</button>'}`
 }

 const opponentKey=name=>String(name||'').trim().replace(/^FC\s+|\s+FC$/gi,'').replace(/\s+/g,'')
 function subscriptionId(g){
  if(g.event)return g.event.id
  const data=scheduleTV?.data,team=data?.players[g.p.id]
  if(!team)return
  const candidates=Object.keys(data.events).filter(id=>{
   const [t,a,b,,state,title]=data.events[id]
   if(state||g.kickoff.slice(0,16)!==t||a!==team&&b!==team)return false
   const side=a&&b?Number(team===b):Number(g.venue==='원정')
   return opponentKey(title.split(' vs ')[1-side])===opponentKey(g.opponent)
  })
  if(candidates.length===1)return candidates[0]
 }
 function viewing(g){
  const tv=window.ccBroadcast
  if(!tv||!g.p)return stream(g.broadcast)
  const path='/watch/?date='+encodeURIComponent(g.date)+'&amp;player='+encodeURIComponent(g.p.id)
  const more=' <a class="watch28" href="'+path+'">중계 일정 보기 →</a>'
  if(!scheduleTV)return stream(g.broadcast)+more
  const {guide,saved}=scheduleTV
  const info=guide.get(subscriptionId(g))
  if(!info)return stream(g.broadcast)+more
  // A profile may still contain yesterday's guess after an explicit correction.
  const details=[tv.description(info),info.type==='official'&&!info.access&&tv.labels.feeUnknown,info.notice].filter(Boolean).join(' · ')
  const target=info.direct||info.channel?info.target:info.bulletin||info.source
  const label=info.direct||info.channel?details+' · '+tv.actionLabel(info).replace(' ↗',''):details
  return (saved?'저장된 편성 · ':'')+(target?link(target,label):h(label))+more
 }
 function card(g,now,personal=false){
 if(g.event?.state)return tentative(g)
 const future=g.t>now
 const route=/^\/match\/\?(?:game|day|fixture)=\d+$/.test(g.event?.href)?g.event.href:matchLink(g.p.id,g.date,g.key)
 const source=[g.source?link(g.source,'경기 출처'):'',g.checked?h(g.checked.replaceAll('-','.'))+' 확인':''].filter(Boolean).join(' · ')
 return `<article class="fx-game"><div class="fx-line">${clock(g,now)}<b class="fx-left">${left(g.t-now)}</b></div>
 ${personal?participants(g,true)+'<div class="fx-match">'+versus(g)+'</div>':(g.venue==='원정'?matchup(g.opponent,g.p.club):matchup(g.p.club,g.opponent))}
 <div class="fx-muted"><a class="game33" href="${route}">경기 상세 →</a> · ${h(g.competition)} · ${h(g.venue)}</div>
 ${personal?'':participants(g)}
 <div class="fx-tv">${personal?broadcast(g.broadcast):viewing(g)}</div>
 <div class="fx-line fx-foot"><span>${source}</span>${future?`<button type="button" data-ics="${g.p.id}-${g.t}" aria-label="${h(namesOf(g))} ${g.date} 경기 캘린더에 추가">+ 캘린더</button>`:''}</div>${changes(g)}</article>`
 }
 function individual(p,now){
 if(!active(p))return `<p class="fx-note">직전 소속팀 · ${h(p.club)}</p>`
 let a=games([p],now),up=a.find(g=>g.t>now),pending=a.filter(g=>g.t<=now&&g.t>=now-24*3600000).pop()
 const holds=waiting([p],now).map(g=>`<a href="${schedule}?player=${p.id}&amp;view=changes&amp;date=${g.date}"><time datetime="${g.date}">${g.date.slice(5).replace('-','.')}</time> <strong>${h(g.opponent)}전</strong><span>${h(dates.stateText(g.event.state))} ›</span></a>`).join('')
 if(!window.ccLineups&&a.some(g=>g.t-now<=7200000&&g.t-now>=-86400000)&&!document.querySelector('script[src^="/pulse/lineups.js"]')){
  const script=document.createElement('script')
  script.src='/pulse/lineups.js?v=154'
  script.onerror=()=>script.remove()
  document.head.append(script)
 }
 let body=pending?`<div class="fx-note">${clock(pending,now)} · ${h(pending.opponent)}전 ${link(pending.source,'결과 확인 중')}</div>`:''
 if(pending&&verifiedRole(pending))body=`<div class="fx-note">${clock(pending,now)} · ${h(pending.opponent)}전 ${verifiedRole(pending)} · <a href="${matchLink(p.id,pending.date,pending.key)}">경기 상세 →</a></div>`
 return `<section class="fx fx-person"><div class="fx-head"><h2>다음 경기 <small>한국시간</small></h2><a href="${schedule}?player=${p.id}">전체 일정 →</a></div>${body}${up?card(up,now,true):holds?'':'<p class="fx-note">다음 경기 일정이 확인되면 이곳에 표시합니다.</p>'}${holds?'<div class="fx-dates165">'+holds+'</div>':''}</section>`
 }
 function home(ps,now,saved=[]){
 const fav=!!saved.length,group=fav?saved:ps,target=schedule+(fav?'?player=saved':'')
 const matches=combine(games(group)).filter(x=>x.t>now-4*3600000)
 const g=matches[0],short=x=>x.date.slice(5).replace('-','.'),detail=x=>x.members.length===1?schedule+'?player='+x.p.id:target
 const caption=(s,href,cta='전체 보기')=>`<div class="cc-cap"><h2>${s}</h2><a href="${href}">${cta} ↗</a></div>`
 const hero=g?`<div class="cc-poster"><div class="cc-eyebrow">${g.t>now?'NEXT MATCH':'MATCH DAY'} <b class="fx-left">${left(g.t-now)}</b></div>
 <div class="cc-name">${g.members.map(m=>`<a href="${path(m.p.id)}">${h(m.p.name)}</a>`).join(' · ')}</div>
 <div class="cc-versus">${versus(g)}</div>
 <div class="cc-time">${clock(g,now)} · 한국시간</div>
 <div class="cc-meta">${h(g.competition)} · ${h(g.venue)}<br>${broadcast(g.broadcast)} · ${g.members.map(m=>(g.members.length>1?h(m.p.name)+' ':'')+lineup(m)).join(' / ')}</div>
 <a class="cc-cta" href="${detail(g)}">경기 정보 보기 <span>↗</span></a></div>`:`<div class="cc-poster"><div class="cc-eyebrow">MATCH DAY</div><div class="cc-name">해외파 경기</div><div class="cc-versus">다음 일정 확인 중</div><a class="cc-cta" href="/players/reviews/${fav?'?filter=saved':''}">최근 경기 리뷰 ↗</a></div>`
 const next=matches.slice(1,4).map(x=>`<a class="cc-event" href="${detail(x)}"><time datetime="${h(x.kickoff)}">${short(x)}<b>${x.time}</b></time><span><strong>${h(namesOf(x))}</strong><small>${h(x.opponent)}전 · ${h(x.venue)}</small></span><i>›</i></a>`).join('')
 const ga=p=>p.goals+p.assists
 const ranking=ps.slice().sort((a,b)=>ga(b)-ga(a)||a.name.localeCompare(b.name,'ko'))
 const rank=ranking.slice(0,5).map(p=>`<a class="cc-row" href="${path(p.id)}"><em>${ranking.findIndex(x=>ga(x)===ga(p))+1}</em><strong>${h(p.name)}</strong><small>${h(p.club)}</small><span>${p.goals}골 ${p.assists}도움</span><b>${ga(p)}</b></a>`).join('')
 const points=p=>{const m=p.form?.games?.[0];return m&&m.date===p.latest.date&&m.opponent===p.latest.opponent?(m.goals||0)+(m.assists||0):0}
 const recent=group.filter(p=>p.latest?.date).sort((a,b)=>b.latest.date.localeCompare(a.latest.date)||points(b)-points(a)||Number(/선발|교체 \d/.test(b.latest.status))-Number(/선발|교체 \d/.test(a.latest.status))).slice(0,3)
 const reviews=recent.map(p=>{
  const l=p.latest,r=l.review,verified=r&&r.date===l.date&&r.opponent===l.opponent&&/^https:\/\//.test(r.source)
  return `<a class="cc-review" data-kick="${h(l.date)}" data-roster="${h(p.id)}" href="/players/reviews/?player=${p.id}"><div><strong>${h(p.name)}</strong><span>${h(l.status)}</span><small>${h(short(l))}</small></div><div class="cc-result">${h(p.club)} <b>${h(l.score)}</b> ${h(l.opponent)}</div>${verified&&r.summary?`<div class="cc-blurb">${h(r.summary)}</div>`:''}</a>`
 }).join('')
 return `<div class="cc-grid"><div>${hero}</div><div class="cc-pane cc-queue">
 ${caption(fav?'관심 선수 일정':'해외파 일정',target)}
 ${next||'<div class="cc-empty">추가 일정을 확인하고 있어요.</div>'}
 <div class="cc-save"><a href="/players/korean/?edit=1">${fav?'★ 관심 선수 편집 · '+saved.length+'명':'☆ 관심 선수 선택'}</a><a href="${fav?'/players/korean/?saved=1':'/players/schedule/?view=results'}">${fav?'기록·소식':'결과·평점'} →</a></div></div></div>
 <div class="cc-grid cc-data"><div class="cc-pane">${caption(fav?'관심 선수 활약':'최근 경기 활약','/players/reviews/'+(fav?'?filter=saved':''),'경기 리뷰')}${reviews||'<div class="cc-empty">결과 확인 중</div>'}</div>
 <div class="cc-pane">${caption('공격포인트 순위','/players/korean/')}<div class="cc-legend">소속팀 정규리그 · MLS와 유럽은 시즌 기간이 다릅니다</div>${rank}<a class="cc-compare" href="/players/compare/">선수 기록 비교 <span>↗</span></a></div></div>`
}
 function inView(g,now,mode){
  if(mode==='changes')return !!g.event?.state||g.t>now&&!!g.event?.changes?.length
  return g.event?.state?g.date>=kst(now):g.t>now-86400000
 }
 function catalogue(ps,now,player,mode,saved=[],order="recent",dateFilter=""){
 const list=player==='saved'?saved:ps.filter(p=>!player||p.id===player)
 if(player==='saved'&&!list.length)return '<a class="fx-note" href="/players/korean/?edit=1">관심 선수를 선택하면 이곳에서 일정과 결과를 모아 볼 수 있어요. 선수 선택 →</a>'
 if(mode==='results'){
 const items=list.filter(p=>p.latest&&(!dateFilter||p.latest.date===dateFilter)).map(p=>({p,l:p.latest,review:matchReview(p.latest)}))
 const shown=items.filter(x=>order==='played'?x.review.played:order==='rating'?x.review.rating!=null:true)
 shown.sort((a,b)=>(order==='rating'?b.review.rating-a.review.rating:0)||b.l.date.localeCompare(a.l.date)||a.p.name.localeCompare(b.p.name,'ko'))
 const hint=`<p class="fx-hint" role="status">선수별 최근 한 경기 · ${shown.length}명 · 소속팀 점수 먼저</p>`
 if(!shown.length)return hint+'<p class="fx-note">'+(order==='rating'?'최근 경기에 확인된 풋몹 평점이 없어요.':order==='played'?'최근 경기에 출전한 선수가 없어요.':'등록된 경기 결과가 없어요.')+'</p>'
 return hint+shown.map(({p,l,review})=>`<article class="fx-game" data-kick="${h(l.date)}" data-roster="${h(p.id)}"><div class="fx-line"><a href="${path(p.id)}#last-game">${h(p.name)} →</a><small>${day(l.date,now)} · ${h(l.competition||p.league)}</small></div>${matchup(p.club,l.opponent,l.score)}<a class="game33" href="${matchLink(p.id,l.date,l.key)}">경기 상세 →</a>${review.html}<div class="fm-go"><small>소속팀 공식전</small><a class="fm-link" href="${path(p.id)}#form" aria-label="${h(p.name)} 최근 5경기 기록">최근 5경기 · 평점 추이 →</a></div></article>`).join('')
 }
 if(list.length===1&&!active(list[0])){
  const p=list[0]
  return `<a href="${path(p.id)}" class="fx-note">${h(p.name)} · ${h(p.registration.label||'소속팀 확인 중')}<br>최근 기록 보기 →</a>`
 }
 const all=scheduleGames(list,now),selected=all.filter(g=>mode==='today'?g.date===kst(now):inView(g,now,mode)&&(!dateFilter||g.date===dateFilter))
 let result='',date=''
 for(let g of selected){if(g.date!==date){result+=`<h2>${day(g.date,now)}</h2>`;date=g.date}result+=g.pair?'<div class="day38">'+window.ccDay.card(g.pair).outerHTML+'</div>':card(g,now)}
 if(!result){
 if(dateFilter){
  const moved=all.filter(g=>g.event?.changes?.some(x=>x[1].slice(0,10)===dateFilter)&&g.date!==dateFilter)
  if(moved.length)return '<h2>일정이 변경된 경기</h2>'+moved.map(g=>'<h2>'+day(g.date,now)+'</h2>'+card(g,now)).join('')
  return '<p class="fx-note">'+h(dateFilter.replaceAll('-','.'))+'에 등록된 경기가 없어요.</p>'
 }
 if(mode==='changes')return '<p class="fx-note" role="status">'+(calendar165?'현재 잠정 일정이나 변경된 경기가 없어요.':calendarError?'변경 내역을 불러오지 못했어요. 잠시 후 다시 확인해 주세요.':'일정 변경 내역을 불러오고 있어요.')+'</p>'
 let next=all.find(x=>x.t>now)
 result=`<p class="fx-note">${mode==='today'?'오늘 남아 있는 일정이 없어요.':'새 일정을 확인하고 있어요.'}</p>`+(next?'<h2>가장 가까운 경기</h2>'+card(next,now):'')
 }
 return result
 }
 function calendar(g,now){
 const utc=t=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z')
 const esc=s=>String(s).replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&')
 const fold=s=>{let out='',bytes=0;for(const c of s){const n=c.codePointAt(0),length=n<128?1:n<2048?2:n<65536?3:4;if(bytes+length>74){out+='\r\n ';bytes=1}bytes+=length;out+=c}return out}
 let lead=60
 try{const n=Number(localStorage.getItem('cc.leadMinutes'));if([10,30,60].includes(n))lead=n}catch{}
 const event=subscriptionId(g)||g.key
 const uid=/^[a-z0-9-]+$/i.test(event||'')?'match-'+event:g.p.id+'-'+g.t
 const title=g.venue==='원정'?g.opponent+' vs '+g.p.club:g.p.club+' vs '+g.opponent
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Chukguchanggo//Fixtures//KO','BEGIN:VEVENT',`UID:${uid}@chukguchanggo.com`,'DTSTAMP:'+utc(now),'SEQUENCE:'+(Number.isInteger(g.event?.sequence)?g.event.sequence:0),'STATUS:CONFIRMED','DTSTART:'+utc(g.t),'DURATION:PT2H','SUMMARY:'+esc(`${namesOf(g)} · ${title}`),'DESCRIPTION:'+esc(g.competition+' · 소속팀 경기 일정. 출전 여부와 변경 사항은 경기 전 확인하세요.'),'URL:https://chukguchanggo.com'+schedule+'?player='+g.p.id,'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT'+lead+'M','DESCRIPTION:경기 시작 전 알림','END:VALARM','END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n')
 }
 return {home,individual,catalogue,games,combine,calendar,days}
}
(function initFixtures(){
 const tools=fixtureTools(),home=document.querySelector('#sg-home #focus24'),board=home?null:document.querySelector('section.fx #fixture-catalogue'),picker=document.querySelector('#fx-pick'),tabs=document.querySelectorAll('[data-fx-view]'),notice=document.querySelector('#fx-error'),root=document.querySelector('#results[data-id]')
 if(!home&&!board&&!root)return
 let retry68,refreshing=false
 if(board){
  window.ccReturn66?.bind(()=>({}))
  retry68=document.createElement('button')
  retry68.type='button';retry68.className='retry68';retry68.hidden=true;retry68.textContent='일정 다시 불러오기'
  notice?.after(retry68)
  retry68.onclick=()=>{if(!refreshing){loaded=0;tick()}}
  window.addEventListener('online',()=>{if(!retry68.hidden)tick()})
 }
 let ps=[],loaded=0,last='',sig='',view='all',player='',order='recent'
 const rail=document.getElementById('fx-dates')
 let dateFilter='',railHTML=''
 const resultOrder=document.getElementById('result-order')
 const track=(name,params)=>{if(typeof window.gtag==='function')window.gtag('event',name,params)}
 function read(){
 const q=new URLSearchParams(location.search)
 view=['today','results','changes'].includes(q.get('view'))?q.get('view'):'all'
 player=Array.from(picker.options).some(o=>o.value===q.get('player'))?q.get('player'):''
 dateFilter=view!=='today'&&/^\d{4}-\d\d-\d\d$/.test(q.get('date'))&&Number.isFinite(Date.parse(q.get('date')))?q.get('date'):''
 picker.value=player
 if(resultOrder){
   order=['rating','played'].includes(q.get('sort'))?q.get('sort'):'recent'
   resultOrder.value=order
   resultOrder.parentElement.hidden=view!=='results'
 }
 for(let tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.fxView===view?'true':'false')
 }
 function paint(){
 if(home||!ps.length)return
 const now=Date.now(),slot=board||document.getElementById('fx-slot')
 if(!slot)return
 const id=root?.dataset.id,p=ps.find(x=>x.id===id)
 if(!board&&!home&&!p)return
 const saved=window.ccFavorites?.chosen(ps)||[]
 if(rail){
   const group=player==='saved'?saved:ps.filter(x=>!player||x.id===player)
   const html=tools.days(group,now,view,dateFilter,order)
   if(railHTML!==html){
     const pos=rail.querySelector('.strip28')?.scrollLeft||0,active=rail.contains(document.activeElement)
     rail.innerHTML=railHTML=html
     const strip=rail.querySelector('.strip28'),button=strip.querySelector('[aria-pressed=true]')
     if(strip)strip.scrollLeft=button?button.offsetLeft-(strip.clientWidth-button.offsetWidth)/2:pos
     if(active)button?.focus({preventScroll:true})
   }
 }
 const html=board?tools.catalogue(ps,now,player,view,saved,order,dateFilter):tools.individual(p,now)
 if(html===sig&&slot.childElementCount)return
 const tmp=document.createElement('template');tmp.innerHTML=html
 const labels=Array.from(tmp.content.querySelectorAll('.fx-left'))
 const current=Array.from(slot.querySelectorAll('.fx-left'))
 if(labels.length&&current.length===labels.length&&html.replace(/<b class="fx-left">[^<]+<\/b>/g,'')===sig.replace(/<b class="fx-left">[^<]+<\/b>/g,'')&&current.every((e,i)=>e.textContent.endsWith('후')===labels[i].textContent.endsWith('후'))){
 current.forEach((e,i)=>e.textContent=labels[i].textContent)
 }else{
  const opened=new Set([...slot.querySelectorAll('.fx-history165[open]')].map(n=>n.dataset.event))
  const focused=document.activeElement?.closest?.('.fx-history165')?.dataset.event
  let next
  for(const el of tmp.content.querySelectorAll('.fx-history165')){
   if(opened.has(el.dataset.event))el.open=true
   if(focused===el.dataset.event)next=el.querySelector('summary')
  }
  slot.replaceChildren(tmp.content)
  next?.focus({preventScroll:true})
 }
 sig=html
 }
 if(home||board)document.addEventListener('cc-favorites',paint)
 if(board)document.addEventListener('cc-day',paint)
 if(board&&picker){
 read()
 const change=()=>{const q=new URLSearchParams();if(dateFilter)q.set('date',dateFilter);if(player)q.set('player',player);if(view!=='all')q.set('view',view);if(view==='results'&&order!=='recent')q.set('sort',order)
 history.pushState(null,'',location.pathname+(q.size?'?'+q:''));read();paint();track('schedule_filter',{player_id:player||'all',schedule_view:view,result_order:order})}
 if(resultOrder)resultOrder.onchange=()=>{order=resultOrder.value;change()}
 picker.onchange=()=>{player=picker.value;dateFilter='';change()}
 rail?.addEventListener('click',event=>{
  const btn=event.target.closest('button')
  if(!btn)return
  if(btn.dataset.move){
   const strip=rail.querySelector('.strip28')
   strip.scrollBy({left:Number(btn.dataset.move)*strip.clientWidth*.82,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
   return
  }
  if(view==='today')view='all'
  dateFilter=btn.dataset.day===dateFilter?'':btn.dataset.day
  change()
 })
 for(const el of tabs)el.onclick=()=>{if(view!==el.dataset.fxView||dateFilter){dateFilter='';view=el.dataset.fxView;change()}}
 window.addEventListener('popstate',()=>{read();paint()})
 }
 document.addEventListener('click',e=>{
 let a=e.target.closest('#fx-home a, .fx a, a[href^="/players/schedule/"]')
 if(a)track(a.closest('.cc-row')?'home_rank_click':a.closest('.cc-review')?'home_review_click':a.closest('.cc-compare')?'home_compare_click':'schedule_link',{link_url:a.pathname,placement:home?'home':board?'schedule':'player'})
 const btn=e.target.closest('[data-ics]')
 if(!btn)return
 const g=tools.combine(tools.games(ps)).find(g=>g.members.some(x=>x.p.id+'-'+x.t===btn.dataset.ics))
 const now=Date.now()
 if(!g||g.t<=now){paint();return}
 const url=URL.createObjectURL(new Blob([tools.calendar(g,now)],{type:'text/calendar;charset=utf-8'}))
 const dl=document.createElement('a');dl.href=url;dl.download=g.p.id+'-'+g.date+'.ics';document.body.appendChild(dl);dl.click();dl.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
 track('schedule_calendar',{player_id:g.p.id,match_date:g.date})
 })
 if(root){
  document.addEventListener('cc-players',e=>{ps=e.detail;paint()})
  document.addEventListener('cc-day',paint)
 }
 let tvChecked=0,checking=false
 async function checkGuide(){
  const tv=window.ccBroadcast
  if(home||checking||Date.now()-tvChecked<(board&&tv?tv.refreshDelay(scheduleTV?.data):60000))return
  checking=true
  tvChecked=Date.now()
  try{
   if(board&&tv){
    const data=await tv.json('/teams/data41/subscriptions/index.json')
    if(!data?.events||!data.players)throw Error('calendar')
    calendar165=data
    paint()
    scheduleTV={data,...await tv.load(data)}
   }else calendar165=await window.ccDates165?.load()
  }catch{
   if(scheduleTV)scheduleTV.saved=true
   if(!calendar165)calendar165=await window.ccDates165?.load()
   tvChecked=0
  }finally{checking=false;calendarError=!calendar165}
  paint()
 }
 async function tick(){
 if(document.hidden)return
 paint()
 checkGuide()
 if(root||refreshing||Date.now()-loaded<60000)return
 refreshing=true
 if(board){
  board.setAttribute('aria-busy','true')
  retry68.disabled=true
  if(!retry68.hidden)retry68.textContent='다시 불러오는 중…'
 }
 loaded=Date.now()
 try{
 const more=board?(window.ccExtraPlayers40?window.ccExtraPlayers40(true):new Promise(resolve=>document.addEventListener('DOMContentLoaded',()=>resolve(window.ccExtraPlayers40?.(true)||[]),{once:true}))):null
 const stored=home&&window.ccData55 ? await ccData55.roster() : null
 const res=stored?null:await fetch('/players/overseas.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)})
 if(!stored&&!res.ok)throw Error()
 const raw=stored?.raw||await res.text()
 const warning=document.getElementById('roster-warning55')
 if(warning){
   warning.hidden=!stored?.cached
   if(stored?.cached)warning.textContent='선수 기록 갱신 지연 · '+ccData55.clock(stored.at)+' 저장본'
 }
 const extra=(await more)||[]
 const revision=raw+JSON.stringify(extra)
 if(revision!==last){
 const items=JSON.parse(raw).players
 if(!Array.isArray(items)||!items.length||new Set(items.map(p=>p.id)).size!==items.length||!items.every(p=>/^[a-z-]+$/.test(p.id)&&Array.isArray(p.fixtures)&&[p.goals,p.assists].every(n=>Number.isInteger(n)&&n>=0)))throw Error()
 for(const a of extra){
  const p={...a,club:a.clubKo||a.club,league:a.league||'소속팀 경기'}
  const game=a.form?.games?.[0]
  if(game){
   const key=game.source?.split('/').pop()
   const status=game.status==='벤치'?'벤치 · 미출전':game.status==='교체'?'교체 출전':game.status
   const stats=[game.minutes!=null?game.minutes+'분':'',game.goals?game.goals+'골':'',game.assists?game.assists+'도움':'']
   p.latest={...game,key:game.key||key,status:['선발','교체','출전'].includes(game.status)?[status,...stats].filter(Boolean).join(' · '):status,review:{...game,fotmob:p.form.source}}
  }
  items.push(p)
 }
 if(picker){
 const target=player||new URLSearchParams(location.search).get('player')
 if(board&&/^\d+$/.test(target)&&!extra.length)throw Error('player coverage')
 picker.replaceChildren(new Option('모든 선수',''),new Option('★ 관심 선수','saved'),...items.slice().sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(p=>new Option(p.name,p.id)))
 picker.value=player=target==='saved'||items.some(p=>p.id===target)?target:''
 }
 ps=items;paint();last=revision
 if(board)window.ccReturn66?.ready()
 if(home)document.dispatchEvent(new CustomEvent('cc-home-players',{detail:items}))
 }else if(home&&ps.length){
  // The extended roster can change even when the main roster is identical.
  document.dispatchEvent(new CustomEvent('cc-home-roster-check',{detail:ps}))
 }
 if(notice)notice.hidden=true
 if(retry68)retry68.hidden=true
 }catch{
 loaded=0
 const offline=document.getElementById('roster-warning55')
 if(offline){offline.hidden=false;offline.textContent=ps.length?'선수 기록 갱신 지연 · 이전 자료 표시 중':'선수 기록에 연결하지 못했어요. 잠시 후 다시 시도합니다.'}
 if(notice){
  notice.textContent=ps.length?'일정 갱신이 늦어 이전 자료를 표시합니다.':'일정을 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.'
  notice.hidden=false
 }
 if(retry68)retry68.hidden=false
 if(board&&!ps.length)board.innerHTML='<a class="fx-note" href="/players/korean/">선수별 기록과 최근 소식 보기 →</a>'
 }finally{
  refreshing=false
  if(board){
   board.setAttribute('aria-busy','false')
   retry68.disabled=false;retry68.textContent='일정 다시 불러오기'
  }
 }
 }
 document.addEventListener('visibilitychange',tick);window.addEventListener('pageshow',tick);setInterval(tick,30000);tick()
})();})();
