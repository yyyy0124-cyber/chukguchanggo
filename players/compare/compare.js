;(()=>{
'use strict'
const {slots,positions,played,rated,per90,fmt,playerPath,roster,selection,parse,href,historyFor,tally,mainRows,cell,positionRows,ko}=window.ccCompare139
const el=id=>document.getElementById(id)
const h=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const make=(tag,label,cls)=>{const n=document.createElement(tag);if(label)n.textContent=label;if(cls)n.className=cls;return n}
const btn=(text,fn)=>{const b=make('button',text);b.type='button';b.onclick=fn;return b}
const hidden=()=>{try{return !!JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on}catch{return false}}
const position=el('position99'),problem=el('error'),message=el('message'),manual=el('manual')
const order=['첫 번째','두 번째','세 번째','네 번째']
const ranking=[['minutes','출전 시간'],['starts','선발'],['goals','득점'],['assists','도움']]
const presets=[['손흥민 · 이강인','son-heung-min','lee-kang-in'],['홀란 · 음바페','737066','701154'],['메시 · 호날두','30981','30893']]
const archives=new Map()
const picker=el('scope163')
const labels={all:'공식전 전체',cup:'컵대회',league:'정규리그'}
const snapshot=p=>p.archive163?.scope163
function seasonLine(p,scope){
 const data=snapshot(p)?.[scope]
 if(!data)return p
 const [apps,goals,assists]=data.numbers,{minutes,starts}=data
 const subs=Number.isInteger(starts)&&Number.isInteger(apps)?apps-starts:null
 return {...p,apps,goals,assists,starts,subs,minutes,checked:data.day||snapshot(p).day}
}
function seasonGames(p,games,scope){
 const data=p.archive163
 if(!data)return
 return games.filter(g=>data.scope163.period===g.team+'@'+g.season&&data.dates[g.id]===g.date&&
  data.classes163[g.id]&&(scope==='all'||scope===data.classes163[g.id]))
}
let players=[],side=[],view={},current,revision=0,pending=false,checked=0,revealed=false,metric=0,folded=false
const visible=()=>revealed||!hidden()
const byID=id=>players.find(p=>p.id===id)
const label=()=>side.map(p=>p.name).join(' · ')
const track=action=>{
 if(typeof window.gtag==='function')window.gtag('event','player_compare_'+action,{player_left:side[0].id,player_right:side[1].id,player_count:side.length})
}
function selectPlayer(i,candidates,saved,empty=false){
 const select=make('select')
 select.id=slots[i]
 select.setAttribute('aria-label',empty?'비교 선수 추가':order[i]+' 선수')
 if(empty)select.append(new Option('+ 선수 추가 ('+i+'/4)','',true,true))
 for(const [label,group] of [['한국 해외파',candidates.filter(p=>!p.international)],['해외 선수',candidates.filter(p=>p.international)]]){
  if(!group.length)continue
  const list=make('optgroup')
  list.label=label+' '+group.length+'명'
  for(const p of group){
   const option=new Option((saved.includes(p)?'★ ':'')+p.name,p.id)
   option.disabled=side.includes(p)&&p!==side[i]
   list.append(option)
  }
  select.append(list)
 }
 select.value=side[i]?.id||''
 select.onchange=()=>{
  const choice=byID(select.value)
  if(!choice||side.includes(choice))return
  const next=side.slice()
  next[i]=choice
  change(next,empty?'add':'select',slots[i])
 }
 return select
}
function choices(){
 if(!players.length)return
 const saved=window.ccFavorites?.chosen(players)||[]
 const candidates=players.filter(p=>!position.value||p.pos===position.value)
 candidates.sort((a,b)=>Number(saved.includes(b))-Number(saved.includes(a))||a.name.localeCompare(b.name,'ko'))
 const chips=el('presets48')
 chips.replaceChildren()
 const sets=presets.slice()
 if(saved.length>=2)sets.unshift(['★ 관심 선수',saved[0].id,saved[1].id])
 for(const [text,a,b] of sets){
  if(!byID(a)||!byID(b))continue
  const item=btn(text,()=>change([byID(a),byID(b)],'preset'))
  item.setAttribute('aria-pressed',String(side.length===2&&side[0].id===a&&side[1].id===b))
  chips.append(item)
 }
 el('comparison').style.setProperty('--size',side.length)
 el('comparison').dataset.count=side.length
 const bios=el('bios')
 bios.replaceChildren()
 side.forEach((p,i)=>{
  const box=make('div','','bio')
  const top=make('div','','bioTop139')
  top.append(make('span',positions[p.pos]||'선수'))
  if(side.length>2){
   const remove=btn('×',()=>change(side.filter(v=>v!==p),'remove',slots[Math.min(i,side.length-2)]))
   remove.setAttribute('aria-label',p.name+' 제외')
   top.append(remove)
  }
  const team=['out_of_contract','pending'].includes(p.registration?.status)?p.registration.label||'소속팀 확인 중':p.club
  const link=make('a',team+' ↗')
  link.href=playerPath(p)
  link.setAttribute('aria-label',p.name+' 상세 기록 · '+team)
  box.append(top,selectPlayer(i,candidates,saved),link,make('small',[p.season.replace('/20','/'),ko(p.league)].filter(Boolean).join(' ')))
  bios.append(box)
 })
 const extra=el('extra139')
 extra.replaceChildren()
 if(side.length<4&&candidates.length>side.length)extra.append(selectPlayer(side.length,candidates,saved,true))
 else extra.append(make('span',side.length+'명 비교 중'))
}
function change(next,action,focus){
 if(next.length<2||next.length>4||new Set(next).size!==next.length)return
 history.pushState(null,'',href(next,view))
 paint()
 if(focus)el(focus)?.focus({preventScroll:true})
 if(action==='preset')el('presets48').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
 track(action)
}
position.onchange=()=>{
 if(!position.value){choices();return}
 const available=players.filter(p=>p.pos===position.value)
 const preferred=[...new Set([...side.filter(p=>available.includes(p)),...available])]
 change(preferred.slice(0,side.length),'position')
}
el('swap').onclick=()=>change([side[1],side[0],...side.slice(2)],'swap')
function update(part){
 view={...view,...part}
 history.replaceState(history.state,'',href(side,view))
 refresh()
}
picker.onchange=()=>update({scope:picker.value})
for(const b of el('period139').children)b.onclick=()=>update({count:Number(b.dataset.count)})
for(const b of el('rate139').children)b.onclick=()=>update({rate:b.dataset.rate==='1'})
function paint(){
 if(!players.length)return
 const q=new URLSearchParams(location.search)
 side=selection(players,q)
 view=parse(q)
 if(view.scope&&(!side.every(snapshot)||view.count)){
  delete view.scope
  history.replaceState(history.state,'',href(side,view)+location.hash)
 }
 if(location.hash==='#recent'&&!q.has('mode'))view.count=5
 if(slots.some((key,i)=>q.has(key)&&q.get(key)!==side[i]?.id))history.replaceState(history.state,'',href(side,view)+location.hash)
 for(const opt of position.options)if(opt.value)opt.disabled=players.filter(p=>p.pos===opt.value).length<2
 if(side.some(p=>p.pos!==position.value))position.value=''
 choices()
 document.title=label()+' 기록 비교 | 축구창고'
 refresh()
}
async function fetchJSON(path,timeout=8000){
 const r=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(timeout)})
 if(!r.ok)throw Error(path)
 return r.json()
}
function lookup(p){
 if(p.international)return null
 if(!archives.has(p.id)){
  const url='/records/players/'+p.id+'/games135.json'
  archives.set(p.id,fetchJSON(url,5000).catch(()=>{archives.delete(p.id);return null}))
 }
 return archives.get(p.id)
}
async function refresh(){
 const token=++revision
 const jump=!checked&&['#season','#recent'].includes(location.hash)?location.hash.slice(1):null
 current=null
 message.textContent=''
 manual.hidden=true
 const privateMode=!visible()
 el('guard139').hidden=!privateMode
 for(const id of ['stats','peer99','recent'])el(id).replaceChildren()
 for(const id of ['controls139','stats','peer99','recent','actions139'])el(id).hidden=privateMode
 if(privateMode)return
 for(const b of el('period139').children)b.setAttribute('aria-pressed',String(+b.dataset.count===view.count))
 for(const b of el('rate139').children)b.setAttribute('aria-pressed',String(Boolean(+b.dataset.rate)===view.rate))
 el('save139').disabled=el('share139').disabled=true
 el('stats').setAttribute('aria-busy','true')
 el('stats').append(make('p','기록을 불러오고 있어요.','hint'))
 const scope=view.scope||'league'
 picker.hidden=!!view.count||!side.every(snapshot)
 picker.value=scope
 const records=await Promise.all(side.map(lookup))
 if(revision!==token||!visible())return
 const histories=side.map((p,i)=>historyFor(p,records[i]))
 const aligned=window.ccAverages161?.align(side,histories,view.count||5)
 const recent=side.map((p,i)=>tally(p,aligned?.games[i]||histories[i],view.count||5))
 const lines=view.count?side:side.map(p=>seasonLine(p,scope))
 const data=view.count?recent:lines.map((p,i)=>tally(p,histories[i],0,seasonGames(p,histories[i],scope)))
 const rows=mainRows(view.count,view.rate)
 const span=aligned?.n||view.count||5
 const heading=view.count?'최근 '+span+'경기':'시즌 '+labels[scope]
 current={side:lines,data,view,heading,rows,only:aligned?.only,span}
 renderStats(current)
 window.ccAverages161?.renderCommon(el('stats'),side,data,view)
 renderPosition(data)
 renderRecent(recent,span)
 el('stats').removeAttribute('aria-busy')
 if(jump)el(jump)?.scrollIntoView({block:'start',behavior:'instant'})
 el('save139').disabled=el('share139').disabled=false
}
function score(key,row,rate){
 return rate&&['goals','assists','points'].includes(key)?per90(row[key],row.minutes):row[key]
}
function renderStats({side,data,view,heading,rows,only,span}){
 const fields=rows.map(([k,title])=>{
  const values=data.map(s=>score(k,s,view.rate))
  const max=Math.max(0,...values.filter(Number.isFinite))
  return '<tr'+(k==='points'?' class="emphasis"':'')+'><th scope="row">'+title+'</th>'+data.map((s,i)=>{
   const v=values[i],bar=Number.isFinite(v)&&max>0?'<i aria-hidden="true" style="width:'+(v*100/max).toFixed(2)+'%"></i>':''
   return '<td><strong>'+cell(s,k,view.rate)+'</strong>'+(k==='rating'&&s.rated?'<small>'+s.rated+'경기</small>':'')+bar+'</td>'
  }).join('')+'</tr>'
 }).join('')
 const sample=side.map((p,i)=>{
  const src=view.count?(only?'출전 ':'팀 ')+data[i].games.length+'경기':p.season.replace('/20','/')
  return '<th scope="col">'+h(p.name)+'<small>'+h(src)+'</small></th>'
 }).join('')
 const title=heading+' · '+(view.rate?'90분당':'누적')
 const note=view.count?
  (span<view.count?'공통으로 확인되는 최근 '+span+'경기만 비교해요. ':'')+
  (only?'모두 직접 뛴 경기만 집계합니다. ':'소속팀 공식전 기준으로 컵대회도 포함합니다. ')+'평점은 풋몹이 제공한 경기만 반영해요.':
  (view.scope==='cup'?'국내 컵과 대륙 대회 기준입니다.':view.scope==='all'?'현 소속팀 공식전 기준입니다.':'리그마다 시즌과 경기 수가 다릅니다.')
 const rate=view.rate?'골·도움·공격P만 90분 기준으로 환산했어요. ':''
 const stamp=side.map(p=>p.name+' '+(p.checked||'—')).join(' · ')
 const container=el('stats')
 container.innerHTML='<section id="season"><h2>'+title+'</h2><div class="panel"><table class="totals48" aria-label="'+title+'"><thead><tr><th scope="col">항목</th>'+sample+'</tr></thead><tbody>'+fields+'</tbody></table></div>'+
  '<p class="hint">'+rate+note+' 공격P는 골과 도움의 합, —는 기록 없음입니다.</p>'+(!view.count?'<p class="stamp">'+h(stamp)+' 기준</p>':'')+'</section>'+radar(data)
 const toggle=container.querySelector('.radar39 button')
 toggle.onclick=()=>{
  folded=!folded
  el('chart39').hidden=folded
  toggle.textContent=folded?'펼치기':'접기'
  toggle.setAttribute('aria-expanded',String(!folded))
 }
}
function radar(data){
 const axes=[['apps','출전'],['starts','선발'],['minutes','출전 시간'],['goals','골'],['assists','도움'],['points','공격P']]
 const values=data.map(s=>axes.map(([k])=>score(k,s,view.rate)))
 const scale=axes.map((_,i)=>Math.max(0,...values.map(row=>row[i]).filter(Number.isFinite)))
 const pos=(i,r)=>[168+Math.sin(i*Math.PI/3)*r,144-Math.cos(i*Math.PI/3)*r].map(v=>v.toFixed(1))
 const ring=r=>axes.map((_,i)=>pos(i,r).join(',')).join(' ')
 const wire=[24,48,72,96].map(r=>'<polygon points="'+ring(r)+'"/>').join('')+axes.map((_,i)=>'<path d="M168,144 L'+pos(i,96).join(',')+'"/>').join('')
 const labels=axes.map(([,name],i)=>{
  const [x,y]=pos(i,126)
  return '<text x="'+x+'" y="'+y+'">'+name+'</text><text class="max39" x="'+x+'" y="'+(+y+15)+'">'+(scale[i]>0?fmt(scale[i]):'')+'</text>'
 }).join('')
 const polys=values.map((row,j)=>{
  const coords=row.map((v,i)=>Number.isFinite(v)?pos(i,96*v/(scale[i]||1)):null)
  const dots=coords.map(c=>c?'<circle cx="'+c[0]+'" cy="'+c[1]+'" r="3.2"/>':'').join('')
  const edges=coords.every(Boolean)?'<polygon points="'+coords.map(c=>c.join(',')).join(' ')+'"/>':coords.map((c,i)=>c&&coords[(i+1)%6]?'<path d="M'+c.join(',')+' L'+coords[(i+1)%6].join(',')+'"/>':'').join('')
  return '<g class="side'+j+'">'+edges+dots+'</g>'
 }).join('')
 return '<section class="radar39"><div class="rhead39"><h2>기록 분포</h2><button type="button" aria-expanded="'+!folded+'" aria-controls="chart39">'+(folded?'펼치기':'접기')+'</button></div><div id="chart39"'+(folded?' hidden':'')+'><div class="key39">'+side.map(p=>'<b>'+h(p.name)+'</b>').join('')+'</div>'+
  '<svg viewBox="0 0 336 300" role="img" aria-label="선수별 6개 항목 비교. 자세한 수치는 기록표를 참고하세요."><g class="wire39">'+wire+'</g>'+polys+labels+'</svg><p class="hint">바깥 숫자는 선택한 선수 중 항목별 최댓값입니다.</p></div></section>'
}
function renderPosition(data){
 const host=el('peer99')
 const cards=side.map((p,i)=>{
  const metrics=positionRows(p,data[i],view.rate)
  return '<article><h3>'+h(p.name)+' <small>'+h(positions[p.pos]||'')+'</small></h3><dl>'+metrics.map(([name,text,n])=>'<div><dt>'+name+(n?'<small> '+n+'경기</small>':'')+'</dt><dd>'+text+'</dd></div>').join('')+'</dl></article>'
 }).join('')
 const defensive=side.some(p=>p.pos==='DF'||p.pos==='GK')
 host.innerHTML='<h2>포지션별 기록</h2><div class="roles139">'+cards+'</div><p class="hint">경기 수가 붙은 항목은 세부 기록이 있는 경기만 집계했어요.'+(defensive?' 팀 무실점과 실점은 90분 이상 뛴 경기 기준입니다.':'')+'</p>'
 // Rankings are only comparable within the same position and season view.
 if(view.count||view.rate||view.scope&&view.scope!=='league'||!positions[side[0].pos]||!side.every(p=>p.pos===side[0].pos))return
 const season=p=>p.season?.replace('/20','/')
 if(!side.every(p=>season(p)===season(side[0])))return
 const pool=players.filter(p=>p.pos===side[0].pos&&season(p)===season(side[0])).map(p=>seasonLine(p,'league'))
 const rows=ranking.map(([k,text])=>{
  const scores=pool.map(p=>p[k]).filter(Number.isFinite)
  return '<tr><th scope="row">'+text+'</th>'+side.map(p=>'<td>'+(Number.isFinite(p[k])?1+scores.filter(n=>n>p[k]).length+'위':'—')+'</td>').join('')+'</tr>'
 }).join('')
 host.insertAdjacentHTML('beforeend','<h3>'+positions[side[0].pos]+' '+pool.length+'명 중 순위</h3><div class="panel"><table aria-label="포지션별 정규리그 순위"><thead><tr><th scope="col">항목</th>'+side.map(p=>'<th scope="col">'+h(p.name)+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div><p class="hint">제공된 정규리그 기록을 기준으로 같은 값은 공동 순위로 표시합니다.</p>')
}
function renderRecent(data,count){
 const root=el('recent')
 if(!data.some(s=>s.games.length))return
 const chart=make('div','','trend46'),head=make('div','','key39')
 const tabs=make('div','','trendTabs46'),bars=make('div','','trendBars46'),info=make('div','','trendInfo46')
 const keys=['평점','출전 시간','공격포인트']
 let slot=count-1
 info.setAttribute('role','status')
 side.forEach(p=>head.append(make('b',p.name)))
 const gamesAt=i=>data.map(s=>s.games[count-1-i])
 function value(g){
  if(!g||!played(g))return null
  if(metric===0)return rated(g)?g.rating:null
  if(metric===1)return g.minutes
  return Number.isInteger(g.goals)&&Number.isInteger(g.assists)?g.goals+g.assists:null
 }
 function result(g){
  const n=value(g)
  return !g?'기록 없음':!played(g)?g.status:n==null?'기록 없음':fmt(n)+['점','분','개'][metric]
 }
 function select(j){
  slot=j
  Array.from(bars.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===j)))
  info.replaceChildren()
  gamesAt(j).forEach((g,i)=>{
   const line=make('div')
   line.append(make('b',side[i].name),make('span',g?g.date.slice(5).replace('-','.')+' '+ko(g.opponent)+'전':'—'),make('strong',result(g)))
   info.append(line)
  })
 }
 function draw(m){
  metric=m
  Array.from(tabs.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===m)))
  const max=Math.max([10,90,1][m],...data.flatMap(s=>s.games.map(g=>value(g)??0)))
  bars.replaceChildren()
  for(let i=0;i<count;i++){
   const b=btn('',()=>select(i)),group=make('span'),games=gamesAt(i)
   const when=i===count-1?'최신':(count-1-i)+'경기 전'
   b.setAttribute('aria-label',when+' · '+games.map((g,j)=>side[j].name+' '+result(g)).join(', '))
   games.forEach(g=>{
    const n=value(g),bar=make('i')
    if(Number.isFinite(n))bar.style.height=(n*100/max)+'%'
    else bar.className='missing46'
    group.append(bar)
   })
   b.append(group,make('small',when))
   bars.append(b)
  }
  select(slot)
 }
 keys.forEach((k,i)=>tabs.append(btn(k,()=>draw(i))))
 bars.style.setProperty('--games',count)
 chart.append(head,tabs,bars,info,make('small','최근 경기 순서로 나란히 놓았어요. 점선은 미출전 또는 기록 없음입니다.'))
 const history=make('details','','history139')
 history.append(make('summary','경기별 출전과 평점'))
 const grid=make('div','','roles139')
 side.forEach((p,i)=>{
  const article=make('article')
  article.append(make('h3',p.name))
  for(const g of data[i].games){
   const game=make('div','','result')
   game.append(make('small',g.date.slice(5).replace('-','.')+' · '+g.competition),make('strong',ko(g.opponent)+' '+(g.score||'')))
   const play=played(g)
   const facts=[g.status,play&&g.minutes!=null?g.minutes+'분':'',play&&g.goals?g.goals+'골':'',play&&g.assists?g.assists+'도움':'',g.yellow?'경고 '+g.yellow:'',g.red?'퇴장':'',rated(g)?'평점 '+g.rating:'']
   game.append(make('small',facts.filter(Boolean).join(' · ')))
   article.append(game)
  }
  const more=make('a',p.name+' 상세 기록 →')
  more.href=playerPath(p)
  article.append(more)
  grid.append(article)
 })
 history.append(make('p','소속팀 점수를 먼저 표시합니다.','hint'),grid)
 root.append(make('h2','최근 '+count+'경기 흐름'),chart,history)
 draw(metric)
}
function privacy(){revealed=false;if(side.length)refresh()}
el('reveal139').onclick=()=>{revealed=true;refresh()}
document.addEventListener('cc-spoiler',privacy)
window.addEventListener('storage',e=>{if(!e.key||e.key==='cc.spoiler.v1')privacy()})
window.addEventListener('popstate',()=>paint())
document.addEventListener('cc-favorites',choices)
async function load(force=false){
 if(pending||(!force&&Date.now()-checked<900000))return
 pending=true
 try{
  const [archive,core,pool,international]=await Promise.all([
   fetchJSON('/records/season135.json',4000).catch(()=>null),
   fetchJSON('/players/overseas.json',12000),
   fetchJSON('/players/atlas/pool.json',5500).catch(()=>null),
   fetchJSON('/records/international139.json',5000).catch(()=>({}))
  ])
  const q=new URLSearchParams(location.search)
  if(!pool?.players?.length&&slots.some(k=>/^\d+$/.test(q.get(k))))throw Error('unavailable')
  const next=roster(core.players,pool?.players,international)
  for(const p of next){
   const saved=archive?.version===1&&archive.players?.[p.id]
   const info=saved?.scope163
   if(!p.international&&saved?.classes163&&info?.period?.split('@')[1]?.replace('/20','/')===p.season.replace('/20','/')&&
      info.day>=p.checked&&Object.keys(labels).every(k=>Array.isArray(info[k]?.numbers)))p.archive163=saved
  }
  players=next
  archives.clear()
  el('comparison').hidden=false
  paint()
  problem.hidden=!!pool?.players?.length
  checked=Date.now()
 }catch{
  problem.hidden=false
  if(!players.length)el('comparison').hidden=true
 }finally{
  pending=false
  el('loading139').hidden=true
 }
}
el('retry').onclick=()=>load(true)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()})
window.addEventListener('pageshow',e=>{if(e.persisted){revealed=false;paint();load()}})
setInterval(()=>{if(!document.hidden)load()},900000)
window.ccExport139?.bind({state:()=>visible()?current:null,track})
load()
})()
