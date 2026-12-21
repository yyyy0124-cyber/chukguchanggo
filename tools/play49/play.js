(()=>{
 'use strict'
 const $=s=>document.querySelector(s),root=$('#play49'),tiles=$('#tiles49')
 const storage='cc.games49.v1',dayMs=86400000
 const date=(n=0)=>new Date(Date.now()+32400000+dayMs*n).toISOString().slice(0,10)
 const day=date(),game=root?.dataset.game
 const read=()=>{try{return JSON.parse(localStorage.getItem(storage)||'{}')||{}}catch{return {}}}
 const state=read()
 for(const key of ['visits','days','attempts','bets','squad'])if(!state[key]||typeof state[key]!=='object'||Array.isArray(state[key]))state[key]={}
 function save(){
  try{localStorage.setItem(storage,JSON.stringify(state));document.dispatchEvent(new Event('cc-activity108'))}
  catch{if($('#warning49'))$('#warning49').textContent='저장 공간을 사용할 수 없어 이번 기록은 창을 닫으면 사라져요.'}
 }
 if(tiles){
  const links=[...tiles.children],order=[0,1,4,2,3,5,6],controls=[...document.querySelectorAll('.top49 button')]
  function sort(i){
   const visits=a=>Number(state.visits[a.dataset.key])||0
   const sorted=i===0?order.map(j=>links[j]):i===1?links:[...links].sort((a,b)=>visits(b)-visits(a))
   tiles.replaceChildren(...sorted)
   controls.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
   $('#order49').textContent=['','12월 15일 공개 · 새 게임 6개와 기록실','이 브라우저에서 열어 본 횟수순입니다.'][i]
   for(const a of links){
    a.querySelector('small').textContent=i===2?visits(a)+'회 방문':a.dataset.tag
   }
  }
  for(const a of links)a.dataset.tag=a.querySelector('small').textContent
  controls.forEach((b,i)=>b.onclick=()=>sort(i));sort(0)
  window.addEventListener('pageshow',()=>{
   state.visits=read().visits||{}
   if(controls[2].getAttribute('aria-pressed')==='true')sort(2)
  })
  return
 }
 if(!root)return
 const stage=$('#stage49'),node=(tag,text,cls='')=>{const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;return e}
 const link=(href,text)=>{const a=node('a',text);a.href=href;return a}
 const button=(label,fn,cls='')=>{const b=node('button',label,cls);b.type='button';b.onclick=fn;return b}
 const tab=(label,on,fn)=>{const b=button(label,fn);b.setAttribute('aria-pressed',String(on));return b}
 const bar=(...kids)=>{const e=node('div',null,'bar49');e.append(...kids);return e}
 const note=t=>node('p',t,'note49')
 const format=n=>Number(n).toLocaleString('ko-KR')
 const byId=(arr,id)=>arr.find(p=>p.id===id)
 const roles={GK:'골키퍼',DF:'수비수',MF:'미드필더',FW:'공격수'}
 const nameOf={...{'daily-player':'오늘의 선수','higher-value':'몸값 대결','career-path':'이적 경로','football-exam':'능력고사'}}
 const fetchData=async path=>{
  const res=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(9500)})
  if(!res.ok)throw Error()
  return res.json()
 }
 const code=s=>{let n=17;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0}
 function mix(items,key){
  const a=[...items];let s=code(day+game+key)
  for(let i=a.length-1;i>0;i--){
   s=(Math.imul(s,1664525)+1013904223)>>>0
   const j=Math.floor(s/4294967296*(i+1));[a[j],a[i]]=[a[i],a[j]]
  }
  return a
 }
 function share(text,url=location.origin+location.pathname,label='결과 공유'){
  const wrap=bar(),msg=node('small')
  msg.setAttribute('role','status')
  wrap.append(button(label,async()=>{
   try{
    if(navigator.share){await navigator.share({title:document.title,text,url});return}
    await navigator.clipboard.writeText(text+'\n'+url);msg.textContent='결과와 링크를 복사했어요.'
   }catch(e){
    if(e.name==='AbortError')return
    const area=node('textarea');area.readOnly=true;area.value=text+'\n'+url
    wrap.replaceChildren(area);area.select()
   }
  },'primary49'),msg)
  if(label==='결과 공유')wrap.append(link('/tools/#games','다른 게임'))
  return wrap
 }
 function source(p){
  const a=link('https://www.fotmob.com/players/'+p.id,p.name+' 기록 ↗')
  a.target='_blank';a.rel='noopener noreferrer';return a
 }
 function missing(){
  stage.replaceChildren(node('h2','기록을 불러오지 못했어요.'),button('다시 시도',()=>location.reload()))
 }
 state.visits[game]=(state.visits[game]||0)+1
 state.days[day]=1
 save()
 // Keep an old tab from overwriting predictions or progress saved in another tab.
 window.addEventListener('storage',e=>{
  if(e.key!==storage&&e.key!==null)return
  Object.assign(state,{visits:{},days:{},attempts:{},bets:{},squad:{}},read())
  render()
 })
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 setInterval(()=>{if(!document.hidden&&date()!==day)location.reload()},30000)
 let players=[],level=0,render=()=>{}
 const valued=()=>players.filter(p=>p.value>0)
 function question(title,choices,answer,why,people=[],lines=[]){
  return {title,choices:mix(choices,title+answer),answer,why,people,lines}
 }
 function pick(p,salt,filter=()=>true){
  const rest=mix(players.filter(x=>x!==p&&filter(x)),salt)
  return [p,...rest.slice(0,3)].map(x=>x.name)
 }
 let routes=[]
 function korean(single){
  const eligible=routes.filter(([, ,rows])=>rows.length&&(single||new Set(rows.map(x=>x[1])).size>1))
  const offset=Math.floor(Date.parse(day)/dayMs)%eligible.length
  const pool=single?[eligible[offset]]:mix(eligible,'season').slice(0,5)
  return pool.map(([name,club,rows],i)=>{
   const stat=([year,team,n,g])=>year+' · '+team+(n==null?'':' · '+n+'경기')+(g==null?'':' '+g+'골')
   const choices=mix(routes.filter(x=>x[0]!==name&&x[1]!==club&&x[2][0]?.[1]!==rows[0][1]),'kr'+i).slice(0,3).map(x=>x[0])
   const lines=single?['최근 시즌 · '+rows[0][0]+' / '+(rows[0][2]??'–')+'경기 '+(rows[0][3]??'–')+'골',
    rows.length>1?'이전 기록 · '+stat(rows[1]):'이름 첫 글자 · '+name[0],'소속팀 · '+club]:rows.slice(0,6).reverse().map(stat)
   return question(single?'오늘의 해외파 선수는 누구일까요?':'시즌 기록으로 선수를 맞혀보세요',[name,...choices],name,name+' · '+club+'\n'+stat(rows[0]),[],lines)
  })
 }
 function daily(){
  const p=mix(players,'one')[0]
  const hints=['포지션  ·  '+roles[p.role],'국적  ·  '+p.nation,'소속팀  ·  '+p.club]
  const q=question('오늘의 주인공은 누구일까요?',pick(p,'choices',x=>x.club!==p.club),p.name,
    p.nation+' · '+p.club+' · '+roles[p.role],[p],hints)
  return [q]
 }
 function values(){
  const all=mix(valued(),'euros'),out=[]
  while(out.length<5&&all.length>=2){
   const x=all.pop(),y=all.pop()
   if(x.value===y.value)continue
   const winner=x.value>y.value?x:y
   out.push(question('누구의 시장가치가 더 높을까요?',[x.name,y.name],winner.name,
    [x,y].map(p=>p.name+'  €'+format(p.value)).join('\n'),[x,y]))
  }
  return out
 }
 function careers(){
  const pool=players.filter(p=>p.moves.length>=2)
  return mix(pool,'moves').slice(0,5).map((p,i)=>question('이 이적 기록의 주인공은?',pick(p,'route'+i,x=>x.moves.length>=2&&x.club!==p.club),p.name,p.nation+' · '+roles[p.role]+' · '+p.club,[p],p.moves.map(([t,a,b])=>t.replace('-','.')+'   '+a+' → '+b)))
 }
 function exam(){
  const out=[],pool=mix(players,'level'+level)
  const tactics=mix([
   ['공을 잃은 직후 상대를 압박해 바로 되찾는 전술은?','카운터 프레싱','오버래핑','로테이션','지역 방어','공을 잃었을 때 상대가 공격을 전개하기 전에 압박해요.'],
   ['측면 수비수가 공을 가진 동료 바깥쪽으로 앞질러 뛰는 움직임은?','오버래핑','언더래핑','스위칭','맨마킹','바깥으로 돌아가면 오버래핑, 안쪽으로 파고들면 언더래핑이에요.'],
   ['중앙 공격수가 중원으로 내려와 수비수를 유인하는 역할은?','가짜 9번','윙백','스위퍼','수비형 미드필더','공격수가 비운 공간을 동료가 파고들 수 있어요.'],
   ['상대 선수를 한 명씩 전담하지 않고 각자 맡은 공간을 지키는 수비는?','지역 방어','대인 방어','오버래핑','역습','공과 동료의 위치에 맞춰 맡은 구역을 지켜요.'],
   ['터치라인 부근에서 중앙 쪽으로 좁혀 들어오는 측면 수비수는?','인버티드 풀백','타깃형 공격수','스위퍼 키퍼','가짜 9번','공격을 전개할 때 중앙에 숫자를 보태는 역할이에요.'],
   ['골라인 근처에서 뒤따라 들어오는 동료에게 뒤로 내주는 패스는?','컷백','스루패스','로빙 패스','전환 패스','상대 골문 가까이까지 들어간 뒤 뒤쪽으로 공을 내줘요.']
  ],'tactics')
  for(let i=0;i<10;i++){
   const p=pool[i],key=i+'-'+level
   const fact=(field,label)=>{
    const answer=p[field],wrong=[...new Set(pool.map(x=>x[field]).filter(v=>v!==answer))]
    out.push(question(p.name+'의 '+label+'?', [answer,...mix(wrong,key).slice(0,3)],answer,p.nation+' · '+p.club+' · '+roles[p.role],[p]))
   }
   const math=(q,n,why)=>out.push(question(q,[n,n+1,n-1,n+3].map(String),String(n),why))
   const a=2+code(day+key)%6,b=1+code(key+day)%4
   if(level===0){
    if(i%3===0)fact('nation','국적은')
    if(i%3===1)fact('club','소속팀은')
    if(i%3===2)math(a+'승 '+b+'무 1패를 기록한 팀의 승점은?',3*a+b,'승리 3점, 무승부 1점, 패배 0점으로 계산해요. '+a+' × 3 + '+b+' = '+(3*a+b))
   }else if(level===1){
    if(i%3===0)out.push(question(p.name+'의 주 포지션은?',Object.values(roles),roles[p.role],p.club+' · '+roles[p.role],[p]))
    if(i%3===1)math((a*3+b)+'득점 '+b+'실점 팀의 득실차는?',a*3,'득점에서 실점을 빼면 '+a*3+'골이에요.')
    if(i%3===2){
     const [title,right,b,c,d,why]=tactics[Math.floor(i/3)]
     out.push(question(title,[right,b,c,d],right,why))
    }
   }else{
    if(i%2===0){
     const group=mix(valued(),key).filter((x,j,arr)=>arr.findIndex(y=>x.value===y.value)===j).slice(0,4)
     const best=group.reduce((a,b)=>a.value>b.value?a:b)
     out.push(question('네 선수 중 추정 시장가치가 가장 높은 선수는?',group.map(x=>x.name),best.name,group.map(x=>x.name+'  €'+format(x.value)).join('\n'),group))
    }else if(i%4===1){
     const n=a+8
     math(n+'개 팀이 서로 한 번씩 만날 때 대회 전체 경기 수는?',n*(n-1)/2,'각 대진이 두 번 세어지므로 '+n+' × '+(n-1)+' ÷ 2로 계산해요.')
    }else{
     const x=pool.filter(x=>x.moves.length>=2)[i],m=x.moves.at(-1),wrong=[...new Set(pool.map(v=>v.club).filter(v=>v!==m[1]))]
     out.push(question(x.name+'의 '+m[0].replace('-','.')+' 이적 직전 구단은?',[m[1],...mix(wrong,key).slice(0,3)],m[1],m[1]+' → '+m[2],[x]))
    }
   }
  }
  return out
 }
 const levels=['입문','중급','고급']
 const label=()=>nameOf[game]+(game==='football-exam'?' · '+levels[level]:'')
 function quiz(){
  const examMode=game==='football-exam',single=game==='daily-player',hi=game==='higher-value'
  const extra=level===3
  const key=day+'/'+game+'/'+level
  const questions=extra?(state.attempts[key]?.set||korean(single)):({'daily-player':daily,'higher-value':values,'career-path':careers,'football-exam':exam})[game]()
  const a=state.attempts[key]||{...(extra?{set:questions}:{}),i:0,hints:1,points:0,answers:[],title:label()+(extra?' · 해외파':''),day}
  const max=single?100:questions.length,done=a.i>=questions.length
  stage.replaceChildren()
  if(routes.length)stage.append(bar(tab(single?'세계 축구':'이적 경로',!extra,()=>{level=0;quiz()}),tab(single?'오늘의 해외파':'해외파 시즌 기록',extra,()=>{level=3;quiz()})))
  if(examMode)stage.append(bar(...levels.map((l,n)=>tab(l,n===level,()=>{level=n;quiz()}))))
  const status=node('div',null,'status49')
  status.append(node('b',day.replaceAll('-','.')),node('span',single?'힌트 '+a.hints+' / 3':Math.min(questions.length,a.i+1)+' / '+questions.length+'　정답 '+a.points))
  const progress=node('progress');progress.max=questions.length;progress.value=a.answers.length
  progress.setAttribute('aria-label','풀이 진행률');stage.append(status,progress)
  const store=()=>{state.attempts[key]=a;save();quiz()}
  if(done){
   const score=Math.round(100*a.points/max),grade=score>=90?'S':score>=80?'A':score>=60?'B':score>=40?'C':'D'
   const text=single?score+'점':examMode?score+'점 · '+grade+'등급':a.points+' / '+max+' 정답'
   stage.append(node('h2',text,'score49'),note(single?'첫 힌트 100점 · 두 번째 70점 · 세 번째 40점':'오늘의 첫 도전 결과예요. 한국시간 자정에 새 문제가 열려요.'))
   if(examMode)stage.append(note('S 90점 이상 · A 80점 · B 60점 · C 40점 · D 40점 미만'))
   stage.append(link('/tools/my-records/#missions51','주간 미션과 레벨 확인 →'),share('축구창고 '+label()+' '+day+' · '+text))
   if(examMode){
    const groups={}
    questions.forEach((q,j)=>{
     const type=q.people.length?'선수 정보':/^\d+$/.test(q.answer)?'기록 계산':'전술'
     const v=groups[type]??=[0,0]
     v[1]++;if(q.answer===a.answers[j])v[0]++
    })
    stage.append(node('h3','영역별 정답 수'),stats(Object.entries(groups).map(([k,[n,m]])=>[k,n+' / '+m])))
    const errors=questions.filter((q,i)=>q.answer!==a.answers[i])
    if(errors.length){
     const review=node('details');review.append(node('summary','틀린 '+errors.length+'문제 복습하기'))
     for(const q of errors){
      const hint=note(''),line=bar()
      for(const ans of q.choices)line.append(button(ans,()=>{hint.textContent=ans===q.answer?'정답 · '+q.why:'다시 골라보세요.'}))
      review.append(node('h3',q.title),line,hint)
     }
     stage.append(review,note('복습 결과는 첫 점수에 반영되지 않아요.'))
    }
   }
   const details=node('details');details.append(node('summary','정답과 해설 다시 보기'))
   questions.forEach((q,j)=>details.append(node('h3',(j+1)+'. '+q.title),node('p','내 선택 '+a.answers[j]+' · 정답 '+q.answer+'\n'+q.why)))
   stage.append(details)
  }else{
   const q=questions[a.i],chosen=a.answers[a.i]
   stage.append(node('h2',q.title))
   for(const line of q.lines.slice(0,single?a.hints:10))stage.append(node('div',line,'hint49'))
   if(single&&!chosen)stage.append(note('지금 맞히면 '+[100,70,40][a.hints-1]+'점'),...(a.hints<3?[button('힌트 하나 더',()=>{a.hints++;store()})]:[]))
   const answers=node('div',null,'options49'+(hi?' duel49':''))
   for(const text of q.choices){
    const b=button(text,()=>{
     if(a.answers.length!==a.i||date()!==day)return
     a.answers.push(text)
     if(text===q.answer)a.points+=single?[100,70,40][a.hints-1]:1
     if(a.answers.length===questions.length){a.result=Math.round(a.points*100/max);a.end=true}
     store()
    })
    if(hi){
     const p=q.people.find(p=>p.name===text)
     b.prepend(node('small',roles[p.role]));b.append(node('small',p.club))
    }
    if(chosen){
     b.disabled=true
     if(text===q.answer)b.className='yes49'
     else if(text===chosen)b.className='no49'
    }
    answers.append(b)
   }
   stage.append(answers)
   if(chosen){
    const info=node('div',null,'feedback49')
    info.append(node('b',chosen===q.answer?'정답이에요!':'정답은 '+q.answer),node('p',q.why))
    if(q.people.length)info.append(bar(...q.people.map(source)))
    stage.append(info,button(a.i+1===questions.length?'결과 보기 →':'다음 문제 →',()=>{a.i++;store()},'primary49'))
   }
  }
  if(extra){stage.append(note('축구창고 기록실 · 성인팀 공식전 기준. 같은 시즌에 이적한 경우 구단별로 표시해요.'));return}
  stage.append(note((game==='career-path'?'임대·복귀를 포함한 이적 기록 일부예요. ':'')+'선수 정보는 2026.12.15 풋몹 기준.'+(hi||examMode?' 몸값은 2026.12.01 기준 SciSports의 유로화 시장가치 추정치예요.':'')))
 }
 const leagues={47:'프리미어리그',54:'분데스리가',55:'세리에 A',87:'라리가',53:'리그 1',9080:'K리그1',9116:'K리그2',42:'챔피언스리그',73:'유로파리그',130:'MLS',223:'J1리그'}
 let games=[],filter='',showMine=false,count=10,busy=false,ready=false
 const outcomes=['홈승','무승부','원정승']
 const focusGame=new URLSearchParams(location.search).get('game')
 const challenge=/^#pick=([012])$/.exec(location.hash)
 let reportSeason=''
 function seasonReport(){
  const box=node('section',null,'missions51'),bets=Object.values(state.bets)
  box.append(node('h3','시즌별 승부예측 성적표'))
  if(!bets.length){box.append(note('첫 예측을 남기면 이 기기에 시즌별 기록이 쌓여요.'));return box}
  const key=b=>String(b.season||'시즌 미확인')
  const seasons=[...new Set(bets.map(key))].sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))
  const select=node('select'),body=node('div')
  select.setAttribute('aria-label','성적표 시즌')
  for(const s of seasons)select.add(new Option(s,s))
  select.value=seasons.includes(reportSeason)?reportSeason:seasons.find(s=>/^\d/.test(s))||seasons[0]
  select.onchange=()=>{
   reportSeason=select.value
   const all=bets.filter(b=>key(b)===reportSeason),done=all.filter(b=>Number.isInteger(b.outcome))
   const hits=list=>list.filter(b=>b.pick===b.outcome).length
   const rate=list=>list.length?Math.round(100*hits(list)/list.length)+'%':'–'
   body.replaceChildren(stats([['적중률',rate(done)],['적중 / 종료',hits(done)+' / '+done.length],['미채점',String(all.length-done.length)]]))
   for(const code of new Set(all.map(b=>b.code))){
    const d=done.filter(b=>b.code===code)
    body.append(bar(node('b',leagues[code]||'기타'),node('span',hits(d)+' / '+d.length+' 적중 · '+rate(d))))
   }
   body.append(note('종료된 경기만 집계해요. 시즌을 확인할 수 없는 과거 예측은 따로 모았어요.'))
  }
  select.onchange();box.append(select,body);return box
 }
 function summary(){
  const settled=Object.values(state.bets).filter(b=>Number.isInteger(b.outcome)).sort((a,b)=>a.t.localeCompare(b.t)||a.id-b.id)
  let wins=0,streak=0,best=0
  for(const b of settled){
   if(b.pick===b.outcome){wins++;streak++;best=Math.max(best,streak)}else streak=0
  }
  return {n:settled.length,wins,streak,best,rate:settled.length?Math.round(wins*100/settled.length)+'%':'–'}
 }
 const stats=values=>{
  const grid=node('div',null,'numbers49')
  for(const [name,v] of values){
   const cell=node('span');cell.append(node('b',v),node('small',name));grid.append(cell)
  }
  return grid
 }
 function predict(){
  const res=summary(),total=Object.keys(state.bets).length
  stage.replaceChildren(stats([['적중률',res.rate],['적중 / 종료',res.wins+' / '+res.n],['현재 연승',res.streak]]))
  const select=node('select');select.setAttribute('aria-label','대회 선택')
  select.add(new Option('전체 대회',''))
  for(const [k,v] of Object.entries(leagues))select.add(new Option(v,k))
  select.value=filter;select.onchange=()=>{filter=select.value;count=10;predict()}
  const mode=mine=>{showMine=mine;count=10;predict()}
  stage.append(bar(tab('예정 경기',!showMine,()=>mode(false)),tab('내 예측 '+total,showMine,()=>mode(true)),select))
  if(showMine)stage.append(seasonReport())
  const list=(showMine?Object.values(state.bets).sort((a,b)=>b.t.localeCompare(a.t)):games.filter(g=>g.start>Date.now()&&!g.closed)).filter(g=>!filter||g.code===filter)
  if(focusGame&&!showMine&&!filter&&ready){
   const index=list.findIndex(x=>x.id===focusGame)
   if(index===-1)stage.append(note('선택한 경기는 마감됐거나 일정을 확인할 수 없어요.'))
   else list.unshift(...list.splice(index,1))
  }
  if(!ready)stage.append(note('일정을 불러오지 못했어요. 저장된 예측은 그대로 유지됩니다.'),button('다시 확인',refresh))
  else if(!list.length)stage.append(note(showMine?'저장한 예측이 없습니다.':'등록된 예정 경기가 없습니다.'))
  for(const g of list.slice(0,count)){
   const box=node('section',null,'fixture49')
   const saved=state.bets[g.id],locked=Date.now()>=g.start||g.closed||!ready||!games.some(x=>x.id===g.id)
   if(g.id===focusGame)box.append(node('b','선택한 경기','selected51'))
   if(g.id===focusGame&&challenge&&!locked)box.append(note('친구의 예측 · '+outcomes[challenge[1]]+'　내 예측을 골라 보세요.'))
   box.append(node('small',leagues[g.code]+' · '+g.t.slice(5).replace('T',' ').replace('-','.')+' 한국시간'))
   const teams=node('h3')
   teams.append(node('span',g.home),node('b',g.score?.replace('-','–')||'VS'),node('span',g.away));box.append(teams)
   if(locked){
    const result=Number.isInteger(saved?.outcome)?(saved.outcome===saved.pick?'적중':'실패'):'기록 확인 중'
    box.append(note('선택 '+outcomes[saved?.pick]+' · '+result))
   }else{
    const invite=node('div')
    function challengeLink(i){
     const url=location.origin+'/tools/predict/?game='+g.id+'#pick='+i
     invite.replaceChildren(share(g.home+' vs '+g.away+' · 내 예측은 '+outcomes[i]+'! 누구에게 한 표 줄래?',url,'이 경기 예측 공유'))
    }
    if(saved&&outcomes[saved.pick])challengeLink(saved.pick)
    const buttons=outcomes.map((label,i)=>tab(label,saved?.pick===i,()=>{
     if(Date.now()>=g.start||g.closed){predict();return}
     const pickedAt=Date.now(),n=Math.floor((pickedAt+32400000)/dayMs),before=state.bets[g.id]
     const past=Array.isArray(before?.days108)?before.days108:before?[Math.floor((before.pickedAt+32400000)/dayMs)]:[]
     const days108=[...new Set([...past.filter(x=>Number.isInteger(x)&&x>=n-13&&x<=n),n])]
     state.bets[g.id]={...g,pick:i,pickedAt,days108}
     save()
     buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
     msg.textContent=label+' 저장 완료'
     challengeLink(i)
     stage.querySelector('.bar49 button:nth-child(2)').textContent='내 예측 '+Object.keys(state.bets).length
    }))
    const msg=node('small',saved?'내 선택 · '+outcomes[saved.pick]:'')
    box.append(bar(...buttons),msg,invite)
   }
   stage.append(box)
  }
  if(list.length>count)stage.append(button('10경기 더 보기',()=>{count+=10;predict()}))
  stage.append(note('홈팀이 왼쪽입니다. 킥오프 전에만 선택을 바꿀 수 있어요. 풋몹에서 수집한 대회 달력의 종료 점수로 채점하며 연장전은 포함하고 승부차기 득점은 제외해요. 취소되거나 확인되지 않은 경기는 집계에서 제외합니다.'))
 }
 async function refresh(){
  if(busy)return
  if(game==='my-records'&&!Object.keys(state.bets).length){ready=true;render();return}
  busy=true
  try{
   const all=await fetchData('/teams/data41/season47/calendar.json')
   const next=[]
   for(const [code,d] of Object.entries(all)){
    if(!leagues[code])continue
    for(const [t,h,a,score,key] of d.games){
     const id=String(key),start=Date.parse(t+':00+09:00')
     if(!/^\d+$/.test(id)||!Number.isFinite(start)||!d.teams[h]||!d.teams[a]||h===a)continue
     const g={id,code,t,h,a,season:d.season,home:d.teams[h],away:d.teams[a],start,score,closed:!!score}
     const b=state.bets[id]
     if(b&&b.h===h&&b.a===a&&b.code===code&&b.pickedAt<start){
      Object.assign(b,g)
      if(start<=Date.now()&&/^\d{1,2}-\d{1,2}$/.test(score)){
       const [x,y]=score.split('-').map(Number)
       b.outcome=x===y?1:x>y?0:2
      }else delete b.outcome
     }else if(b){b.closed=true;delete b.outcome}
     if(!score&&start>Date.now())next.push(g)
    }
   }
   games=next.sort((a,b)=>a.start-b.start);ready=true
   save()
  }catch{ready=false}
  busy=false;render()
 }
 const prices=p=>p.value?Math.min(22,Math.max(3,Math.round(3+Math.sqrt(p.value/500000)))):5
 const shapes={'4-3-3':[4,3,3],'4-4-2':[4,4,2],'3-5-2':[3,5,2],'4-2-3-1':[4,5,1]}
 let active='',notice=''
 function squad(){
  const s=state.squad
  if(!Object.hasOwn(shapes,s.shape))s.shape='4-3-3'
  if(!s.picks)s.picks={}
  const [df,mf,fw]=shapes[s.shape]
  const limits={GK:1,DF:df,MF:mf,FW:fw}
  const members=Object.values(s.picks).map(id=>byId(players,id)).filter(Boolean)
  const budget=[70,100,130].includes(s.budget)?s.budget:100
  const balance=budget-members.reduce((v,p)=>v+prices(p),0)
  const filled=members.length===11
  const slots=Object.entries(limits).flatMap(([r,n])=>Array.from({length:n},(_,j)=>r+j))
  if(!slots.includes(active))active=slots.find(k=>!s.picks[k])||'FW0'
  const pos=active.slice(0,2),prior=byId(players,s.picks[active])
  const select=node('select');select.setAttribute('aria-label','포메이션')
  for(const k of Object.keys(shapes))select.add(new Option(k,k))
  select.value=s.shape
  select.onchange=()=>{
   s.shape=select.value
   const [d,m,f]=shapes[s.shape]
   for(const [role,n] of Object.entries({DF:d,MF:m,FW:f}))for(let i=n;i<6;i++)delete s.picks[role+i]
   active='';notice='새 포메이션에서 자리가 없는 선수만 제외했어요.';save();squad()
  }
  const reset=button('비우기',()=>{
   reset.replaceWith(button('선발 전체 비우기',()=>{s.picks={};notice='';active='';save();squad()}),button('취소',squad))
  })
  const budgets=[70,100,130].map((v,i)=>tab(['절약','기본','자유'][i]+' '+v+'P',budget===v,()=>{
   if(v<budget-balance){notice='선발 비용이 '+v+'P를 넘어요. 선수를 먼저 교체해 주세요.';squad();return}
   s.budget=v;notice='';save();squad()
  }))
  stage.replaceChildren(bar(...budgets),bar(select,node('strong',members.length+'/11 · 잔여 '+balance+'P'),reset))
  const pitch=node('div',null,'pitch49')
  const row=(r,n,start=0)=>{
   const line=node('div')
   for(let j=0;j<n;j++){
    const slot=r+(j+start),p=byId(players,s.picks[slot])
    const b=tab('',active===slot,()=>{notice='';active=slot;squad()})
    b.append(node('b',p?prices(p)+'P':'+'),node('span',p?p.name:r))
    b.setAttribute('aria-label',roles[r]+' '+(j+start+1)+' '+(p?.name||'선택'))
    if(p)b.classList.add('picked49')
    line.append(b)
   }
   pitch.append(line)
  }
  row('FW',fw)
  if(s.shape==='4-2-3-1'){row('MF',3);row('MF',2,3)}else row('MF',mf)
  row('DF',df);row('GK',1);stage.append(pitch)
  if(notice)stage.append(note(notice))
  if(filled&&balance>=0){
   s.completed=true;save()
   stage.append(node('h2','선발 11명 완성!'),share('축구창고 '+s.shape+' · '+(budget-balance)+' / '+budget+'P\n'+members.map(p=>p.name).join(' · ')))
  }
  const input=node('input');input.type='search';input.placeholder=roles[pos]+' 이름·구단 검색';input.setAttribute('aria-label',input.placeholder)
  const list=node('div',null,'pool49')
  const choose=p=>{
   if(p)s.picks[active]=p.id
   else delete s.picks[active]
   notice=''
   if(p)active=slots.find(k=>!s.picks[k]&&k.startsWith(pos))||slots.find(k=>!s.picks[k])||active
   save();squad()
  }
  function choices(){
   list.replaceChildren()
   const people=players.filter(p=>p.role===pos&&!members.includes(p)&&(p.name+p.club).replaceAll(' ','').includes(input.value.replaceAll(' ',''))).sort((a,b)=>prices(a)-prices(b)||a.name.localeCompare(b.name,'ko'))
   for(const p of people){
    const b=button('',()=>choose(p))
    b.append(node('b',p.name),node('small',p.club),node('strong',prices(p)+'P'))
    b.disabled=prices(p)>balance+(prior?prices(prior):0)
    list.append(b)
   }
   if(!people.length)list.append(note('조건에 맞는 선수가 없어요.'))
  }
  const sub=bar(node('h3',roles[pos]+(prior?' · '+prior.name:' 선택')))
  if(prior)sub.append(button('선수 빼기',()=>choose(null)))
  const auto=button('남은 자리 자동 완성',()=>{
   const free=players.filter(p=>!members.includes(p)).sort((a,b)=>prices(a)-prices(b))
   const picks={...s.picks};let left=balance
   for(const slot of slots.filter(k=>!picks[k])){
    const index=free.findIndex(p=>slot.startsWith(p.role))
    if(index<0||prices(free[index])>left){notice='남은 예산이 부족해요. 선수를 빼거나 더 저렴한 선수로 바꿔주세요.';squad();return}
    const [p]=free.splice(index,1);left-=prices(p);picks[slot]=p.id
   }
   s.picks=picks;notice='남은 자리를 비용이 낮은 선수부터 채웠어요.';save();squad()
  })
  if(!filled)stage.append(auto)
  stage.append(sub,input,list,note('선수를 누르면 해당 자리에 배치돼요. 포인트는 게임용으로 실제 이적료와 다릅니다. 2026.12.15 풋몹 주 포지션 기준.'))
  input.oninput=choices;choices()
 }
 function records(){
  const results=Object.values(state.attempts).filter(a=>a.end)
  let streak=0
  while(state.days[date(-streak)]&&streak<5000)streak++
  const s=summary(),title=node('h2','나의 경기장')
  const week=date(-((new Date(day).getUTCDay()+6)%7))
  const weekResults=results.filter(a=>a.day>=week&&a.day<=day)
  const answered=[...new Set(results.map(a=>a.day))].sort()
  const weeklyDays=answered.filter(d=>d>=week&&d<=day)
  let run=0,bestRun=0,previous=''
  for(const d of answered){
   run=Date.parse(d)-Date.parse(previous)===dayMs?run+1:1
   previous=d;bestRun=Math.max(run,bestRun)
  }
  const todayDone=answered.includes(day)
  if(!todayDone&&!answered.includes(date(-1)))run=0
  const xp=results.reduce((n,a)=>n+10+(a.result===100?10:0),0)+answered.length*5
  const level=Math.floor(xp/100)+1
  const goals=[
   ['3일 도전',weeklyDays.length,3,'daily-player'],
   ['퀴즈 5회 완료',weekResults.length,5,'football-exam'],
   ['80점 이상 2회',weekResults.filter(a=>a.result>=80).length,2,'higher-value']
  ]
  const weekBox=node('section',null,'missions51'),meter=node('progress')
  weekBox.id='missions51';meter.value=xp%100;meter.max=100;meter.setAttribute('aria-label','다음 레벨까지 경험치')
  weekBox.append(node('h3','레벨 '+level+' · '+xp+' XP'),meter,note('다음 레벨까지 '+(100-xp%100)+' XP · 퀴즈 완료 10, 만점 추가 10, 하루 첫 완료 5 XP'),node('b','연속 도전 '+run+'일 · 최고 '+bestRun+'일'),node('h3','주간 미션 · '+week.slice(5).replace('-','.')+' 시작'))
  for(const [title,count,target,slug] of goals){
   const a=link('/tools/'+slug+'/','');a.className='record49'
   a.append(node('span',title),node('b',count>=target?'★ 완료':count+' / '+target+' →'));weekBox.append(a)
  }
  weekBox.append(note('매주 월요일 한국시간 0시에 미션이 초기화돼요. 퀴즈를 끝까지 풀면 연속 도전이 이어져요.'))
  const best=results.reduce((v,a)=>Math.max(v,a.result),0)
  stage.replaceChildren(title,stats([['연속 출석',streak+'일'],['도전 완료',results.length+'회'],['최고 점수',results.length?best+'점':'–']]))
  stage.append(weekBox,node('h3','승부예측'),stats([['적중률',s.rate],['채점 완료',s.n+'경기'],['최다 연승',s.best+'회']]),link('/tools/predict/','내 예측 확인 →'))
  if(!ready)stage.append(note('저장된 기록 기준 · 새 결과를 확인하지 못했어요.'))
  stage.append(seasonReport(),node('h3','달성한 업적'))
  const medals=node('div',null,'medals49')
  for(const [name,test] of [['첫 퀴즈 완료',results.length],['7일 연속 도전',bestRun>=7],['레벨 5',level>=5],['만점 달성',best===100],['3일 연속 출석',streak>=3||Object.keys(state.days).some(d=>[1,2].every(n=>state.days[new Date(Date.parse(d)-n*dayMs).toISOString().slice(0,10)]))],['스쿼드 완성',state.squad.completed],['첫 적중',s.wins],['3연승',s.best>=3]]){
   medals.append(node('span',(test?'★ ':'☆ ')+name,test?'earned49':''))
  }
  stage.append(medals,node('h3','게임별 최고 기록'))
  for(const [id,name] of Object.entries(nameOf)){
   const all=results.filter(a=>a.title.startsWith(name)),top=all.length?Math.max(...all.map(x=>x.result))+'점':'도전하기'
   const a=link('/tools/'+id+'/','');a.className='record49';a.append(node('span',name),node('b',top+' ↗'));stage.append(a)
  }
  stage.append(share('축구창고 · 연속 출석 '+streak+'일 · 퀴즈 '+results.length+'회 완료 · 승부예측 '+s.wins+'경기 적중'))
 }
 async function init(){
  if(game==='predict'||game==='my-records'){
   render=game==='predict'?predict:records
   await refresh()
   if(location.hash==='#missions51')document.getElementById('missions51')?.scrollIntoView({block:'start'})
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
   setInterval(()=>{if(!document.hidden)refresh()},300000)
   setInterval(()=>{if(game==='predict'&&games.some(g=>!g.closed&&g.start<=Date.now())){games.forEach(g=>{if(g.start<=Date.now())g.closed=true});predict()}},1000)
  }else{
   players=await fetchData('/tools/play49/players.json')
   if(!players?.length)throw Error()
   if(game==='daily-player'||game==='career-path'){
    const data=await fetchData('/records/routes104.json').catch(()=>null)
    if(data&&Object.keys(data).length>=10)routes=Object.values(data)
   }
   render=game==='squad-budget'?squad:quiz
   render()
  }
 }
 init().catch(missing)
})()
