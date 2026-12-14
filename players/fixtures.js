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
window.ccMatchReview=matchReview
function fixtureTools(){
 const h=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 const link=(url,txt)=>/^https:\/\/[a-z0-9.-]+\//i.test(url)?`<a href="${h(url)}" target="_blank" rel="noopener noreferrer">${h(txt)} ↗</a>`:h(txt)
 const kst=t=>new Date(t+32400000).toISOString().slice(0,10)
 const day=(date,now)=>{let wd='일월화수목금토'[new Date(date+'T12:00:00+09:00').getUTCDay()]
 return (date===kst(now)?'오늘 ':date===kst(now+86400000)?'내일 ':'')+(date.slice(0,4)===kst(now).slice(0,4)?'':date.slice(0,4)+'.')+date.slice(5).replace('-','.')+' ('+wd+')'}
 const path=id=>'/players/'+id+'/',schedule='/players/schedule/'
 function left(ms){
 if(ms<=0)return '결과 확인 중'
 const n=Math.ceil(ms/60000),d=Math.floor(n/1440),hr=Math.floor(n%1440/60),m=n%60
 return (d?d+'일 ':'')+(hr?hr+'시간 ':'')+(!d&&m?m+'분 ':'')+'후'
 }
 const games=ps=>ps.flatMap(p=>(p.fixtures||[]).filter(g=>/^\d{4}-\d\d-\d\dT\d\d:\d\d:00\+09:00$/.test(g.kickoff)&&Number.isFinite(Date.parse(g.kickoff))&&g.opponent&&g.source&&!(p.latest?.date===g.kickoff.slice(0,10)&&p.latest?.opponent===g.opponent)).map(g=>({...g,p,t:Date.parse(g.kickoff),date:g.kickoff.slice(0,10),time:g.kickoff.slice(11,16)}))).sort((a,b)=>a.t-b.t)
function combine(matches){
 const grouped=new Map()
 for(const match of matches){
 const key=[match.t,match.competition,...[match.p.club,match.opponent].sort()].join('|')
 const current=grouped.get(key)
 if(current){current.members.push(match);if(!current.broadcast&&match.broadcast)current.broadcast=match.broadcast}
 else grouped.set(key,{...match,members:[match]})
 }
 return Array.from(grouped.values())
}
function leaders(ps){
 const points=p=>p.goals+p.assists
 const first=ps.slice().sort((a,b)=>points(b)-points(a)||a.name.localeCompare(b.name,'ko'))
 let score=-1,rank=0
 const lines=first.map((p,i)=>{
 if(points(p)!==score){rank=i+1;score=points(p)}
 if(rank>3||score===0)return ''
 return `<a href="${path(p.id)}"><span>${rank}위</span> ${h(p.name)} <b>${score}</b></a>`
 }).join('')
 return `<div class="fx-ranks"><section class="fx-rank-nav" aria-label="해외파 선수 기록"><a class="fx-rank-title" href="/players/korean/">해외파 공격포인트 순위 →</a><a href="/players/compare/">선수 비교 →</a></section><div>${lines}</div></div>`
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
 const lineup=g=>g.lineup?.url&&['선발','교체 명단','명단 제외'].includes(g.lineup.status)?link(g.lineup.url,g.lineup.status):'출전 미확정'
 const clock=(g,now)=>`<time datetime="${h(g.kickoff)}">${day(g.date,now)} <b>${g.time}</b></time>`
 const versus=g=>h(g.p.club)+' <span>vs</span> '+h(g.opponent)
 function card(g,now,personal=false){
 const future=g.t>now
 return `<article class="fx-game"><div class="fx-line">${clock(g,now)}<b class="fx-left">${left(g.t-now)}</b></div>
 ${participants(g,personal)}
 <div class="fx-match">${versus(g)}</div>
 <div class="fx-muted">${h(g.competition)} · ${h(g.venue)}</div>
 <div class="fx-tv">${broadcast(g.broadcast)}</div>
 <div class="fx-line fx-foot"><span>${link(g.source,'경기 출처')} · ${h(g.checked?.replaceAll('-','.'))} 확인</span>${future?`<button type="button" data-ics="${g.p.id}-${g.t}" aria-label="${h(namesOf(g))} ${g.date} 경기 캘린더에 추가">+ 캘린더</button>`:''}</div></article>`
 }
 function individual(p,now){
 let a=games([p]),up=a.find(g=>g.t>now),pending=a.filter(g=>g.t<=now&&g.t>=now-24*3600000).pop()
 let body=pending?`<div class="fx-note">${clock(pending,now)} · ${h(pending.opponent)}전 ${link(pending.source,'결과 확인 중')}</div>`:''
 return `<section class="fx fx-person"><div class="fx-head"><h2>다음 경기 <small>한국시간</small></h2><a href="${schedule}?player=${p.id}">전체 일정 →</a></div>${body}${up?card(up,now,true):'<p class="fx-note">다음 경기 일정이 확인되면 이곳에 표시합니다.</p>'}</section>`
 }
 function home(ps,now,saved=[]){
 const personal=saved.length>0
 const target=schedule+(personal?'?player=saved':'')
 const results=target+(personal?'&amp;':'?')+'view=results'
 const selection=personal?saved:ps
 const latest=personal?saved.flatMap(p=>(p.news||[]).map(n=>({...n,p}))).sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0]:null
 const story=latest?`<a class="cc-fav-story" href="${path(latest.p.id)}#news"><b>${h(latest.p.name)} · ${h(latest.date.slice(5).replace('-','.'))}</b><span>${h(latest.title)}</span><i>→</i></a>`:''
 const a=combine(games(selection)),next=a.filter(g=>g.t>now),pending=a.filter(g=>g.t<=now&&g.t>now-4*3600000),g=pending[0]||next[0]
 const header=`<div class="fx-head"><h2>${personal?'관심 선수 경기':'오늘의 코리안리거'} <small>한국시간</small></h2><a href="${target}">일정·결과 →</a></div>
 <div class="cc-fav-home"><a href="/players/korean/?edit=1">${personal?'★ 관심 선수 편집 · '+saved.length+'명':'☆ 관심 선수 선택'}</a>${personal?'<a href="/players/korean/?saved=1">기록·소식 모아보기 →</a>':'<span>내 선수의 일정과 소식을 홈에서</span>'}</div>`
 if(!g)return header+`<a class="fx-note" href="${results}">다음 일정 확인 중 · 최근 경기 결과 보기 →</a>${story}${leaders(ps)}`
 let more=pending.concat(next).filter(x=>x!==g).slice(0,2)
 return header+`<div class="fx-board"><div class="fx-main"><div class="fx-line">${clock(g,now)}<b class="fx-left">${left(g.t-now)}</b></div>
 ${participants(g)}
 <div class="fx-match">${versus(g)}</div>
 <div class="fx-tv">${h(g.competition)} · ${h(g.venue)}　${broadcast(g.broadcast)}</div></div>
 <div class="fx-after">${more.map(x=>`<a href="${x.members.length>1?target:schedule+'?player='+x.p.id}"><strong>${h(namesOf(x))}</strong>${clock(x,now)}<small>${h(x.opponent)}전 · ${h(x.venue)}</small></a>`).join('')}<a class="fx-recent" href="/players/reviews/${personal?'?filter=saved':''}">경기 리뷰·분석 <span>→</span></a></div></div>${story}${leaders(ps)}`
 }
 function catalogue(ps,now,player,mode,saved=[],order="recent"){
 const list=player==='saved'?saved:ps.filter(p=>!player||p.id===player)
 if(player==='saved'&&!list.length)return '<a class="fx-note" href="/players/korean/?edit=1">관심 선수를 선택하면 이곳에서 일정과 결과를 모아 볼 수 있어요. 선수 선택 →</a>'
 if(mode==='results'){
 const items=list.filter(p=>p.latest).map(p=>({p,l:p.latest,review:matchReview(p.latest)}))
 const shown=items.filter(x=>order==='played'?x.review.played:order==='rating'?x.review.rating!=null:true)
 shown.sort((a,b)=>(order==='rating'?b.review.rating-a.review.rating:0)||b.l.date.localeCompare(a.l.date)||a.p.name.localeCompare(b.p.name,'ko'))
 const hint=`<p class="fx-hint" role="status">선수별 최근 한 경기 · ${shown.length}명 · 소속팀 점수 먼저</p>`
 if(!shown.length)return hint+'<p class="fx-note">'+(order==='rating'?'최근 경기에 확인된 풋몹 평점이 없어요.':order==='played'?'최근 경기에 출전한 선수가 없어요.':'등록된 경기 결과가 없어요.')+'</p>'
 return hint+shown.map(({p,l,review})=>`<article class="fx-game"><div class="fx-line"><a href="${path(p.id)}#last-game">${h(p.name)} →</a><small>${day(l.date,now)} · ${h(l.competition||p.league)}</small></div><div class="fx-match">${h(p.club)} <b>${h(l.score)}</b> ${h(l.opponent)}</div>${review.html}<div class="fm-go"><small>소속팀 공식전</small><a class="fm-link" href="${path(p.id)}#form" aria-label="${h(p.name)} 최근 5경기 기록">최근 5경기 · 평점 추이 →</a></div></article>`).join('')
 }
 const all=combine(games(list)),selected=all.filter(g=>mode==='today'?g.date===kst(now):g.t>now-86400000)
 let result='',date=''
 for(let g of selected){if(g.date!==date){result+=`<h2>${day(g.date,now)}</h2>`;date=g.date}result+=card(g,now)}
 if(!result){
 let next=all.find(x=>x.t>now)
 result=`<p class="fx-note">${mode==='today'?'오늘 남아 있는 일정이 없어요.':'새 일정을 확인하고 있어요.'}</p>`+(next?'<h2>가장 가까운 경기</h2>'+card(next,now):'')
 }
 return result
 }
 function calendar(g,now){
 const utc=t=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z')
 const esc=s=>String(s).replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&')
 const fold=s=>{let out='',bytes=0;for(const c of s){const n=c.codePointAt(0),length=n<128?1:n<2048?2:n<65536?3:4;if(bytes+length>74){out+='\r\n ';bytes=1}bytes+=length;out+=c}return out}
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Chukguchanggo//Fixtures//KO','BEGIN:VEVENT',`UID:${g.p.id}-${g.t}@chukguchanggo.com`,'DTSTAMP:'+utc(now),'DTSTART:'+utc(g.t),'DURATION:PT2H','SUMMARY:'+esc(`${namesOf(g)} · ${g.p.club} vs ${g.opponent}`),'DESCRIPTION:'+esc(g.competition+' · 소속팀 경기 일정. 출전 여부와 변경 사항은 경기 전 확인하세요.'),'URL:https://chukguchanggo.com'+schedule+'?player='+g.p.id,'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n')
 }
 return {home,individual,catalogue,games,combine,calendar}
}
(function initFixtures(){
 const tools=fixtureTools(),home=document.querySelector('#fx-home'),board=home?null:document.querySelector('section.fx #fixture-catalogue'),picker=document.querySelector('#fx-pick'),tabs=document.querySelectorAll('[data-fx-view]'),notice=document.querySelector('#fx-error'),root=document.querySelector('#results[data-id]')
 if(!home&&!board&&!root)return
 let ps=[],loaded=0,last='',sig='',view='all',player='',order='recent'
 const resultOrder=document.getElementById('result-order')
 const track=(name,params)=>{if(typeof window.gtag==='function')window.gtag('event',name,params)}
 function read(){
 const q=new URLSearchParams(location.search)
 view=['today','results'].includes(q.get('view'))?q.get('view'):'all'
 player=Array.from(picker.options).some(o=>o.value===q.get('player'))?q.get('player'):''
 picker.value=player
 if(resultOrder){
   order=['rating','played'].includes(q.get('sort'))?q.get('sort'):'recent'
   resultOrder.value=order
   resultOrder.parentElement.hidden=view!=='results'
 }
 for(let tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.fxView===view?'true':'false')
 }
 function paint(){
 if(!ps.length)return
 const now=Date.now(),slot=home||board||document.getElementById('fx-slot')
 if(!slot)return
 const id=root?.dataset.id,p=ps.find(x=>x.id===id)
 if(!board&&!home&&!p)return
 const saved=window.ccFavorites?.chosen(ps)||[]
 const html=home?tools.home(ps,now,saved):board?tools.catalogue(ps,now,player,view,saved,order):tools.individual(p,now)
 if(html===sig&&slot.childElementCount)return
 const tmp=document.createElement('template');tmp.innerHTML=html
 const labels=Array.from(tmp.content.querySelectorAll('.fx-left'))
 const current=Array.from(slot.querySelectorAll('.fx-left'))
 if(labels.length&&current.length===labels.length&&html.replace(/<b class="fx-left">[^<]+<\/b>/g,'')===sig.replace(/<b class="fx-left">[^<]+<\/b>/g,'')&&current.every((e,i)=>e.textContent.endsWith('후')===labels[i].textContent.endsWith('후'))){
 current.forEach((e,i)=>e.textContent=labels[i].textContent)
 }else slot.replaceChildren(tmp.content)
 sig=html
 }
 if(home||board)document.addEventListener('cc-favorites',paint)
 if(board&&picker){
 read()
 const change=()=>{const q=new URLSearchParams();if(player)q.set('player',player);if(view!=='all')q.set('view',view);if(view==='results'&&order!=='recent')q.set('sort',order)
 history.pushState(null,'',location.pathname+(q.size?'?'+q:''));read();paint();track('schedule_filter',{player_id:player||'all',schedule_view:view,result_order:order})}
 if(resultOrder)resultOrder.onchange=()=>{order=resultOrder.value;change()}
 picker.onchange=()=>{player=picker.value;change()}
 for(const el of tabs)el.onclick=()=>{if(view!==el.dataset.fxView){view=el.dataset.fxView;change()}}
 window.addEventListener('popstate',()=>{read();paint()})
 }
 document.addEventListener('click',e=>{
 let a=e.target.closest('.fx a, a[href^="/players/schedule/"]')
 if(a)track(a.closest('.fx-ranks')?'home_rank_click':'schedule_link',{link_url:a.pathname,placement:home?'home':board?'schedule':'player'})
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
 if(root){document.addEventListener('cc-players',e=>{ps=e.detail;paint()})}
 async function tick(){
 if(document.hidden&&ps.length)return
 paint()
 if(root||Date.now()-loaded<900000)return
 loaded=Date.now()
 try{
 const res=await fetch('/players/overseas.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)})
 if(!res.ok)throw Error()
 const raw=await res.text()
 if(raw!==last){
 const items=JSON.parse(raw).players
 if(!Array.isArray(items)||!items.length||new Set(items.map(p=>p.id)).size!==items.length||!items.every(p=>/^[a-z-]+$/.test(p.id)&&Array.isArray(p.fixtures)&&[p.goals,p.assists].every(n=>Number.isInteger(n)&&n>=0)))throw Error()
 if(picker){
 const target=player||new URLSearchParams(location.search).get('player')
 picker.replaceChildren(new Option('모든 선수',''),new Option('★ 관심 선수','saved'),...items.slice().sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(p=>new Option(p.name,p.id)))
 picker.value=player=target==='saved'||items.some(p=>p.id===target)?target:''
 }
 ps=items;paint();last=raw
 }
 if(notice)notice.hidden=true
 }catch{
 loaded=0
 if(notice)notice.hidden=false
 if(board&&!ps.length)board.innerHTML='<a class="fx-note" href="/players/korean/">선수별 기록과 최근 소식 보기 →</a>'
 if(home&&!ps.length)home.innerHTML='<a class="fx-note" href="/players/schedule/">해외파 경기 일정·결과 보기 →</a>'
 }
 }
 document.addEventListener('visibilitychange',tick);window.addEventListener('pageshow',tick);setInterval(tick,30000);tick()
})();})();