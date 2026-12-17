(()=>{
 'use strict'
 const el=(tag,cls,text)=>{
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(text!=null)n.textContent=text
  return n
 }
 const pair=(items,side)=>items.filter(x=>x[0]===side)
 const goal=e=>['득점','PK 득점','자책골'].includes(e[3])
 const when=e=>e[0]+(e[1]?'+'+e[1]:'')+'′'
 const name=(r,p)=>r.kr?.find(x=>x[1]===p[1])?.[2]||window.ccPlayerName?.(p[2])||p[2]
 const validPair=v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isInteger(n)&&n>=0)
 function eventsFor(r){
  const count=[0,0],events=[...r.events].sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  for(const e of events)if(goal(e))count[e[2]]++
  const complete=r.complete!==false&&validPair(r.score)&&r.score.join()===count.join()
  return {...r,complete,events:complete?events:events.filter(e=>!goal(e))}
 }
 function fold(host,slot,label){
  const d=el('details','fold38 match76')
  d.dataset.slot=slot
  d.append(el('summary','',label));host.append(d)
  return d
 }
 function select(label,options,value,onchange){
  const s=el('select')
  s.setAttribute('aria-label',label)
  for(const [id,text] of options)s.add(new Option(text,id))
  s.value=value
  s.onchange=()=>onchange(s.value)
  return s
 }
 function buttons(labels,label,state,key,draw){
  const group=el('div','bar38')
  group.setAttribute('role','group');group.setAttribute('aria-label',label)
  function mark(){[...group.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===state[key]))}
  labels.forEach((t,i)=>{
   const b=el('button','',t);b.type='button'
   b.onclick=()=>{state[key]=i;mark();draw()}
   group.append(b)
  })
  mark();return group
 }
 function timeline(r,host,state){
  const d=fold(host,'events','경기 타임라인')
  const list=el('div','log38'),filters=el('div','filters76'),total=el('small','muted38')
  total.setAttribute('aria-live','polite')
  const count=[0,0]
  const rows=r.events.map(e=>{
   const type=goal(e)?1:e[3]==='교체'?2:3
   if(type===1)count[e[2]]++
   return {e,type,score:type===1?count.join(' – '):''}
  })
  function draw(){
   const filtered=rows.filter(({e,type})=>(!state.type||type===state.type)&&(state.side==='all'||e[2]===+state.side))
   if(state.order==='desc')filtered.reverse()
   const frag=document.createDocumentFragment()
   for(const {e,score,type} of filtered){
    const [,,side,label,player,other]=e
    const row=el('div',score?'goal38':label.includes('퇴장')?'red38':label==='경고'?'yellow38':'sub38')
    const body=el('div')
    if(score)body.append(el('strong','score76',score))
    body.append(el('small','',r.names[side]+' · '+label),el('b','',player+(type===2?' 투입':'')))
    if(other)body.append(el('span','',type===2?other+' 아웃':'도움  '+other))
    row.append(el('time','',when(e)),el('i'),body);frag.append(row)
   }
   total.textContent=filtered.length+'건'
   if(!filtered.length)frag.append(el('p','muted38','해당하는 장면이 없습니다.'))
   list.replaceChildren(frag)
  }
  filters.append(select('타임라인 팀',[['all','두 팀 모두'],...r.names.entries()],state.side,v=>{state.side=v;draw()}),
   select('시간 순서',[['asc','시간순'],['desc','최신순']],state.order,v=>{state.order=v;draw()}),total)
  d.append(buttons(['전체','득점','교체','카드'],'장면 종류',state,'type',draw),filters)
  if(!r.complete)d.append(el('p','muted38','득점 기록과 스코어를 대조하고 있습니다.'))
  d.append(list);draw()
 }
 // Use the provider's regulation minute. Stoppage time belongs to the period that just ended.
 function analysis(r,host){
  if(r.state!=='post')return
  const shots=(r.shots||[]).filter(s=>[0,1].includes(s[0])&&s[1]>=0&&s[1]<=105&&s[2]>=0&&s[2]<=68&&Number.isFinite(s[3]))
  const extra=r.decision?.extra||r.events.some(e=>e[0]>90)||shots.some(s=>s[3]>90)
  const goals=r.events.filter(goal)
  const totals=r.teamStats||{}
  if(!r.complete&&!shots.length&&!validPair(totals['슈팅']))return
  const d=fold(host,'analysis',r.complete||shots.length?'경기 분석 · 전후반 비교':'경기 분석')
  const grid=el('div','split76')
  const row=(label,a,b)=>{
   const line=el('div')
   line.append(el('b','',a),el('span','',label),el('b','',b))
   grid.append(line)
  }
  row('구간별 기록',...r.names)
  const halves=extra?[[0,45,'전반'],[45,90,'후반'],[90,120,'연장']]:[[0,45,'전반'],[45,90,'후반']]
  for(const [start,end,title] of halves){
   const inside=m=>(!start||m>start)&&(m<=end||end===120)
   const tally=[0,1].map(i=>goals.filter(e=>e[2]===i&&inside(e[0])).length)
   if(r.complete)row(title+' 득점',...tally)
   if(shots.length){
    const tries=[0,1].map(i=>shots.filter(s=>s[0]===i&&inside(s[3])).length)
    row(title+' 슈팅*',...tries)
    const bar=el('div','bar76')
    for(const value of tries){
     const part=el('i');part.style.flexGrow=value;bar.append(part)
    }
    grid.append(bar)
   }
  }
  if(shots.length)row('박스 안 슈팅*',...[0,1].map(i=>pair(shots,i).filter(s=>s[1]>=88.5&&Math.abs(s[2]-34)<=20.16).length))
  d.append(grid)
  if(r.complete&&(goals.length||r.decision?.shootout)){
   const ht=[0,1].map(i=>goals.filter(e=>e[2]===i&&e[0]<=45).length)
   const final=r.score,delta=ht[0]-ht[1],end=final[0]-final[1]
   const finish=r.decision?.shootout?'승부차기 전 ':extra?'연장 종료 ':'경기 종료 '
   let note='전반 종료 '+ht.join('–')+'  ·  '+finish+final.join('–')
   if(delta*end<0)note+='  ·  '+r.names[Number(end<0)]+' 역전승'
   else if(delta&&!end)note+='  ·  '+r.names[Number(delta>0)]+' 동점'
   d.append(el('p','note76',note))
  }
  const pens=r.decision?.pens
  if(validPair(pens)&&pens[0]!==pens[1]){
   row('승부차기',...pens)
   d.append(el('p','note76',r.names[Number(pens[1]>pens[0])]+' 승부차기 승리 · '+pens.join('–')))
  }
  if(validPair(totals['슈팅'])&&validPair(totals['유효 슈팅'])){
   const tries=totals['슈팅'],target=totals['유효 슈팅']
   if(tries.every((n,i)=>n>=target[i])){
    row('전체 슈팅',...tries)
    row('유효 슈팅 비율',...tries.map((n,i)=>n?Math.round(target[i]*100/n)+'%':'–'))
   }
  }
  if(shots.length)d.append(el('small','muted38','* 슈팅맵에 위치가 표시된 슈팅만 집계해 전체 기록과 다를 수 있습니다. 자책골과 승부차기는 제외됩니다.'))
 }
 const metrics=[[3,'평점'],[4,'출전 시간'],[8,'득점'],[9,'도움'],[6,'슈팅'],[5,'패스 성공률'],[7,'터치'],[10,'기대득점'],[11,'상대 박스 터치']]
 function format(p,i){
  const n=p?.[i]
  if(!Number.isFinite(n))return '–'
  return i===3?n.toFixed(1):i===10?n.toFixed(2):n+(i===5?'%':i===4?'분':'')
 }
 function ratings(r,host,state){
  const d=fold(host,'ratings','선수 평점과 세부 기록')
  const table=el('div','sheet38'),tools=el('div','filters76'),compare=el('div','compare76')
  // A number of lower division players have a placeholder ID of zero.
  const players=new Map(r.stats.map(p=>[JSON.stringify([p[0],p[1],p[2]]),p]))
  const picks=state.picks
  for(let i=0;i<2;i++)if(!players.has(picks[i]))picks[i]=''
  function comparePlayers(){
   const labels=el('div','pick76')
   const grid=el('div','split76')
   const selected=picks.map(key=>players.get(key))
   for(let i=0;i<2;i++){
    const opts=[['',i?'비교 선수 선택':'선수 선택']]
    for(const [id,p] of players)if(picks[1-i]!==id)opts.push([id,name(r,p)+' · '+r.names[p[0]]])
    const picker=select('비교 선수 '+(i+1),opts,picks[i],key=>{
     picks[i]=key;comparePlayers();draw()
     compare.querySelectorAll('select')[i].focus({preventScroll:true})
    })
    labels.append(picker)
   }
   compare.replaceChildren(labels)
   if(!selected.some(Boolean))return
   const names=el('div','names76')
   for(const p of selected){
    const who=el('b','',p?name(r,p):'–')
    if(p)who.append(el('small','',r.names[p[0]]))
    names.append(who)
   }
   grid.append(names)
   for(const [i,title] of metrics){
    if(!selected.some(p=>Number.isFinite(p?.[i])))continue
    const line=el('div')
    const [a,b]=selected.map(p=>el('b','',format(p,i)))
    if(selected.every(p=>Number.isFinite(p?.[i]))&&selected[0][i]!==selected[1][i])
     (selected[0][i]>selected[1][i]?a:b).className='lead76'
    line.append(a,el('span','',title),b);grid.append(line)
   }
   compare.append(grid)
  }
  function draw(){
   const rows=[...players].filter(([,p])=>p[0]===state.team)
   const key=state.sort
   rows.sort(([,a],[,b])=>(b[key]??-1)-(a[key]??-1))
   const t=el('table'),head=t.createTHead().insertRow(),body=t.createTBody()
   const fields=[...new Set([3,key,4,6,5,7])].slice(0,5)
   const short={3:'평점',4:'출전',5:'패스',6:'슈팅',7:'터치',8:'득점',9:'도움',10:'xG',11:'박스'}
   head.append(el('th','','선수'))
   for(const i of fields){
    const th=el('th','',short[i])
    if(i===key)th.setAttribute('aria-sort','descending')
    head.append(th)
   }
   for(const [id,p] of rows){
    const tr=body.insertRow(),who=el('th'),btn=el('button','',name(r,p))
    if(r.kr?.some(x=>x[1]===p[1]))tr.className='korea38'
    btn.type='button';btn.setAttribute('aria-pressed',picks.includes(id))
    btn.onclick=()=>{
     const idx=picks.indexOf(id)
     if(idx>=0)picks[idx]=''
     else picks[picks[0]?1:0]=id
     comparePlayers()
     for(const b of body.querySelectorAll('button'))b.setAttribute('aria-pressed',picks.includes(rows[b.closest('tr').sectionRowIndex][0]))
     if(idx<0&&compare.getBoundingClientRect().top<72)compare.scrollIntoView({block:'center'})
    }
    who.scope='row';who.append(btn);tr.append(who)
    for(const i of fields){
     const td=tr.insertCell()
     td.textContent=format(p,i)
     if(i===3&&p[i]>=7.5)td.className='good38'
    }
   }
   table.replaceChildren(rows.length?t:el('p','muted38','선수 기록이 제공되지 않았습니다.'))
  }
  const options=metrics.filter(([i])=>i===3||r.stats.some(p=>Number.isFinite(p[i])))
  if(!options.some(([i])=>i===state.sort))state.sort=3
  tools.append(el('b','','높은 순'),select('선수 기록 정렬',options,state.sort,v=>{state.sort=+v;draw()}))
  d.append(el('p','muted38','선수 이름을 눌러 두 명의 기록을 비교해 보세요.'),compare,
   buttons(r.names,'평점 팀',state,'team',draw),tools,table,el('small','muted38','패스는 성공률이며, 기록이 없는 항목은 –로 표시합니다.'))
  comparePlayers();draw()
 }
 let fixture,selection
 function build(r,host,key){
  if(fixture!==key){
   fixture=key
   selection={type:0,side:'all',order:r.state==='in'?'desc':'asc',team:r.kr?.[0]?.[0]??r.stats[0]?.[0]??0,sort:3,picks:['','']}
  }
  analysis(r,host)
  timeline(r,host,selection)
  if(r.stats.length)ratings(r,host,selection)
 }
 window.ccMatch76={build,eventsFor,analysis}
})()
