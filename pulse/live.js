(()=>{
 'use strict'
 const pulse=window.ccPulse
 if(!pulse||!window.ccClubs30)return
 const clubs={...window.ccClubs30},games={...pulse.games}
 const cupIds={"8633":"86","8634":"83","9847":"160","10171":"2572","8603":"244","9789":"124","8650":"364","9768":"2250","9825":"359","10252":"362","8456":"382","8637":"432","8636":"110","9773":"437","8342":"570","10205":"102","8695":"436","9823":"132","9906":"1068","10260":"360","9728":"493","9977":"4411","10269":"134","8478":"510","9875":"114","178475":"11420","8639":"166","8402":"2980","8686":"104","8588":"175","8640":"148","7787":"494","8563":"887","10235":"142","951893":"21922","6019":"521","9885":"111","8178":"131","9772":"1929","8678":"349","8222":"622","8464":"147","7978":"5807","10229":"140","8638":"435","8226":"7911","10188":"1895","10013":"2790","9826":"384","8564":"103","8635":"441","6033":"11706","9851":"169","9748":"167","9925":"256","8560":"89","8632":"490","8472":"366","10156":"597","8592":"176","212820":"21615","4622":"3362","8044":"617","7753":"1010","1957":"11505","2182":"2990","10247":"433","9910":"85","10014":"3746","8476":"987","9754":"13083","866109":"20024","915807":"18986","960720":"20232","6580":"189","6397":"182","1323940":"21300","191716":"10739","6001":"183","267810":"12011","722265":"18267","6514":"190","546238":"17606","56453":"7318","773958":"18418","6602":"193","161195":"9720","307691":"9727","6399":"185","1427963":"21812","6603":"191","8259":"6077","867280":"18966","307690":"9723","130394":"9726","6606":"4771","207242":"17362","6637":"187","8314":"184","1701119":"22529","1218886":"20906","6604":"186","4399":"3384","8699":"7476","194011":"22167","6224":"7114","4688":"7477","6581":"7116","6304":"7112","164739":"22522","4397":"7115","6244":"3385","8006":"7108","8542":"21361","9756":"7111","4426":"7104","162195":"131701","6582":"7102","4692":"7109","6223":"3393","194016":"19001","8270":"7107"}
 const paths={"42":"uefa.champions","73":"uefa.europa","130":"usa.1","223":"jpn.1"}
 const leagues={'42':'챔피언스리그','73':'유로파리그','130':'MLS','223':'J1리그'}
 function registerCup(code,d){
  if(!paths[code])return
  for(const [id,[name]] of Object.entries(d.teams)){
   if(cupIds[id])clubs[id]={uid:cupIds[id],name,league:leagues[code]}
  }
  for(const [t,a,b,y,r,u] of d.games){
   const key=u.split('#')[1]
   if(!/^\d+$/.test(key)||!cupIds[a]||!cupIds[b]||!d.teams[a]||!d.teams[b]||y)continue
   games[key]=[t,a,b,[],code,r,u]
  }
 }
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const kst=t=>Date.parse(t+':00+09:00')
 // The home date panel subscribes to cc-live-tick directly. It needs the
 // live sources, but not the league centre's separate score banner.
 const home=document.getElementById('ticker91')
 const board=home?null:document.getElementById('match-centre')
 const browse=!!(home||board||document.getElementById('hub39')||document.getElementById('tv'))
 const eventName=value=>{
  const name=typeof value==='string'?value.trim():''
  return /^(?:<|&lt;)?\s*(?:TBD|TBA|unknown(?: player)?|N\/?A|null|undefined|트브드|미정|[?–—-]+)\s*(?:>|&gt;)?$/i.test(name)?'':name
 }
 const ko=v=>eventName(v)?window.ccPlayerName?.(v)||v:''
 const clock=t=>{const m=/^(\d+)(?:\+(\d+))?/.exec(t);return m?Number(m[1])*100+Number(m[2]||0):-1}
 function enrich(x,d,g){
  const seen=new Set(x.log.map(([m,t,n,i])=>[clock(m),t,i,n].join()))
  for(const e of d.keyEvents||[]){
   const kind=e.type?.type
   const t=kind==='substitution'?'교체':['red-card','second-yellow-card','yellow-red-card'].includes(kind)?'퇴장':''
   const m=e.clock?.displayValue,i=g.slice(1,3).findIndex(id=>clubs[id].uid===e.team?.id)
   if(!t||i<0||clock(m)<0||e.shootout||e.cancelled||e.isCancelled||e.isOverturned)continue
   const [a,b]=(e.participants||[]).map(p=>eventName(p.athlete?.displayName))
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
  if(!stat?.type||!c||!/^\d+$/.test(e.id)||!Number.isFinite(Date.parse(e.date))||Math.abs(Date.parse(e.date)-kst(g[0]))>0)return
  const teams=['home','away'].map(k=>c.competitors.find(t=>t.homeAway===k))
  if(teams.some((t,i)=>!t||String(t.id)!==clubs[g[1+i]].uid))return
  const type=stat.type,state=type.state
  const done=state==='post'&&type.completed&&/FULL_TIME|FINAL|END_OF|FT|PENALTIES|AET/.test(type.name)
  if(!done&&state!=='in'&&!(state==='pre'&&type.name==='STATUS_SCHEDULED'))return
  const scores=teams.map(t=>String(t.score??''))
  if(state!=='pre'&&!scores.every(x=>/^\d{1,2}$/.test(x)))return
  const log=[],seen=new Set(),goals=[0,0]
  for(const item of c.details||[]){
   if(item.shootout||item.isCancelled||item.cancelled||item.isOverturned||item.isGoalDisallowed)continue
   const side=teams.findIndex(t=>t.id===item.team?.id)
   const minute=item.clock?.displayValue,who=eventName(item.athletesInvolved?.[0]?.displayName)
   if(side<0||clock(minute)<0||item.redCard&&!who||(!item.redCard&&!item.scoringPlay))continue
   const label=item.redCard?'퇴장':item.ownGoal?'자책골':item.penaltyKick?'PK 득점':'득점'
   const key=[side,item.redCard?'red':clock(minute),who].join()
   if(seen.has(key))continue
   seen.add(key)
   if(!item.redCard)goals[side]++
   log.push([minute,label,who,side])
  }
  // A named revision can arrive alongside the unnamed goal in a single response.
  for(let i=log.length-1;i>=0;i--){
   const [at,type,who,side]=log[i]
   if(!who&&goals[side]>Number(scores[side])&&log.some(v=>v[2]&&v[3]===side&&v[1]===type&&clock(v[0])===clock(at))){
    log.splice(i,1);goals[side]--
   }
  }
  // A score correction can arrive before the provider removes the event.
  for(let i=log.length-1;i>=0;i--){
   const side=log[i][3]
   if(log[i][1]!=='퇴장'&&goals[side]>Number(scores[side]))log.splice(i,1)
  }
  return {id:e.id,state:done?'post':state,score:scores.join(' – '),time:type.name==='STATUS_HALFTIME'?'하프타임':stat.displayClock||type.shortDetail||'',log,stamp:Date.now()}
 }
 const name=i=>window.ccKo44?.(clubs[i].short||clubs[i].name)||clubs[i].short||clubs[i].name
 function notices(){
  if(!area.isConnected)return
  const list=[...active].filter(([k,v])=>v.state==='in'&&!v.stalled&&Date.now()-v.stamp<100000&&window.ccDay?.preferFast?.(window.ccDay.record(k),v)!==false)
  area.hidden=!list.length
  if(list.length)area.innerHTML='<div class="pulse34"><b>● LIVE</b> 진행 중인 경기</div>'+list.map(([k,v])=>{
   const [,a,b,,code]=games[k]
   return '<a href="/match/?game='+k+(paths[code]?'&amp;cup='+code:'')+'"><small>'+esc(v.time)+'</small><span>'+esc(name(a))+'</span><b>'+v.score+'</b><span>'+esc(name(b))+'</span></a>'
  }).join('')
 }
 // Publish score changes before slower match reports or other leagues finish.
 let pendingScore=false
 function publishScore(){
  if(pendingScore)return
  pendingScore=true
  Promise.resolve().then(()=>{
   pendingScore=false
   notices()
   document.dispatchEvent(new Event('cc-live-tick'))
  })
 }
 async function update(key,g,ev){
  const x=parse(ev,g)
  const primary=window.ccLineups?.records()?.[key]
  if(!x||primary?.state==='post'||active.get(key)?.state==='in'&&x.state==='pre')return
  if(x.state==='post'&&window.ccDay?.preferFast?.(primary,x)===false)return
  const elapsed=Date.now()-kst(g[0])
  if(x.state==='in'&&(elapsed<0||elapsed>=300*60000))return
  const interested=detail?.key===key||alerts()[key]
  const previous=active.get(key)
  if(previous?.state==='in'&&x.state==='in'&&x.time===previous.time&&x.score===previous.score){
   x.sameSince=previous.sameSince||previous.stamp
   const pause=x.time==='하프타임'||x.time==='HT'
   // Polling the same response repeatedly must not make a stalled clock appear fresh.
   if(Date.now()-x.sameSince>=(pause?20:2)*60000){
    previous.stalled=true
    return
   }
  }
  if(previous?.state==='in'&&x.state==='in'&&window.ccDay?.preferFast?.({state:'in',clock:previous.time},x)===false)return
  if(previous?.lineup&&previous.state==='pre'&&x.state==='pre')x.lineup=previous.lineup
  if(previous?.state==='in'&&x.state==='in'&&x.score===previous.score&&previous.summaryAt&&Date.now()-previous.summaryAt<100000){
   x.log=x.log.concat(previous.log.filter(v=>v[1]==='교체')).sort((a,b)=>clock(a[0])-clock(b[0]));x.stats=previous.stats;x.lineup=previous.lineup;x.summaryAt=previous.summaryAt
  }
  x.names=[name(g[1]),name(g[2])]
  x.league=leagues[g[4]]||clubs[g[1]].league
  active.set(key,x)
  if(x.state!=='pre'&&(previous?.state!==x.state||previous.score!==x.score||previous.stalled))publishScore()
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
   if(previous?.lineup&&x.state==='pre'&&Date.now()-previous.summaryAt<90000){
    x.summaryAt=previous.summaryAt
    window.ccLineups?.live(key,x.lineup)
    paint(key,x);notify(key,x);return
   }
   paint(key,x)
   try{
    const d=await request((paths[g[4]]||g[4])+'/summary?event='+x.id)
    if(String(d.header?.id)!==x.id||active.get(key)!==x)return
    x.summaryAt=Date.now()
    x.log=parse(ev,g).log
    const ids=new Set()
    const squads=['home','away'].map((side,i)=>{
     const r=d.rosters?.find(t=>t.homeAway===side&&t.team?.id===clubs[g[1+i]].uid)
     const names=r?.roster?.filter(p=>p.starter===true).map(p=>{
      if(/^[1-9]\d*$/.test(p.athlete?.id)&&eventName(p.athlete.displayName))ids.add(String(p.athlete.id))
      return [String(p.jersey||''),p.athlete?.displayName]
     })
     return names?.length===11?[r.formation||'',names]:null
    })
    if(squads.every(Boolean)&&ids.size===22&&Date.parse(ev.date)===kst(g[0])){
     x.lineup=squads
     window.ccLineups?.live(key,squads)
    }else if(!x.lineup&&x.state==='pre')window.ccLineups?.withdraw?.(key)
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
 let busy=false,retryCups=false,retryOnline=false,detail
 function paint(key,x){
  if(detail?.key!==key||x.stalled||window.ccLineups?.records()?.[key]?.state==='post')return
  if(window.ccDay?.preferFast?.(window.ccDay.record(key),x)===false)return
  const {box,game:g}=detail
  const live=x.state==='in',ended=x.state==='post'
  const waiting=x.state==='pre'&&Date.now()>=kst(g[0])
  const label=waiting?(window.ccDay?.pending(g[0])||'확인 중'):x.lineup?'예정 · 선발 확정':'예정'
  if(live||ended){
   document.querySelector('.local46')?.remove()
   document.querySelector('#alarm34 a')?.remove()
   document.getElementById('expected34')?.remove()
   if(ended)document.getElementById('alarm34')?.remove()
  }
  const badge=document.getElementById('state44')
  if(badge){
   badge.textContent=live?'LIVE '+x.time:ended?'종료':label
   badge.dataset.kind=waiting?'wait':x.state
  }
  const h=document.querySelector('.duo33>b')
  if(h&&(live||ended))h.textContent=x.score
  box.hidden=false
  const events=x.log.map(([minute,type,who,i,off])=>'<p data-event="'+(type==='교체'?'sub':type==='퇴장'?'red':'goal')+'">'+esc(minute)+' · '+type+'　'+[off?ko(off)+' → '+ko(who):ko(who),name(g[i+1])].filter(Boolean).map(esc).join(' · ')+'</p>').join('')
  const rows=(x.stats||[]).map(([label,a,b])=>'<div class="compare33"><b>'+esc(a)+'</b>'+label+'<b>'+esc(b)+'</b></div>').join('')
  box.innerHTML='<div class="pulse34"><b>'+(live?'● LIVE　'+esc(x.time):ended?'경기 종료':label)+'</b> ESPN · '+(window.ccLineups?.stamp?.(x.stamp)||'확인 시각 미상')+'</div>'+events+rows
  if(x.lineup&&(!window.ccLineups||Date.now()-kst(g[0])>180*60000)){
   const el=detail.lineup
   if(el)el.innerHTML='<h2>선발 명단</h2><div class="squad33">'+x.lineup.map(([formation,squad],i)=>'<div><h3>'+esc(name(g[i+1]))+'</h3>'+esc(formation)+squad.map(([n,v])=>'<div><b>'+esc(n)+'</b>'+esc(ko(v))+'</div>').join('')+'</div>').join('')+'</div>'
   window.ccField36?.(el,x.lineup,[name(g[1]),name(g[2])])
   document.getElementById('expected34')?.remove()
  }
 }
 async function tick(force=false){
  if(document.hidden)return
  if(busy){if(force===true)retryOnline=true;return}
  busy=true
  try{
   const now=Date.now(),requests=new Map(),favorites=alerts()
   for(const [k,g] of Object.entries(games)){
    if(g[3].length||end.has(k)||(!browse&&detail?.key!==k&&!favorites[k]))continue
    const t=kst(g[0]),hrs=(now-t)/3600000
    if(hrs< -2||hrs>23||hrs>3&&active.get(k)?.state!=='in'&&now-(active.get(k)?.stamp||0)<900000)continue
    const u=(paths[g[4]]||g[4])+'/scoreboard?dates='+new Date(t).toISOString().slice(0,10).replaceAll('-','')
    if(!requests.has(u))requests.set(u,[])
    requests.get(u).push([k,g])
   }
   await Promise.allSettled(Array.from(requests,async([u,list])=>{
    if(force!==true&&now-(lastRead.get(u)||0)<10000)return
    lastRead.set(u,now)
    const data=await request(u)
    await Promise.allSettled(list.map(([k,g])=>{
     const matches=data.events?.filter(e=>parse(e,g))
     if(matches?.length===1)return update(k,g,matches[0])
    }))
   }))
   notices()
   document.dispatchEvent(new Event("cc-live-tick"))
   if(detail){
    const x=active.get(detail.key),delta=Date.now()-kst(detail.game[0])
    if(!window.ccDay?.hasScore(detail.key)&&delta>0&&!detail.game[3].length&&(!x||x.stalled||(x.state!=='post'&&Date.now()-x.stamp>100000))){
     const badge=document.getElementById('state44')
     const prev=window.ccLineups?.records()?.[detail.key]
     if(badge){
      badge.textContent=prev?.clockDelayed?'경기 시간 재확인 중':prev?.state==='in'||x?.state==='in'?'갱신 대기':window.ccDay?.pending(detail.game[0])||'확인 중'
      badge.dataset.kind='wait'
     }
     detail.box.hidden=false;detail.box.textContent='실시간 기록을 확인하지 못했습니다. 경기 출처에서 최신 상황을 확인하세요.'
    }
   }
  }finally{
   busy=false
   if(retryCups||retryOnline){
    const force=retryOnline
    retryCups=retryOnline=false
    return tick(force)
   }
  }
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
  const reminders=window.ccKickoff,a=reminders?.read()||alerts()
  const game=games[k],t=game?.[0]
  const id=reminders?.find?.(k,{t,names:v.names,a:game?.[1],b:game?.[2]},a)||k,sub=a[id]
  if(!sub||sub.suspended||t&&sub.kick&&sub.kick!==kst(t))return
  const text=[]
  if(v.state!=='post'&&v.lineup&&!sub.lineup){sub.lineup=true;text.push('선발 명단 발표')}
  if(v.state==='in'&&!sub.start){sub.start=true;text.push('경기 시작')}
  if(v.state==='post'&&!sub.done){sub.done=true;text.push(window.ccSpoiler?.protects(k) || (!window.ccSpoiler && document.documentElement.hasAttribute('data-sp-wait'))?'경기 종료':'경기 종료 '+v.score)}
  if(!text.length)return
  if(reminders){if(!reminders.write(a))return}
  else try{localStorage.setItem(alertKey,JSON.stringify(a))}catch{return}
  const item=document.createElement('a')
  item.href='/match/?game='+k;item.className='toast34';item.setAttribute('role','status');item.textContent=sub.title+' · '+text.join(' · ')
  document.body.append(item);setTimeout(()=>item.remove(),13000)
  if(sub.os&&window.Notification?.permission==='granted'&&navigator.serviceWorker)navigator.serviceWorker.getRegistration().then(r=>r?.showNotification(sub.title,{body:text.join(' · '),tag:'match-'+k,icon:'/icon-192.png',data:{url:item.href}})).catch(()=>{})
 }
 window.ccLive={registerCup,games,watch,parse,alerts,alertKey,tick,active}
 let cupTask,cupStamp=0
 window.ccCups48=()=>{
  if(cupTask&&Date.now()-cupStamp<300000)return cupTask
  cupStamp=Date.now()
  cupTask=fetch('/pulse/cups.json',{cache:'no-cache',signal:AbortSignal.timeout(7000)}).then(r=>{
   if(!r.ok)throw Error()
   return r.json()
  }).catch(e=>{cupTask=null;throw e})
  return cupTask
 }
 if(browse){
  tick()
  const load=()=>window.ccCups48().then(all=>{
   for(const code of Object.keys(paths))if(all[code])window.ccLineups?.registerCup(code,all[code])
   if(!busy)tick();else retryCups=true
  }).catch(()=>{})
  load()
 }
 document.addEventListener('visibilitychange',tick)
 window.addEventListener('online',()=>tick(true))
 window.addEventListener('pageshow',tick)
 // Poll the score feed more often only during a match or the line-up window.
 let lastTick=Date.now()
 setInterval(()=>{
  if(document.hidden)return
  const now=Date.now()
  if(now-lastTick>=58000||Object.entries(games).some(([id,g])=>!g[3].length&&!end.has(id)&&
    (browse||detail?.key===id)&&now-kst(g[0])>=-75*60000&&now-kst(g[0])<=180*60000)){
   lastTick=now;tick()
  }
 },30000)
})()
