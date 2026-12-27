(()=>{
 'use strict'
 const $=s=>document.querySelector(s),main=$('main'),stage=$('#stage49'),id=main.dataset.old||main.dataset.tool
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
 const btn=(text,fn,cls)=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b}
 const link=(to,text)=>{const a=el('a',text);a.href='/tools/'+to;return a}
 const key='cc.savedTools.v1'
 function saved(){
  try{const v=JSON.parse(localStorage.getItem(key));if(Array.isArray(v))return new Set(v)}catch{}
  return new Set()
 }
 const pins=new Map()
 function sync(){
  const set=saved()
  for(const [k,b] of pins){
   const on=set.has(k)
   b.textContent=(on?'★':'☆')+(b.id?' 즐겨찾기':'')
   b.setAttribute('aria-pressed',on)
  }
 }
 function pin(k,title,b=btn('',null,'star50')){
  pins.set(k,b)
  b.setAttribute('aria-label',title+' 즐겨찾기')
  b.onclick=()=>{
   const set=saved()
   if(set.has(k))set.delete(k);else set.add(k)
   try{localStorage.setItem(key,JSON.stringify([...set]))}
   catch{b.textContent='!';b.title='브라우저 저장 공간을 확인해 주세요.';return}
   update()
  }
  return b
 }
 let update=sync
 window.addEventListener('pageshow',()=>update())
 window.addEventListener('storage',e=>{if(e.key===key||!e.key)update()})
 if($('#mode50')){
  const tabs=[...main.querySelectorAll('[data-mode]')],buttons=[...main.querySelectorAll('#topics50 button')],search=$('#catalog-search')
  const rows=[...main.querySelectorAll('.catalog-row')],sections=[...main.querySelectorAll('.mag-section')]
  const clean=s=>s.replace(/\s+/g,'').toLowerCase()
  let mode=['games','saved'].includes(location.hash.slice(1))?location.hash.slice(1):'tools',category=''
  const resume=window.ccReturn66?.list
  if(typeof resume?.term==='string')search.value=resume.term
  if(buttons.some(b=>b.dataset.category===resume?.category))category=resume.category
  window.ccReturn66?.bind(()=>({term:search.value.slice(0,120),category}))
  for(const a of rows){
   const k=a.pathname.split('/')[2],unit=a.closest('.unit50')
   if(!unit)continue
   unit.dataset.kind=a.dataset.category
   if(unit.dataset.kind!=='놀이')unit.append(pin(k,a.querySelector('strong').textContent))
  }
  update=()=>{
   sync()
   const q=clean(search.value.normalize('NFKC')),set=saved()
   const shelf=$('#tools123')
   if(shelf)shelf.hidden=!!q||!!category||mode!=='tools'
   const tokens=search.value.normalize('NFKC').trim().toLowerCase().split(/\s+/).filter(Boolean)
   let n=0
   for(const a of rows){
    const group=a.dataset.category,game=['게임','놀이'].includes(group)
    const fields=clean((group+a.textContent+(a.dataset.alias||'')).normalize('NFKC'))
    const show=q?(fields.includes(q)||tokens.every(t=>fields.includes(t))):mode==='saved'?set.has(a.pathname.split('/')[2]):mode==='games'?game:!game&&(!category||group===category)
    a.hidden=!show
    if(a.closest('.unit50'))a.parentElement.hidden=!show
    if(show)n++
   }
   for(const section of sections){
    const count=section.querySelectorAll('.catalog-row:not([hidden])').length
    section.hidden=count===0
    const badge=section.querySelector('h2 small')
    if(badge&&badge.textContent!=='NEW')badge.textContent=count
   }
   for(const b of tabs)b.setAttribute('aria-pressed',!q&&mode===b.dataset.mode)
   for(const b of buttons)b.setAttribute('aria-pressed',category===b.dataset.category)
   $('#topics50').hidden=!!q||mode!=='tools'
   $('#catalog-status').textContent=q?'통합 검색 · '+n+'개':mode==='saved'?'이 브라우저에 저장한 도구 '+n+'개':category?category+' · '+n+'개':''
   $('#reset-filters').hidden=!q&&!category&&mode!=='saved'
   $('#empty-state').hidden=!!n
   $('#empty-state').textContent=q?'일치하는 항목이 없어요. 다른 검색어를 입력해 보세요.':'도구 옆의 ☆을 누르면 여기에 모아 볼 수 있어요.'
  }
  function change(next,c=''){
   mode=next;category=c;search.value=''
   history.replaceState(null,'','#'+mode)
   update()
  }
  for(const b of tabs)b.onclick=()=>change(b.dataset.mode)
  for(const b of buttons)b.onclick=()=>change('tools',b.dataset.category)
  search.oninput=update
  $('#reset-filters').onclick=()=>change('tools')
  update();window.ccReturn66?.ready();return
 }
 if(main.dataset.tool==='table-lab'){pin(id,main.querySelector('h1').textContent,$('#pin50'));sync();return}
 if(main.dataset.old){
  const head=el('div',null,'oldnav50'),title=main.querySelector('h1')?.textContent||id
  const b=btn('');b.id='pin50'
  head.append(link('#tools','‹ '+main.dataset.topic),pin(id,title,b))
  main.prepend(head)
  const cover=main.querySelector('.cc-title')
  if(cover)cover.style.setProperty('--art','url(/tools/studio/'+main.dataset.art+'.svg)')
  const form=main.querySelector('#tool-form,#calculator')
  const presets={
   'equal-time':[['5인제',{court:5}],['6인제',{court:6}],['11인제',{court:11}],['60분',{t:60}],['90분',{t:90}]],
   'roundrobin':[['4팀',{n:4}],['6팀',{n:6}],['8팀',{n:8}],['홈·원정',{ha:2}]],
   'futsal-split':[['2팀',{teams:2}],['3팀',{teams:3}],['4팀',{teams:4}]],
   'kickoff':[['런던',{zone:'Europe/London'}],['마드리드',{zone:'Europe/Madrid'}],['뮌헨',{zone:'Europe/Berlin'}],['LA',{zone:'America/Los_Angeles'}]],
   'points-sim':[3,5,10].map(n=>[n+'경기 남음',{remaining:n}]),
   'winrate':[50,60,70,80].map(n=>['목표 '+n+'%',{goal:n}]),
   'goal-pace':[34,38,46].map(n=>[n+'경기 시즌',{total:n}]),
   'dues-calc':[1,2,3].map(n=>['회비 '+n+'만원',{fee:n*10000}]),
   'interval-timer':[['30초씩',{work:30,rest:30}],['1분·30초',{work:60,rest:30}],['2분·1분',{work:120,rest:60}]],
   'trip-cost':[1,2,4].map(n=>[n+'명',{people:n}])
  }[id]
  if(presets&&form){
   const row=el('div',null,'presets50')
   row.append(el('small','빠른 입력'))
   for(const [title,values] of presets)row.append(btn(title,()=>{
    for(const [name,v] of Object.entries(values)){
     if(name==='court'&&+form.elements.namedItem('n').value<v)form.elements.namedItem('n').value=v
     const input=form.elements.namedItem(name)
     if(input){input.value=v;for(const t of ['input','change'])input.dispatchEvent(new Event(t,{bubbles:true}))}
    }
   }))
   form.before(row)
  }
  const next={
   'equal-time':['rotation-plan','교대할 선수와 시간 정하기'],'futsal-split':['rotation-plan','풋살 교대표 만들기'],
   'roundrobin':['league-planner','실제 팀으로 대진표 짜기'],'tourney-draw':['league-planner','풀리그 대진표 만들기'],
   'kickoff':['club-calendar','우리 팀 일정 저장하기'],'endtime':['club-calendar','다음 경기 일정 저장하기'],
   'winrate':['form-compare','실제 두 팀 비교하기'],'points-sim':['form-compare','두 팀의 최근 성적 비교하기']
  }[id]
  if(next){
   const a=link(next[0]+'/',next[1]+' →');a.className='jump50'
   main.querySelector('.panel,.tool-panel')?.append(a)
  }
  sync();return
 }
 pin(id,main.querySelector('h1').textContent,$('#pin50'));sync()
 const note=t=>el('p',t,'note49'),box=(...nodes)=>{const wrap=el('div',null,'grid50');wrap.append(...nodes);return wrap}
 const field=(title,input)=>{const label=el('label',title);label.append(input);return label}
 function select(pairs){const s=el('select');for(const [v,t] of pairs)s.add(new Option(t,v));return s}
 function number(v,min,max){
  const x=el('input');x.type='number';x.inputMode='numeric';x.min=min;x.max=max;x.step=1;x.value=v;x.required=true;return x
 }
 function copy(text){
  const wrap=el('div',null,'copy50')
  wrap.append(btn('결과 복사',async e=>{
   const s=text()
   try{await navigator.clipboard.writeText(s);wrap.firstChild.textContent='복사 완료';setTimeout(()=>wrap.firstChild.textContent='결과 복사',1700)}
   catch{const area=el('textarea');area.value=s;area.readOnly=true;area.setAttribute('aria-label','복사할 내용');wrap.replaceChildren(area);area.select()}
  }))
  return wrap
 }
 function planner(rotation){
  const names=el('textarea');names.rows=3;names.maxLength=900;names.required=true
  names.value=rotation?'준호, 현우, 서준, 민재, 지훈, 동현, 시우, 건우':'청팀, 백팀, 홍팀, 흑팀'
  const size=number(5,1,11),minutes=number(60,1,240),block=number(10,1,120)
  const legs=select([[1,'단판'],[2,'홈·원정 2회']])
  const form=el('form'),result=el('div',null,'result50'),warn=note('')
  warn.setAttribute('role','alert')
  form.append(field(rotation?'한 팀 명단 · 쉼표 또는 줄바꿈':'참가 팀 · 쉼표 또는 줄바꿈',names))
  if(rotation)form.append(box(field('동시 출전',size),field('총 시간(분)',minutes),field('교대(분)',block)),note('고정 골키퍼는 명단과 동시 출전 인원 양쪽에서 빼주세요.'))
  else form.append(field('맞대결 횟수',legs),note('팀은 2~16개까지 입력할 수 있어요. 홀수면 매 라운드 한 팀이 쉬어요.'))
  const submit=el('button',rotation?'교대표 만들기':'대진표 만들기','primary49')
  submit.type='submit'
  form.append(submit,warn)
  stage.replaceChildren(form,result)
  let dirty=false
  form.oninput=()=>{warn.textContent='';result.hidden=true}
  form.onsubmit=e=>{
   e.preventDefault()
   const people=names.value.split(/[,\n]/).map(x=>x.trim()).filter(Boolean)
   if(people.length<2||people.length>(rotation?40:16)){warn.textContent=rotation?'2~40명을 입력해 주세요.':'2~16개 팀을 입력해 주세요.';return}
   if(new Set(people).size!==people.length){warn.textContent='같은 이름이 있어요. 번호로 구분해 주세요.';return}
   if(rotation&&(+size.value>people.length||+block.value>+minutes.value)){warn.textContent='동시 출전은 명단 인원까지, 교대 간격은 총 시간까지 입력할 수 있어요.';return}
   if(dirty&&!confirm('기존 점수를 지우고 대진표를 다시 만들까요?')){result.hidden=false;return}
   dirty=false;warn.textContent='';result.hidden=false;result.replaceChildren()
   if(rotation)return rotate(people,+size.value,+minutes.value,+block.value,result)
   draw(people,+legs.value,result,()=>{dirty=true})
  }
  form.requestSubmit()
  $('#msg50').textContent='처음 보이는 명단은 예시예요. 입력 내용은 이 화면에서만 사용하며 새로고침하면 사라져요.'
 }
 function rotate(people,n,total,step,out){
  const played=people.map(()=>0),lines=el('div')
  for(let start=0;start<total;start+=step){
   const end=Math.min(total,start+step)
   const indices=people.map((_,i)=>i).sort((a,b)=>played[a]-played[b]||a-b).slice(0,n)
   for(const i of indices)played[i]+=end-start
   const row=el('div',null,'block50')
   row.append(el('b',start+'–'+end+'분'),el('p','출전　'+indices.map(i=>people[i]).join(' · ')),note('휴식　'+(people.filter((_,i)=>!indices.includes(i)).join(' · ')||'없음')))
   lines.append(row)
  }
  const list=el('div',null,'times50')
  people.forEach((p,i)=>list.append(el('span',p+' '+played[i]+'분')))
  out.append(el('h2','선수별 출전 시간'),list,note('누적 출전 시간이 짧은 순으로 배정해요. 동률이면 명단 순서가 우선이에요.'),el('h3','교대 순서 · '+lines.children.length+'구간'),lines,copy(()=>list.innerText+'\n'+lines.innerText))
 }
 function draw(teams,legs,out,dirty){
  const circle=teams.map((_,i)=>i)
  if(circle.length%2)circle.push(-1)
  const n=circle.length,rounds=[],fixtures=[],table=el('div',null,'table50'),lines=el('div')
  for(let r=0;r<n-1;r++){
   const pairs=[]
   for(let j=0;j<n/2;j++){
    const a=circle[j],b=circle[n-1-j]
    pairs.push((j===0?r:j)%2?[b,a]:[a,b])
   }
   rounds.push(pairs);circle.splice(1,0,circle.pop())
  }
  if(legs===2)rounds.push(...rounds.map(list=>list.map(([a,b])=>[b,a])))
  const score=(a,b)=>{const x=number('',0,99);x.required=false;x.placeholder='–';x.setAttribute('aria-label',teams[a]+' 득점 · 상대 '+teams[b]);x.oninput=()=>{dirty();rank()};return x}
  rounds.forEach((pairs,i)=>{
   lines.append(el('h3',i+1+'라운드'))
   for(const [a,b] of pairs){
    if(a===-1||b===-1){lines.append(note('휴식 · '+teams[Math.max(a,b)]));continue}
    const x=score(a,b),y=score(b,a),row=el('div',null,'game50')
    row.append(el('span',teams[a]),x,el('b','–'),y,el('span',teams[b]))
    lines.append(row);fixtures.push({a,b,x,y,r:i+1})
   }
  })
  function rank(){
   const rows=teams.map(name=>({name,g:0,pts:0,diff:0,f:0}))
   let played=0
   for(const {a,b,x,y} of fixtures){
    if(!x.value||!y.value||!x.validity.valid||!y.validity.valid)continue
    played++
    for(const [i,j,k] of [[a,+x.value,+y.value],[b,+y.value,+x.value]]){
     const t=rows[i];t.g++;t.diff+=j-k;t.f+=j;t.pts+=j===k?1:j>k?3:0
    }
   }
   const sort=(a,b)=>b.pts-a.pts||b.diff-a.diff||b.f-a.f
   rows.sort(sort)
   table.replaceChildren(el('h2','순위표 · '+played+' / '+fixtures.length+'경기'))
   function row(values){
    const r=el('div')
    for(const v of values)r.append(el('span',v))
    table.append(r)
   }
   row(['팀','경기','득실차','득점','승점'])
   let pos=1
   rows.forEach((v,i)=>{if(i&&sort(rows[i-1],v)!==0)pos=i+1;row([pos+'. '+v.name,v.g,v.diff,v.f,v.pts])})
  }
  rank()
  const copyResults=()=>table.innerText+'\n'+fixtures.map(({a,b,x,y,r})=>r+'R '+teams[a]+' '+(x.value||'–')+' : '+(y.value||'–')+' '+teams[b]).join('\n')
  out.append(table,note('두 점수를 모두 입력하면 순위가 바뀌어요. 각 점수는 0~99 사이 정수예요. 승점(승 3·무 1·패 0), 득실차, 다득점 순이며 모두 같으면 공동 순위예요.'),copy(copyResults),lines,btn('순위표 보기 ↑',()=>table.scrollIntoView({block:'center'})))
 }
 const leagues={47:'프리미어리그',87:'라리가',54:'분데스리가',55:'세리에 A',53:'리그 1',9080:'K리그1',9116:'K리그2',42:'챔피언스리그',73:'유로파리그',130:'MLS',223:'J1리그'}
 const time=g=>Date.parse(g[0]+':00+09:00')
 const label=(d,g)=>d.extended?g[7]:d.teams[g[1]]+' vs '+d.teams[g[2]]
 function calendar(games,d,league,lead){
  const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z')
  const escape=t=>t.replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,'\\n')
  const enc=new TextEncoder()
  function fold(line){
   let text='',len=0
   for(const c of line){
    const size=enc.encode(c).length
    if(size+len>75){text+='\r\n ';len=1}
    text+=c;len+=size
   }
   return text
  }
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Chukguchanggo//Match Calendar//KO','CALSCALE:GREGORIAN']
  for(const g of games){
   const changed=/^\d{8}T\d{6}Z$/.test(g[6])?g[6]:stamp(Date.now())
   lines.push('BEGIN:VEVENT','UID:match-'+g[4]+'@chukguchanggo.com','DTSTAMP:'+changed,'LAST-MODIFIED:'+changed,
    'SEQUENCE:'+(Number.isSafeInteger(g[5])&&g[5]>=0?g[5]:0),'STATUS:CONFIRMED','DTSTART:'+stamp(time(g)),
    'DURATION:PT2H','SUMMARY:'+escape(label(d,g)),'DESCRIPTION:'+escape((g[8]||league)+' · 축구창고'),
    'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT'+lead+'M','DESCRIPTION:경기 시작 전 알림','END:VALARM','END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return new Blob([lines.map(fold).join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'})
 }
 async function scheduleIndex(){
  const res=await fetch('/teams/data41/subscriptions/index.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)})
  if(!res.ok)throw Error()
  const data=await res.json()
  if(!data?.events||!Object.keys(data.events).length)throw Error()
  return data
 }
 // Overseas profiles identify the clubs and their divisions. The subscription
 // index owns kickoffs, changes, competition names and the IDs of exported events.
 function addClubs(data,index,profiles){
  const divisions={38:'오스트리아 분데스리가',61:'프리메이라리가',71:'튀르키예 쉬페르리그',
   146:'독일 2부 분데스리가',208:'독일 3부 리가',9084:'프리미어리그 2'}
  for(const [slug,profile] of Object.entries(profiles||{})){
   const {id,league,day,season}=profile||{},team=index.teams?.[id]
   if(!/^\d+$/.test(id)||!Object.hasOwn(divisions,league)||!team?.[0]||team[1]!==slug)continue
   const table=data[league]??={season,day,teams:{},games:[],extended:true}
   if(!table.extended||table.season!==season)continue
   table.teams[id]=team[0]
   if(day<table.day)table.day=day
   leagues[league]=divisions[league]
  }
 }
 function clubEvent(d,team,code,index,mid,row,prev){
  const [t,a,b,competition,,title,,seq,changed]=row
  if(team!==a&&team!==b||a===b)return
  if(!d.extended){
   if(!/^\d+$/.test(mid)||competition!==code||!d.teams[a]||!d.teams[b]||
      prev&&(prev[3]||String(prev[1])!==a||String(prev[2])!==b))return
   return [t,a,b,'',mid,seq,changed]
  }
  if(!/^(?:\d+|p[0-9a-f]{18})$/.test(mid)||!competition||typeof title!=='string')return
  const names=title.split(' vs '),club=d.teams[team]
  if(names.length!==2||!names.every(Boolean)||names[0]===names[1]||index.teams?.[team]?.[0]!==club)return
  // Player-only friendlies can carry just the followed club ID in column A,
  // even when that club plays away. Use the verified pair for the venue.
  const side=b?Number(b===team):names.indexOf(club)
  if(names[side]!==club)return
  const eventLeague=index.leagues?.[competition]||leagues[competition]||competition
  const [home,away]=!b&&side?['',team]:[a,b]
  return [t,home,away,'',mid,seq,changed,title,eventLeague]
 }
 function clubGames(d,team,code,index){
  const today=new Date(Date.now()+32400000).toISOString().slice(0,10)
  const pool=[],held=[],season=new Map(d.games.map(g=>[String(g[4]),g]))
  const flags={tbd:'시간 미정',pending:'잠정 일정',cancelled:'취소',postponed:'연기'}
  // The season table may still have the earlier clock, or omit a postponed match.
  for(const [mid,row] of Object.entries(index.events)){
   if(!Array.isArray(row)||index.aliases?.[mid])continue
   const [t,,,,state]=row
   if(typeof t!=='string'||t.slice(0,10)<today||!/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d)?$/.test(t))continue
   const g=clubEvent(d,team,code,index,mid,row,season.get(mid))
   if(!g)continue
   if(state||t.length===10)held.push([t.slice(0,10),label(d,g),flags[state]||'시간 미정',g[8]])
   else if(time(g)>Date.now())pool.push(g)
  }
  const order=(x,y)=>x[0].localeCompare(y[0])
  return {pool:pool.sort(order),held:held.sort(order)}
 }
 function agenda(d,team,code,out,index,update,selection){
  const slot=el('div')
  out.append(slot)
  const attach=()=>{
   if(slot.isConnected&&window.ccSubscription)slot.replaceWith(window.ccSubscription(team,d.teams[team]))
  }
  if(document.readyState==='loading'||!window.ccSubscription)document.addEventListener('DOMContentLoaded',attach,{once:true})
  else attach()
  const {pool,held}=clubGames(d,team,code,index)
  if(held.length){
   const box=el('section',null,'held165')
   box.append(el('h3','미확정·변경 일정'))
   for(const [day,title,status,competition] of held){
    const row=el('div',null,'match50'),detail=el('span')
    detail.append(el('small',[day,status,competition].filter(Boolean).join(' · ')),el('b',title))
    row.append(detail);box.append(row)
   }
   out.append(box)
  }
  if(!pool.length){out.append(note(held.length?'지금은 저장할 수 있는 경기가 없어요.':'이 대회에 등록된 남은 경기가 없어요. 다른 대회나 팀을 선택해 주세요.'));return}
  if(held.length)out.append(el('h3','시간이 확정된 경기'))
  const list=el('div'),checks=[]
  const delay=select([[10,'10분 전'],[30,'30분 전'],[60,'1시간 전']])
  delay.value=String(window.ccKickoff?.lead()||60)
  delay.onchange=()=>window.ccKickoff?.choose(delay.value)
  out.append(field('저장할 파일의 알림 시간',delay))
  function picked(){return pool.filter((_,i)=>checks[i].checked)}
  const status=note('')
  status.setAttribute('role','status')
  let checking=false
  function count(){const n=picked().length;save.disabled=checking||!n;save.textContent=checking?'일정 확인 중…':n+'경기 달력에 저장 (.ics)'}
  const save=btn('',async()=>{
   checking=true;count()
   let fresh
   try{fresh=await scheduleIndex()}
   catch{status.textContent='최신 일정을 확인하지 못했어요. 다시 시도해 주세요.';return}
   finally{checking=false;count()}
   if(!save.isConnected)return
   const selected=new Set(picked().map(g=>g[4]))
   const latest=clubGames(d,team,code,fresh),games=latest.pool.filter(g=>selected.has(g[4]))
   if(JSON.stringify([pool,held])!==JSON.stringify([latest.pool,latest.held])){
    update(fresh,selected)
    const message=out.querySelector('[role=status].note49')
    if(message)message.textContent=games.length?'변경된 일정을 반영했어요.':'선택한 경기 중 지금 저장할 수 있는 경기가 없어요.'
   }
   if(!games.length)return
   const a=el('a'),url=URL.createObjectURL(calendar(games,d,leagues[code],delay.value))
   a.href=url;a.download=d.teams[team]+'-일정.ics';document.body.append(a);a.click();a.remove()
   setTimeout(()=>URL.revokeObjectURL(url),30000)
  },'primary49')
  pool.forEach((g,i)=>{
   const row=el('label',null,'match50'),x=el('input')
   x.type='checkbox';x.checked=selection?selection.has(g[4]):i<3;x.onchange=count;checks.push(x)
   const detail=el('span')
   detail.append(el('small',[g[0].replace('T',' '),String(g[1])===team?'홈':'원정',g[8]].filter(Boolean).join(' · ')),el('b',label(d,g)))
   row.append(x,detail);list.append(row)
  })
  count()
  const choose=n=>{checks.forEach((x,i)=>x.checked=i<n);count()}
  out.append(box(btn('다음 3경기',()=>choose(3)),btn('전체',()=>choose(pool.length)),btn('해제',()=>choose(0))),save,status,note('선택한 경기만 파일로 저장해요. 경기당 2시간이며 변경 사항은 위의 구단 일정 구독에 반영돼요.'),list)
 }
 function compare(d,a,b,n,out){
  const played=d.games.filter(g=>/^\d{1,2}-\d{1,2}$/.test(g[3])&&time(g)<=Date.now()).sort((a,b)=>time(b)-time(a))
  const withTeam=(g,k)=>String(g[1])===k||String(g[2])===k
  const form=k=>{
   const matches=played.filter(g=>withTeam(g,k)).slice(0,n)
   let w=0,t=0,l=0,f=0,against=0
   const marks=el('div',null,'marks50')
   for(const g of matches){
    const pair=g[3].split('-').map(Number)
    if(String(g[2])===k)pair.reverse()
    const [x,y]=pair
    f+=x;against+=y
    if(x>y)w++;else if(x===y)t++;else l++
    if(marks.childElementCount<5)marks.append(el('span',x>y?'승':x===y?'무':'패',x>y?'won':x===y?'tied':'lost'))
   }
   const m=matches.length,avg=x=>m?(x/m).toFixed(2):'–'
   return {name:d.teams[k],marks,stats:[m,m?w+'승 '+t+'무 '+l+'패':'–',m?Math.round(w*100/m)+'%':'–',avg(f),avg(against),m?f-against:'–']}
  }
  const x=form(a),y=form(b)
  const both=(u,t,v)=>{
   const row=el('div',null,'compare50')
   row.append(u instanceof Node?u:el('b',u),el('small',t),v instanceof Node?v:el('b',v));out.append(row)
  }
  both(x.name,'VS',y.name)
  both(x.marks,'최근 5경기',y.marks)
  ;['경기 수','전적','승률','경기당 득점','경기당 실점','득실차'].forEach((title,i)=>both(x.stats[i],title,y.stats[i]))
  out.append(note('승·무·패 표시는 왼쪽이 가장 최근 경기예요. 선택한 대회에서 점수가 확인된 경기만 계산해요.'),el('h3','이번 시즌 맞대결'))
  const head=played.filter(g=>withTeam(g,a)&&withTeam(g,b))
  if(!head.length)out.append(note('등록된 맞대결 결과가 없어요.'))
  for(const g of head)out.append(note(g[0].slice(0,10)+' · '+d.teams[g[1]]+' '+g[3]+' '+d.teams[g[2]]))
  out.append(copy(()=>out.innerText.split('결과 복사')[0].trim()))
 }
 async function fromSeason(){
  try{
   const duel=id==='form-compare'
   const [res,snapshot,profiles]=await Promise.all([
    fetch('/teams/data41/season47/calendar.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)}),
    duel?null:scheduleIndex(),
    duel?null:fetch('/teams/data41/overseas166.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)})
     .then(r=>r.ok?r.json():null).catch(()=>null)
   ])
   if(!res.ok)throw Error()
   const data=await res.json()
   let index=snapshot
   if(!duel)addClubs(data,index,profiles)
   const choices=Object.keys(leagues).filter(k=>data[k]?.extended||data[k]?.games?.length&&Object.keys(data[k].teams).length>1)
   if(!choices.length)throw Error()
   const league=select(choices.map(k=>[k,leagues[k]])),first=el('select'),second=el('select'),n=select([[5,'최근 5경기'],[10,'최근 10경기'],[10000,'시즌 전체']])
   const q=new URLSearchParams(location.search)
   if(choices.includes(q.get('league')))league.value=q.get('league')
   else if(choices.includes('47'))league.value='47'
   // A bad club link must not display a subscription for a default team.
   const requested=[...q.getAll('a'),...q.getAll('team')]
   let invalid=false
   if(!duel&&(requested.length||q.has('league')||q.has('b'))){
    const eligible=choices.filter(k=>(!q.has('league')||k===q.get('league'))&&
     (!requested.length||Object.hasOwn(data[k].teams,requested[0])))
    invalid=eligible.length!==1||requested.length>1||q.getAll('league').length>1||q.has('b')
    if(!invalid)league.value=eligible[0]
    else if(q.getAll('league').length!==1||!choices.includes(q.get('league'))){
     league.add(new Option('대회 선택',''),0)
     league.value=''
    }
   }
   const group=box(field(duel?'첫 번째 팀':'응원팀',first))
   if(duel)group.append(field('두 번째 팀',second))
   const out=el('div',null,'result50'),meta=note('')
   stage.replaceChildren(field('대회',league),group)
   if(duel)stage.append(field('비교 범위',n))
   else meta.setAttribute('role','status')
   stage.append(meta,out)
   function render(selection){
    out.replaceChildren()
    const d=data[league.value]
    if(!duel&&(!d||!first.value)){
     meta.textContent='링크에서 구단을 확인할 수 없어요. 대회와 응원팀을 직접 선택해 주세요.'
     if(!profiles)out.append(btn('다시 시도',fromSeason))
     return
    }
    meta.textContent=d.season+' 시즌 · '+d.day+' 기준 · 풋몹 경기 기록'
    if(duel)compare(d,first.value,second.value,+n.value,out)
    else agenda(d,first.value,league.value,out,index,(fresh,chosen)=>{index=fresh;render(chosen)},selection)
   }
   league.onchange=event=>{
    const options=Object.entries(data[league.value]?.teams||{}).sort((a,b)=>a[1].localeCompare(b[1],'ko'))
    for(const s of [first,second])s.replaceChildren(...options.map(([id,name])=>new Option(name,id)))
    if(!duel){
     first.disabled=!options.length
     if(invalid||first.disabled){
      first.add(new Option('응원팀 선택',''),0)
      first.value=''
     }else if(!event&&requested.length)first.value=requested[0]
     else if(league.value==='47'&&Object.hasOwn(data['47'].teams,'9825'))first.value='9825'
     render()
     return
    }
    second.selectedIndex=1
    if(league.value==='47'&&options.some(x=>x[0]==='9825')&&options.some(x=>x[0]==='8650')){first.value='9825';second.value='8650'}
    if(league.value===q.get('league')){
     if(options.some(x=>x[0]===q.get('a')))first.value=q.get('a')
     if(options.some(x=>x[0]===q.get('b')))second.value=q.get('b')
     if(first.value===second.value)second.selectedIndex=first.selectedIndex===0?1:0
    }
    render()
   }
   for(const s of [first,second])s.onchange=()=>{
    if(!duel){invalid=!first.value;render();return}
    if(first.value===second.value)(s===first?second:first).selectedIndex=s.selectedIndex===0?1:0
    render()
   }
   n.onchange=render;league.onchange()
  }catch{stage.replaceChildren(note('경기 기록을 불러오지 못했어요.'),btn('다시 시도',fromSeason))}
 }
 if(id==='rotation-plan'||id==='league-planner')planner(id==='rotation-plan')
 else fromSeason()
})()
