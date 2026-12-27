// Shared by the open page and the optional Web Push dispatcher. Only transitions trigger alerts.
;((root,create)=>{
 const api=create()
 if(typeof module==='object'&&module.exports)module.exports=api
 else root.ccAlerts93=api
})(globalThis,()=>{
 const clock=t=>Date.parse(t+':00+09:00')
 const kinds=['start','lineup','player','goal','assist','final','rating']
 const quiet=(prefs,now)=>{const h=new Date(now+32400000).getUTCHours();return prefs.quiet&&(h<7||h>=23)}
 function validate(p,local=false){
  return !!p&&[10,30,60].includes(p.lead)&&typeof p.quiet==='boolean'&&Array.isArray(p.kinds)&&(p.kinds.length>0||local&&p.broadcast===true)&&p.kinds.length<=kinds.length&&p.kinds.every(k=>kinds.includes(k))
 }
 function validGame(v){
  return v&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v.t)&&Number.isFinite(clock(v.t))&&Array.isArray(v.names)&&v.names.length===2&&v.names.every(s=>typeof s==='string'&&s.length>0&&s.length<=90)
 }
 // Only the saved ID or a published replacement may move an existing alert.
 function booking(calendar,id,statuses){
  const row=calendar?.events?.[id]||calendar?.events?.[calendar?.aliases?.[id]]
  if(!row)return statuses?.[id]?{paused:true}:null
  if(row[4]||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(row[0])||!Number.isFinite(clock(row[0])))return {paused:true}
  if(!calendar.saved)return {t:row[0],url:row[6]}
  return null
 }
 function reschedule(g,id,r,calendar,statuses){
  const slot=booking(calendar,id,statuses)
  if(slot?.paused||g.suspended&&!slot){
   g.suspended=true
   // Reserve the old kickoff while paused. Restore only an unsent reminder.
   if(!g.seen?.includes('start')){g.heldStart=true;g.seen=[...(g.seen||[]),'start']}
   return false
  }
  if(g.heldStart){g.seen=g.seen.filter(k=>k!=='start');delete g.heldStart}
  delete g.suspended
  const t=slot?.t||(validGame(r)?r.t:g.t)
  if(t!==g.t){
   g.t=t;g.seen=[];delete g.goals96;delete g.sample145
   if(/^\/(?:live|match)\/\?/.test(slot?.url||''))g.url=slot.url
   else if(g.url?.startsWith('/live/?date='))g.url='/live/?date='+t.slice(0,10)
  }
  return true
 }
 const eventName=value=>{
  const name=typeof value==='string'?value.trim():''
  return /^(?:<|&lt;)?\s*(?:TBD|TBA|unknown(?: player)?|N\/?A|null|undefined|트브드|미정|[?–—-]+)\s*(?:>|&gt;)?$/i.test(name)?'':name
 }
 const sample=r=>Date.parse(r.collectedAt)||Date.parse(r.eventChecked||r.checked)
 function current(g,r,now){
  const at=sample(r),age=now-at
  return age>=-60000&&age<=900000&&!(at<g.sample145)&&!r.clockDelayed&&!r.late
 }
 function scoreChanges(g,r,seen,add){
  const normalize=e=>[...e.slice(0,4),eventName(e[4]),eventName(e[5])]
  const goals=(r.events||[]).filter(e=>['득점','PK 득점','자책골'].includes(e[3])).map(normalize)
  if(r.score?.length===2){
   if(![0,1].every(side=>goals.filter(e=>e[2]===side).length===Number(r.score[side])))return
  }else if(!goals.length)return
  const key=e=>e.slice(0,5).join('-')
  const old=Array.isArray(g.goals96)&&g.goals96.every(Array.isArray)?g.goals96.slice():[]
  const take=match=>{
   const i=old.findIndex(match)
   if(i>=0)return old.splice(i,1)[0]
  }
  // Reserve unchanged goals before matching minute and player corrections.
  // In particular, filling in a missing scorer is not another goal.
  const pairs=goals.map(e=>take(x=>key(normalize(x))===key(e)))
  goals.forEach((e,i)=>{pairs[i]??=take(x=>x[2]===e[2]&&e[4]&&eventName(x[4])===e[4])})
  goals.forEach((e,i)=>{pairs[i]??=take(x=>x[2]===e[2]&&x[0]===e[0]&&x[1]===e[1])})
  goals.forEach((e,i)=>{
   const prev=pairs[i]||take(x=>x[2]===e[2])
   const [minute,extra,side,type,who,helper]=e
   const at=minute+(extra?'+'+extra:'')+'분 '
   let corrected=false,assistChanged=false
   if(prev){
    const oldKey=key(prev),scorer=eventName(prev[4]),assist=eventName(prev[5])
    if(!who)e[4]=scorer
    if(!helper&&type!=='자책골')e[5]=assist
    corrected=prev[3]!==type||!!(scorer&&who&&who!==scorer)
    assistChanged=!!(assist&&helper&&helper!==assist)
    const sent=seen.has('a'+oldKey)
    seen.delete('g'+oldKey);seen.delete('a'+oldKey)
    if(!corrected)seen.add('g'+key(e))
    if(sent&&!assistChanged)seen.add('a'+key(e))
   }
   const k=key(e)
   add('g'+k,'goal',at+(who||g.names[side])+(corrected?' 득점 기록 정정':' '+type))
   if(helper&&type!=='자책골')add('a'+k,'assist',at+helper+(assistChanged?' 도움 기록 정정':' 도움'))
  })
  for(const e of old){
   const id='cancel-'+key(e)
   seen.delete('g'+key(e));seen.delete('a'+key(e))
   add(id,'goal',g.names[e[2]]+' 득점 취소 · '+r.score.join(' – '))
   seen.delete(id)
  }
  g.goals96=goals
 }
 function step(g,r,p,now,init=false){
  if(!validGame(g)||g.suspended||!validate(p,true))return []
  const result=[],seen=new Set(g.seen||[]),time=clock(g.t)
  if(r&&r.t!==g.t)return []
  const add=(key,kind,message,eligible=true)=>{
   if(seen.has(key))return
   seen.add(key)
   if(eligible&&(!init||kind==='start')&&p.kinds.includes(kind)&&!quiet(p,now))result.push({kind,message,key})
  }
  if((!r||r.state==='pre')&&now<time&&time-now<=p.lead*60000)
   add('start','start','경기 시작 '+Math.ceil((time-now)/60000)+'분 전')
  if(r&&['pre','in','post'].includes(r.state)){
   if(!current(g,r,now)){g.seen=[...seen];return result}
   if(!r.fastSource||r.verifiedEvents)g.sample145=sample(r)
   const during=now>=time&&now-time<300*60000
   if(r.l)add('xi','lineup','양 팀 선발 명단 발표',now<=time+600000)
   for(const [,pid,name,,,role] of r.kr||[]){
    if(role==='선발'||role==='교체 출전')add(role+pid,'player',name+' '+role,role==='선발'?now<=time+600000:during)
   }
   if(r.complete!==false&&during&&(!r.fastSource||r.verifiedEvents))scoreChanges(g,r,seen,add)
   if(r.state==='post'){
    if(r.score?.length===2)add('end','final','경기 종료 · '+r.score.join(' – '),during)
    for(const [,pid,name] of r.kr||[]){
     const score=r.stats?.find(x=>x[1]===pid)?.[3]
     if(Number.isFinite(score))add('r'+pid,'rating',name+' 평점 '+score.toFixed(1))
    }
   }
  }
  g.seen=[...seen].slice(-180)
  return result
 }
 const validPlayers=ids=>Array.isArray(ids)&&ids.length<=32&&new Set(ids).size===ids.length&&
  ids.every(id=>typeof id==='string'&&/^(?:[a-z]+(?:-[a-z]+)+|\d{1,12})$/.test(id)&&id.length<=60)
 function selectPlayers(o,ids,now){
  if(!validPlayers(ids))throw Error('Invalid player IDs')
  delete o.playerGames
  if(!ids.length){delete o.players;delete o.playerSince;return}
  o.players=ids
  o.playerSince=now
 }
 function playerAlerts(o,records,now,deliver=()=>true,calendar,tv,statuses){
  if(!o.players?.length||!validPlayers(o.players)||!Number.isFinite(o.playerSince)||!validate(o.prefs,true))return []
  if(now-o.playerSince>=30*86400000){selectPlayers(o,[],now);return []}
  const games=o.playerGames||={},changes=[]
  for(const [id,g] of Object.entries(games))if(now-clock(g.t)>86400000)delete games[id]
  for(const [id,r] of records){
   if(!/^\d{1,16}$/.test(id)||!validGame(r)||!Array.isArray(r.kr)||!['pre','in','post'].includes(r.state))continue
   const slot=booking(calendar,id,statuses)
   if(slot&&(slot.paused||slot.t!==r.t))continue
   const kr=r.kr.filter(x=>{
    const player=String(x[4]).replace(/^atlas\//,'')
    if(!o.players.includes(player))return false
    // A subscription survives transfers, but old club snapshots must not
    // produce alerts while the player's next registration is unresolved.
    if(x[3]==='대한민국')return true
    const club=calendar?.players?.[player],side=x[0]===0?r.a:r.b
    return club!==null&&tv?.eligible?.(calendar,player,r.t)!==false&&(!club||!/^\d+$/.test(side)||String(side)===String(club))
   })
   const time=clock(r.t)
   if(!kr.length||now-time>=300*60000||time-now>86400000)continue
   if(games[id]?.t!==r.t)games[id]={t:r.t,names:r.names,counts:{}}
   const g=games[id],fresh=current(g,r,now)
   // Baseline a game in progress on opt-in, including when its first snapshot arrives late.
   const init=!g.ready&&(time<=o.playerSince||sample(r)<=o.playerSince)
   const events=step(g,{...r,kr,events:[]},o.prefs,now,init)
   if(fresh){
    g.ready=true
    if(time<=now&&r.complete!==false&&(!r.fastSource||r.verifiedEvents)){
     for(const [side,pid,name] of kr){
      const stat=r.stats?.find(x=>x[0]===side&&String(x[1])===String(pid))
      if(!stat)continue
      for(const [index,kind,label] of [[8,'goal','득점'],[9,'assist','도움']]){
       const n=stat[index],key=kind+pid,old=g.counts[key]??0
       if(!Number.isInteger(n)||n<0||n===old)continue
       g.counts[key]=n
       if(!init&&o.prefs.kinds.includes(kind)&&!quiet(o.prefs,now))
        events.push({kind,message:name+' '+label+(n<old?' 기록 정정 · '+n+'개':n>1?' · '+n+'개':'')})
      }
     }
    }
   }
   // The explicit game subscription already covers both teams.
   if(!o.games?.[id]&&events.length){
    const lines=events.filter(event=>deliver(id,r,event)).map(e=>e.message)
    if(lines.length)changes.push({id,g,lines})
   }
  }
  return changes
 }
 // Use the viewing guide's verified transitions and aliases. A saved player
 // follows their club while the player subscription is active, never a favorite.
 function broadcastAlerts(o,calendar,guide,tv,history,watched,now,init=false){
  if(o.prefs?.broadcast!==true||!validate(o.prefs,true)||!calendar?.events||calendar.saved||!guide)return []
  const until=o.playerSince+30*86400000
  const players=validPlayers(o.players)&&Number.isFinite(o.playerSince)&&o.playerSince<=now&&now<until?o.players:[]
  const chosen=new Set(),pair=s=>typeof s==='string'?s.normalize('NFKC').replace(/\s/g,'').toLowerCase():''
  for(const [id,g] of Object.entries(o.games||{})){
   if(!/^\d{1,16}$/.test(id)||!validGame(g))continue
   const names=g.names.join(' vs '),key=tv.resolve(calendar,id,g.t,names)
   const row=calendar.events[key]
   if(row&&!row[4]&&pair(row[5])===pair(names)&&(row[0]===g.t||history[key]?.pair===row[5]))chosen.add(key)
  }
  const active={},verified=new Map()
  for(const [id,old] of Object.entries(history)){
   // The smaller home feed may omit a match still present in the full guide.
   if(!old?.pair||!tv.stamp(old.t)||now-clock(old.t)>=10800000)delete history[id]
  }
  for(const [id,info] of guide){
   if(info.ids&&id!==info.ids[0])continue
   const row=calendar.events[id]
   if(!row||row[4]||!row[5]||!tv.stamp(row[0])||!Number.isFinite(clock(row[0])))continue
   const t=row[0],time=clock(t),teams=info.teams||row.slice(1,3)
   const follows=players.some(k=>calendar.players?.[k]&&teams.includes(calendar.players[k])&&tv.eligible?.(calendar,k,t)!==false)
   if(now-time>=10800000||!chosen.has(id)&&!(time<until&&follows)){
    for(const k of info.ids||[id])delete history[k]
    continue
   }
   const previous=(info.ids||[id]).map(k=>history[k]).filter(x=>x?.pair===row[5]).sort((a,b)=>(b.checked||'').localeCompare(a.checked||''))[0]
   const official=info.type==='official'||info.unlisted||info.withdrawn
   if(official&&(!tv.stamp(info.checked)||!tv.evidence('official',info.id,info.source,info.checked)))continue
   if(!previous){
    history[id]=tv.baseline(t,row[5],info)
   }else if(!init&&official){
    active[id]=previous
    verified.set(id,info)
   }
  }
  // Keep the baseline current even in quiet hours or when the dedicated
  // watch already owns this notification. Do not replay it after removal.
  const changes=tv.changesFor(calendar,verified,active,now)
  Object.assign(history,active)
  return quiet(o.prefs,now)?[]:changes.filter(({id,info})=>!(info.ids||[id]).some(k=>watched?.[k]))
 }
 return {clock,kinds,validate,validGame,reschedule,step,quiet,validPlayers,selectPlayers,playerAlerts,broadcastAlerts}
})
