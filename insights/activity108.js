;(()=>{
 'use strict'
 const day=86400000,index=ms=>Math.floor((ms+32400000)/day)
 const iso=d=>new Date(d*day).toISOString().slice(0,10)
 function week(quiz,games,now,prior=false){
  const today=index(now),start=today-(today+3)%7-(prior?7:0)
  const days=Array.from({length:7},(_,i)=>{
   const n=start+i,date=iso(n)
   const done=quiz?.day===n&&quiz.finished===true&&quiz.answers?.length===5
   const score=quiz?.history108?.[n]
   return {n,date,quiz:done||Number.isInteger(score)&&score>=0&&score<=5,score:Number.isInteger(score)&&score>=0&&score<=5?score:null,picks:0,other:0}
  })
  const bets=[]
  for(const b of Object.values(games?.bets||{})){
   if(!b||![0,1,2].includes(b.pick)||!Number.isFinite(b.pickedAt)||b.pickedAt>now||!(b.pickedAt<b.start))continue
   const picked=new Set([index(b.pickedAt),...(Array.isArray(b.days108)?b.days108:[])])
   for(const d of days)if(d.n<=today&&picked.has(d.n))d.picks++
   if(days.some(d=>picked.has(d.n)))bets.push(b)
  }
  for(const a of Object.values(games?.attempts||{})){
   if(!a||!Number.isInteger(a.result))continue
   const d=days.find(d=>d.date===a.day)
   if(d)d.other++
  }
  const settled=bets.filter(b=>[0,1,2].includes(b.outcome)&&b.start<now)
  const played=days.filter(d=>d.quiz||d.picks||d.other)
  return {days,today:days.find(d=>d.n===today),active:played.length,picks:bets.length,graded:settled.length,
   hits:settled.filter(b=>b.outcome===b.pick).length,quizzes:days.filter(d=>d.quiz).length,
   double:days.filter(d=>d.quiz&&d.picks).length,other:days.reduce((n,d)=>n+d.other,0)}
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={week};return}
 const host=document.getElementById('activity108')
 if(!host)return
 const home=host.dataset.week==='yes'
 let prior=false,blocked=false
 function get(k){
  try{return JSON.parse(localStorage.getItem(k))}catch{blocked=true;return null}
 }
 function el(tag,text,cls){
  const n=document.createElement(tag)
  n.textContent=text
  if(cls)n.className=cls
  return n
 }
 function render(){
  blocked=false
  const quiz=get('cc.fanquiz.v1'),games=get('cc.games49.v1'),now=Date.now()
  const stats=week(quiz,games,now,prior),d=prior?week(quiz,games,now).today:stats.today
  const count=Number(d.quiz)+Number(!!d.picks)
  const top=el('div','','top108')
  top.append(el('h2','오늘의 미션'),el('strong',count===2?'두 가지 모두 완료':count+' / 2 완료'))
  const steps=el('div','','steps108')
  for(const [title,path,ok,label] of [
   ['축구 퀴즈','fanquiz',d.quiz,d.quiz?(d.score==null?'5문제 완료':d.score+' / 5 정답'):(quiz?.day===d.n?quiz.answers?.length||0:0)+' / 5문제'],
   ['승부예측','predict',d.picks,d.picks?d.picks+'경기 선택':'경기 전 한 표']]){
   const a=el('a','',ok?'done108':'')
   a.href='/tools/'+path+'/'
   a.append(el('strong',(ok?'✓ ':'')+title),el('span',label+' ›'))
   if(location.pathname===a.pathname)a.setAttribute('aria-current','page')
   steps.append(a)
  }
  host.replaceChildren(top,steps)
  if(blocked)host.append(el('p','이 브라우저에서 기록을 읽지 못했어요.'))
  if(!home){
   const a=el('a','내 주간 결산 보기 ›','go108')
   a.href='/my/#activity108'
   host.append(a)
   return
  }
  const {days}=stats,head=el('div','','top108')
  const b=el('button',prior?'이번 주':'지난주')
  b.type='button'
  b.onclick=()=>{prior=!prior;render();host.querySelector('button').focus({preventScroll:true})}
  head.append(el('h3',(prior?'지난주':'이번 주')+' 결산 · '+days[0].date.slice(5).replace('-','.')+' ~ '+days[6].date.slice(5).replace('-','.')),b)
  const strip=el('div','','days108')
  days.forEach((day,i)=>{
   const box=el('span','월화수목금토일'[i],day.quiz&&day.picks?'full108':day.quiz||day.picks||day.other?'some108':'')
   const count=Number(day.quiz)+Number(!!day.picks)
   box.append(el('b',day.n>index(now)?'–':count===2?'✓':count+'/2'))
   box.setAttribute('aria-label',day.date+' 미션 '+count+'개 완료')
   if(day.n===index(now))box.setAttribute('aria-current','date')
   strip.append(box)
  })
  const items=el('div','','counts108')
  for(const [label,n] of [['참여일',stats.active+'일'],['퀴즈 완료',stats.quizzes+'회'],['예측 경기',stats.picks+'건'],['미션 달성',stats.double+'일']]){
   const item=el('span',label)
   item.append(el('b',n));items.append(item)
  }
  host.append(head,strip,items)
  const note=['이 브라우저 기준 · 한국시간 자정에 새 미션이 열려요.']
  if(stats.other)note.unshift('다른 퀴즈 '+stats.other+'회 완료')
  if(stats.graded&&!get('cc.spoiler.v1')?.on)note.unshift('결과가 나온 예측 '+stats.graded+'경기 중 '+stats.hits+'경기 적중')
  host.append(el('p',note.join(' · ')))
 }
 render()
 for(const event of ['cc-activity108','cc-spoiler'])document.addEventListener(event,render)
 addEventListener('storage',e=>{if(!e.key||['cc.games49.v1','cc.fanquiz.v1','cc.spoiler.v1'].includes(e.key))render()})
 addEventListener('pageshow',render)
 let last=index(Date.now())
 setInterval(()=>{if(last!==index(Date.now())){last=index(Date.now());render()}},30000)
})()
