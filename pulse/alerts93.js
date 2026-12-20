// Shared by the open page and the optional Web Push dispatcher. Only transitions trigger alerts.
;((root,create)=>{
 const api=create()
 if(typeof module==='object'&&module.exports)module.exports=api
 else root.ccAlerts93=api
})(globalThis,()=>{
 const clock=t=>Date.parse(t+':00+09:00')
 const kinds=['start','lineup','player','goal','assist','final','rating']
 const quiet=(prefs,now)=>{const h=new Date(now+32400000).getUTCHours();return prefs.quiet&&(h<7||h>=23)}
 function validate(p){
  return !!p&&[10,30,60].includes(p.lead)&&typeof p.quiet==='boolean'&&Array.isArray(p.kinds)&&p.kinds.length>0&&p.kinds.length<=kinds.length&&p.kinds.every(k=>kinds.includes(k))
 }
 function validGame(v){
  return v&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v.t)&&Number.isFinite(clock(v.t))&&Array.isArray(v.names)&&v.names.length===2&&v.names.every(s=>typeof s==='string'&&s.length>0&&s.length<=90)
 }
 function step(g,r,p,now,init=false){
  if(!validGame(g)||!validate(p))return []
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
   const age=now-Date.parse(r.checked)
   if(!Number.isFinite(age)||age< -60000||age>15*60000){g.seen=[...seen];return result}
   const during=now>=time&&now-time<300*60000
   if(r.l)add('xi','lineup','양 팀 선발 명단 발표',now<=time+600000)
   for(const [,pid,name,,,role] of r.kr||[]){
    if(role==='선발'||role==='교체 출전')add(role+pid,'player',name+' '+role,role==='선발'?now<=time+600000:during)
   }
   if(r.complete!==false&&during&&(!r.fastSource||r.verifiedEvents)){
    const goals=(r.events||[]).filter(e=>['득점','PK 득점','자책골'].includes(e[3]))
    const matchesScore=r.score?.length===2?[0,1].every(side=>goals.filter(e=>e[2]===side).length===Number(r.score[side])):goals.length>0
    if(matchesScore){
     const key=e=>e.slice(0,5).join('-')
     const old=Array.isArray(g.goals96)&&g.goals96.every(Array.isArray)?g.goals96:[]
     const removed=old.filter(e=>!goals.some(n=>key(n)===key(e)))
     for(const e of removed){seen.delete('g'+key(e));seen.delete('a'+key(e))}
     for(const e of goals){
      const [minute,extra,side,type,who,helper]=e
      const k=key(e),at=minute+(extra?'+'+extra:'')+'분 '
      const changed=!old.some(x=>key(x)===k)?removed.findIndex(x=>x[2]===side):-1
      if(changed>=0)removed.splice(changed,1)
      add('g'+k,'goal',at+(who||g.names[side])+(changed>=0?' 득점 기록 정정':' '+type))
      if(helper&&type!=='자책골')add('a'+k,'assist',at+helper+' 도움')
     }
     for(const e of removed){
      const id='cancel-'+key(e)
      add(id,'goal',g.names[e[2]]+' 득점 취소 · '+r.score.join(' – '))
      seen.delete(id)
     }
     g.goals96=goals.map(e=>e.slice(0,5))
    }
   }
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
 return {clock,kinds,validate,validGame,step,quiet}
})
