(()=>{
 'use strict'
 const pulse=window.ccPulse,clubs=window.ccClubs30
 if(!pulse||!clubs)return
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const kst=t=>Date.parse(t+':00+09:00')
 const board=document.getElementById('match-centre')
 const browse=!!(board||document.getElementById('hub39'))
 const ko=v=>window.ccKo44?.(v)||v
 const clock=t=>{const m=/^(\d+)(?:\+(\d+))?/.exec(t);return m?Number(m[1])*100+Number(m[2]||0):-1}
 function enrich(x,d,g){
  const seen=new Set(x.log.map(([m,t,n,i])=>[clock(m),t,i,n].join()))
  for(const e of d.keyEvents||[]){
   const kind=e.type?.type
   const t=kind==='substitution'?'교체':['red-card','second-yellow-card','yellow-red-card'].includes(kind)?'퇴장':''
   const m=e.clock?.displayValue,i=g.slice(1,3).findIndex(id=>clubs[id].uid===e.team?.id)
   if(!t||i<0||clock(m)<0||e.shootout)continue
   const [a,b]=(e.participants||[]).map(p=>p.athlete?.displayName?.trim())
   if(!a||t==='교체'&&(!b||a===b))continue
   const id=[clock(m),t,i,a].join()
   if(seen.has(id)||t==='퇴장'&&x.log.some(v=>v[1]===t&&v[2]===a&&v[3]===i))continue
   seen.add(id)
   x.log.push([m,t,a,i,t==='교체'?b:''])
  }
  x.log.sort((a,b)=>clock(a[0])-clock(b[0]))
 }
 const area=document.createElement('div');area.id='now34';area.hidden=true
 board?.querySelector('.head21')?.after(area)
 const active=new Map(),end=new Set(),lastRead=new Map()
 const liveURL='https://site.api.espn.com/apis/site/v2/sports/soccer/'
 const request=async p=>{
  const r=await fetch(liveURL+p,{cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error()
  return r.json()
 }
 function parse(e,g){
  const c=e?.competitions?.[0],stat=e?.status||c?.status
  if(!stat?.type||!c||!/^\d+$/.test(e.id)||!Number.isFinite(Date.parse(e.date))||Math.abs(Date.parse(e.date)-kst(g[0]))>4*3600000)return
  const teams=['home','away'].map(k=>c.competitors.find(t=>t.homeAway===k))
  if(teams.some((t,i)=>!t||String(t.id)!==clubs[g[1+i]].uid))return
  const type=stat.type,state=type.state
  const done=state==='post'&&type.completed&&/FULL_TIME|FINAL|END_OF|FT|PENALTIES|AET/.test(type.name)
  if(!done&&state!=='in'&&!(state==='pre'&&type.name==='STATUS_SCHEDULED'))return
  const scores=teams.map(t=>String(t.score??''))
  if(state!=='pre'&&!scores.every(x=>/^\d{1,2}$/.test(x)))return
  const log=(c.details||[]).filter(x=>teams.some(t=>t.id===x.team?.id)&&(x.redCard||x.scoringPlay&&!x.shootout)).map(x=>[x.clock?.displayValue,x.redCard?'퇴장':x.ownGoal?'자책골':x.penaltyKick?'PK 득점':'득점',x.athletesInvolved?.[0]?.displayName,teams[0].id===x.team?.id?0:1])
  return {id:e.id,state:done?'post':state,score:scores.join(' – '),time:type.name==='STATUS_HALFTIME'?'하프타임':stat.displayClock||type.shortDetail||'',log,stamp:Date.now()}
 }
 const name=i=>window.ccKo44?.(clubs[i].short||clubs[i].name)||clubs[i].short||clubs[i].name
 function notices(){
  const list=[...active].filter(([,v])=>v.state==='in'&&Date.now()-v.stamp<100000)
  area.hidden=!list.length
  if(list.length)area.innerHTML='<div class="pulse34"><b>● LIVE</b> 진행 중인 경기</div>'+list.map(([k,v])=>{
   const [,a,b]=pulse.games[k]
   return '<a href="/match/?game='+k+'"><small>'+esc(v.time)+'</small><span>'+esc(name(a))+'</span><b>'+v.score+'</b><span>'+esc(name(b))+'</span></a>'
  }).join('')
 }
 async function update(key,g,ev){
  const x=parse(ev,g)
  if(!x||window.ccLineups?.records()?.[key]?.state==='post'||active.get(key)?.state==='in'&&x.state==='pre')return
  const interested=detail?.key===key||alerts()[key]
  const previous=active.get(key)
  if(previous?.state==='in'&&x.state==='in'&&x.score===previous.score&&previous.summaryAt&&Date.now()-previous.summaryAt<100000){
   x.log=previous.log;x.stats=previous.stats;x.lineup=previous.lineup;x.summaryAt=previous.summaryAt
  }
  active.set(key,x)
  if(x.state==='post'){
   end.add(key)
   const l=window.ccLeagueData?.leagues.find(v=>v.id===g[4])
   if(l&&!l.results.some(v=>v[6]===key)){
    const [a,b]=x.score.split(' – ').map(Number)
    l.results.unshift([g[0].slice(5,10).replace('-','.'),name(g[1]),name(g[2]),a,b,'종료',key])
    l.next=l.next.filter(v=>v[6]!==key)
    document.dispatchEvent(new Event('cc-live-final'))
   }
  }
  const pre=browse&&x.state==='pre'&&Math.abs(Date.now()-kst(g[0]))<=90*60000
  if(interested||pre||browse&&(x.state==='in'||previous?.state==='in')){
   paint(key,x)
   try{
    const d=await request(g[4]+'/summary?event='+x.id)
    if(String(d.header?.id)!==x.id||active.get(key)!==x)return
    x.summaryAt=Date.now();delete x.lineup
    x.log=parse(ev,g).log
    const ids=new Set()
    const squads=['home','away'].map((side,i)=>{
     const r=d.rosters?.find(t=>t.homeAway===side&&t.team?.id===clubs[g[1+i]].uid)
     const names=r?.roster?.filter(p=>p.starter===true).map(p=>{
      if(/^[1-9]\d*$/.test(p.athlete?.id)&&p.athlete.displayName?.trim())ids.add(String(p.athlete.id))
      return [String(p.jersey||''),p.athlete?.displayName]
     })
     return names?.length===11?[r.formation||'',names]:null
    })
    if(squads.every(Boolean)&&ids.size===22&&Date.parse(ev.date)===kst(g[0])){
     x.lineup=squads
     window.ccLineups?.live(key,squads)
    }else if(x.state==='pre')window.ccLineups?.withdraw?.(key)
    if(x.state!=='pre'){
     if(Date.parse(ev.date)===kst(g[0]))enrich(x,d,g)
     const stats=['home','away'].map((side,i)=>d.boxscore?.teams?.find(t=>t.team?.id===clubs[g[i+1]].uid)?.statistics)
     const fields={possessionPct:'점유율',totalShots:'슈팅',shotsOnTarget:'유효 슈팅',wonCorners:'코너킥'}
     x.stats=Object.keys(fields).map(k=>[fields[k],...stats.map(t=>t?.find(v=>v.name===k)?.displayValue)]).filter(v=>v[1]!=null&&v[2]!=null)
    }
    paint(key,x)
   }catch{}
  }
  notify(key,x)
 }
 let busy=false,detail
 function paint(key,x){
  if(detail?.key!==key)return
  const {box,game:g}=detail
  const live=x.state==='in',ended=x.state==='post'
  if(live||ended){
   document.querySelector('#alarm34 a')?.remove()
   document.getElementById('expected34')?.remove()
   if(ended)document.getElementById('alarm34')?.remove()
  }
  const badge=document.getElementById('state44')
  if(badge){
   badge.textContent=live?'LIVE '+x.time:ended?'종료':x.lineup?'선발 확정':'예정'
   badge.dataset.kind=x.state
  }
  const h=document.querySelector('.duo33>b')
  if(h&&(live||ended))h.textContent=x.score
  box.hidden=false
  const events=x.log.map(([minute,type,who,i,off])=>'<p>'+esc(minute)+' · '+type+'　'+esc(off?ko(off)+' → '+ko(who):ko(who)||'')+' · '+esc(name(g[i+1]))+'</p>').join('')
  const rows=(x.stats||[]).map(([label,a,b])=>'<div class="compare33"><b>'+esc(a)+'</b>'+label+'<b>'+esc(b)+'</b></div>').join('')
  box.innerHTML='<div class="pulse34"><b>'+(live?'● LIVE　'+esc(x.time):ended?'경기 종료':'경기 예정')+'</b> ESPN · '+new Date(x.stamp).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour12:false})+' 확인</div>'+events+rows
  if(x.lineup&&(!window.ccLineups||Date.now()-kst(g[0])>180*60000)){
   const el=detail.lineup
   if(el)el.innerHTML='<h2>선발 명단</h2><div class="squad33">'+x.lineup.map(([formation,squad],i)=>'<div><h3>'+esc(name(g[i+1]))+'</h3>'+esc(formation)+squad.map(([n,v])=>'<div><b>'+esc(n)+'</b>'+esc(ko(v))+'</div>').join('')+'</div>').join('')+'</div>'
   window.ccField36?.(el,x.lineup,[name(g[1]),name(g[2])])
   document.getElementById('expected34')?.remove()
  }
 }
 async function tick(force=false){
  if(busy||document.hidden)return
  busy=true
  try{
   const now=Date.now(),requests=new Map(),favorites=alerts()
   for(const [k,g] of Object.entries(pulse.games)){
    if(g[3].length||end.has(k)||(!browse&&detail?.key!==k&&!favorites[k]))continue
    const t=kst(g[0]),hrs=(now-t)/3600000
    if(hrs< -2||hrs>23||hrs>3&&active.get(k)?.state!=='in'&&now-(active.get(k)?.stamp||0)<900000)continue
    const u=g[4]+'/scoreboard?dates='+new Date(t).toISOString().slice(0,10).replaceAll('-','')
    if(!requests.has(u))requests.set(u,[])
    requests.get(u).push([k,g])
   }
   await Promise.allSettled(Array.from(requests,async([u,list])=>{
    if(force!==true&&now-(lastRead.get(u)||0)<10000)return
    lastRead.set(u,now)
    const data=await request(u)
    await Promise.allSettled(list.map(([k,g])=>{
     const e=data.events?.find(e=>parse(e,g))
     if(e)return update(k,g,e)
    }))
   }))
   notices()
   document.dispatchEvent(new Event("cc-live-tick"))
   if(detail){
    const x=active.get(detail.key),delta=Date.now()-kst(detail.game[0])
    if(!window.ccDay?.hasScore(detail.key)&&delta>0&&!detail.game[3].length&&(!x||(x.state!=='post'&&Date.now()-x.stamp>100000))){
     const badge=document.getElementById('state44')
     if(badge){badge.textContent='갱신 대기';badge.dataset.kind='wait'}
     detail.box.hidden=false;detail.box.textContent='실시간 기록을 확인하지 못했습니다. 경기 출처에서 최신 상황을 확인하세요.'
    }
   }
  }finally{busy=false}
 }
 function watch(key,game){
  const hero=document.querySelector('.hero33')
  if(!hero)return
  const box=document.createElement('section')
  box.id='instant44';box.className='box';box.hidden=true;hero.after(box)
  const lineup=[...document.querySelectorAll('#detail33 section')].find(n=>n.querySelector('h2')?.textContent==='선발 명단')
  detail={key,game,box,lineup}
  if(active.has(key))paint(key,active.get(key))
  if(!game[3].length)tick()
 }
 const alertKey='cc.matchAlerts.v1'
 function alerts(){
  try{return JSON.parse(localStorage.getItem(alertKey)||'{}')||{}}catch{return {}}
 }
 function notify(k,v){
  const a=alerts(),sub=a[k]
  if(!sub)return
  const text=[]
  if(v.state!=='post'&&v.lineup&&!sub.lineup){sub.lineup=true;text.push('선발 명단 발표')}
  if(v.state==='in'&&!sub.start){sub.start=true;text.push('경기 시작')}
  if(v.state==='post'&&!sub.done){sub.done=true;text.push('경기 종료 '+v.score)}
  if(!text.length)return
  try{localStorage.setItem(alertKey,JSON.stringify(a))}catch{return}
  const item=document.createElement('a')
  item.href='/match/?game='+k;item.className='toast34';item.setAttribute('role','status');item.textContent=sub.title+' · '+text.join(' · ')
  document.body.append(item);setTimeout(()=>item.remove(),13000)
  if(sub.os&&window.Notification?.permission==='granted'&&navigator.serviceWorker)navigator.serviceWorker.getRegistration().then(r=>r?.showNotification(sub.title,{body:text.join(' · '),tag:'match-'+k,icon:'/icon-192.png',data:{url:item.href}})).catch(()=>{})
 }
 window.ccLive={watch,parse,alerts,alertKey,tick,active}
 if(browse)tick()
 document.addEventListener('visibilitychange',tick)
 window.addEventListener('pageshow',tick)
 setInterval(tick,60000)
})()
