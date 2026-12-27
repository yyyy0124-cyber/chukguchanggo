(()=>{
 'use strict'
 const clubs=window.ccClubs30
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const name=i=>window.ccKo44?.(clubs[i].short||clubs[i].name)||clubs[i].short||clubs[i].name
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
 const write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}}
 const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 if(navigator.serviceWorker)navigator.serviceWorker.register('/sw.js').catch(()=>{})
 function reminders(root,key,title,t){
  const api=window.ccLive,b=root.querySelector('button'),msg=root.querySelector('[role=status]')
  const alarms=window.ccKickoff,select=alarms?.selector(api?.alerts()[key]?.lead)
  if(select){
   select.style.cssText='min-height:44px;border:1px solid var(--cc-line);background:var(--cc-card);color:var(--cc-fg);border-radius:10px;padding:6px 10px;font-size:14px'
   root.querySelector('.filters34').style.flexWrap='wrap'
   b.before(select)
   select.onchange=()=>{
    alarms.choose(select.value)
    const state=alarms.read()
    if(state[key]){
     state[key].lead=Number(select.value);state[key].kick=t;delete state[key].sent
     if(!alarms.write(state)){msg.textContent='알림 시간을 저장하지 못했어요.';return}
     alarms.tick()
    }
    label()
   }
  }
  const label=()=>{
   const a=api?.alerts()[key]
   b.setAttribute('aria-pressed',!!a);b.textContent=a?'알림 해제':'경기 알림 받기'
   const lead=select?.selectedOptions[0].textContent||'1시간 전'
   msg.textContent=a?'축구창고를 열어 두면 '+(a.os?'기기 알림으로 ':'화면에서 ')+lead+'에 알려드려요. 홈·경기 화면에서는 선발 발표와 시작·종료도 알려드려요.':'캘린더 파일에 시작 '+lead+'과 킥오프 알림을 담아요.'
  }
  if(!api)b.hidden=true
  label()
  b.onclick=async()=>{
   b.disabled=true
   if(alarms){
    const ok=await alarms.toggle(key,title,t,'/match/?game='+key,select.value)
    if(ok){label();api.tick()}else msg.textContent='이 기기에 알림을 저장할 수 없습니다.'
    b.disabled=false;return
   }
   const remove=!!api.alerts()[key]
   let os=false
   if(!remove&&window.Notification&&navigator.serviceWorker){
    try{os=await Notification.requestPermission()==='granted'}catch{}
   }
   const list=api.alerts()
   if(remove)delete list[key]
   else list[key]={title,os}
   if(write(api.alertKey,JSON.stringify(list))){label();api.tick()}
   else msg.textContent='이 기기에 설정을 저장할 수 없습니다.'
   b.disabled=false
  }
  root.querySelector('a').onclick=e=>{
   const book=window.ccMatchPicks?.schedule,id=book?.aliases?.[key]||key,row=book?.events?.[id]
   const when=row?Date.parse(row[0]+':00+09:00'):t
   if(row?.[4]||!Number.isFinite(when)||when<=Date.now()){
    e.preventDefault();msg.textContent='경기 일정을 다시 확인해 주세요.';return
   }
   const data=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Chukguchanggo//Match//KO','BEGIN:VEVENT',
    'UID:match-'+id+'@chukguchanggo.com','DTSTAMP:'+stamp(Date.now()),'SEQUENCE:'+(Number.isInteger(row?.[7])?row[7]:0),
    'STATUS:CONFIRMED','DTSTART:'+stamp(when),'DTEND:'+stamp(when+7200000),'SUMMARY:'+title,
    'URL:https://chukguchanggo.com/match/?game='+key,...['-PT'+(select?.value||60)+'M','PT0M'].flatMap((v,i)=>['BEGIN:VALARM','TRIGGER:'+v,'ACTION:DISPLAY','DESCRIPTION:'+(i?'경기 시작':'경기 시작 전 알림'),'END:VALARM']),'END:VEVENT','END:VCALENDAR',''].join('\r\n')
   const url=URL.createObjectURL(new Blob([data],{type:'text/calendar;charset=utf-8'}))
   e.currentTarget.href=url;setTimeout(()=>URL.revokeObjectURL(url),60000)
  }
 }
 async function estimate(g,records,el){
  const teams=g.slice(1,3)
  const choices=[]
  const prior=await Promise.all(teams.map(async id=>{
   const list=window.ccPulse.played(id,g[0]).reverse()
   const past=await Promise.all(list.map(async([k,v])=>{
    let r=records[k]
    if(!r?.l&&/^\d+$/.test(k)){
     try{const resp=await fetch('/pulse/reports/'+k+'.json',{signal:AbortSignal.timeout(5500)});if(resp.ok)r=await resp.json()}catch{}
    }
    return r?.l?.[v[1]===id?0:1]
   }))
   const lineups=past.filter(a=>a?.[1]?.length===11)
   if(!lineups.length)return ''
   const freq=new Map()
   for(const [,players] of lineups)for(const [,n] of players)freq.set(n,1+(freq.get(n)||0))
   const total=x=>x[1].reduce((s,[,n])=>s+freq.get(n),0)
   const [shape,names]=lineups.sort((a,b)=>total(b)-total(a))[0]
   choices[teams.indexOf(id)]=[shape,names]
   return '<div><h3>'+esc(name(id))+'</h3><b>'+esc(shape)+'</b> <small>최근 '+lineups.length+'경기</small>'+names.map(([num,n])=>'<div><b>'+esc(num)+'</b>'+esc(window.ccPlayerName?.(n)||n)+'</div>').join('')+'</div>'
  }))
  if(!prior.every(Boolean)||!el.isConnected)return
  el.hidden=false
  el.innerHTML='<summary>예상 선발 11명</summary><p>최근 리그 경기에서 선발 출전 횟수의 합이 가장 높은 조합입니다. 부상·징계와 감독의 선택에 따라 달라질 수 있습니다.</p><div class="squad33">'+prior.join('')+'</div>'
  window.ccField36?.(el,choices,teams.map(name))
 }
 function comparison(section,prior){
  if(!prior?.every(v=>v.length)||prior.length!==2)return
  const stats=prior.map(v=>[v.filter(x=>x[2]>x[3]).length+'승 '+v.filter(x=>x[2]===x[3]).length+'무 '+v.filter(x=>x[2]<x[3]).length+'패',...[2,3].map(i=>(v.reduce((s,x)=>s+x[i],0)/v.length).toFixed(1))])
  section.querySelector('.pairs33')?.insertAdjacentHTML('beforebegin',['전적','평균 득점','평균 실점'].map((label,i)=>'<div class="compare33"><b>'+stats[0][i]+'</b><span>'+label+'</span><b>'+stats[1][i]+'</b></div>').join(''))
 }
 window.ccGameExtras=(key,g,d,games,records)=>{
  if(!/^(?:\d+|po[12])$/.test(key))return
  const [,a,b,score]=g,t=Date.parse(g[0]+':00+09:00'),title=name(a)+' vs '+name(b)
  const main=document.getElementById('detail33'),nav=main.querySelector('.near33'),future=!score.length&&t>Date.now()
  const pairs=main.querySelector('.pairs33')
  if(pairs)comparison(pairs.parentNode,d.prior)
  if(future){
   nav.insertAdjacentHTML('beforebegin','<div id="alarm34"><div class="filters34"><button type="button"></button><a download="match-'+key+'.ics" href="#calendar">캘린더 추가</a></div><small role="status"></small></div>')
   reminders(document.getElementById('alarm34'),key,title,t)
   window.ccPreview46?.([name(a),name(b)],d,nav)
   if(!d.l&&window.ccPulse){
    nav.insertAdjacentHTML('afterend','<details id="expected34" class="box" hidden></details>')
    estimate(g,records,document.getElementById('expected34')).catch(()=>{})
   }
  }
  nav.insertAdjacentHTML('afterend','<section class="box" id="fans34"><h2>경기 응원방</h2><div id="vote34"></div><details><summary>응원 댓글 보기 · 쓰기</summary><div id="chat34"></div></details></section>')
  const fans=document.getElementById('fans34')
  if(window.ccRoom)window.ccRoom(fans,key,[name(a)+' 승','무승부',name(b)+' 승'],score.length?0:t)
  else fans.remove()
 }
})()
