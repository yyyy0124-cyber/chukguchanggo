// Use the collector's match window and each fixture's checked time, all in KST.
window.ccMatchHealth=(()=>{
  const minute=60000;
  function kickoff(s){
    return /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s)?Date.parse(s+':00+09:00'):NaN;
  }
  function inspect(feed,fixtures,now=Date.now()){
    const expected=new Map(),schedule=new Map(),active=[],late=[],missing=[],overdue=[],invalid=[],stopped=[];
    let next=Infinity;
    function include(id,time,finished){
      const t=kickoff(time),age=(now-t)/minute;
      id=String(id);
      if(!Number.isFinite(t)||!/^\d+$/.test(id))return;
      if(finished)schedule.delete(id);
      else schedule.set(id,t);
    }
    for(const [key,r] of Object.entries(feed)){
      if(!/^\d+$/.test(key))continue;
      const age=(now-kickoff(r.t))/minute;
      if(!Number.isFinite(age)||!['pre','in','post'].includes(r.state)||!Array.isArray(r.score)){
        invalid.push(key);continue;
      }
      if(r.state==='post')continue;
      if((r.state==='pre'&&age>20)||(r.state==='in'&&age>300))overdue.push(key);
      if(r.state==='in'&&age< -120)invalid.push(key);
      include(key,r.t,false);
    }
    for(const [id,g] of Object.entries(feed._meta?.extra||{}))include(id,g[0],!!g[5]?.length);
    for(const [id,g] of fixtures)include(id,g[0],!!g[3]?.length);
    for(const [id,t] of schedule){
      if(feed[id]?.state==='post'&&kickoff(feed[id].t)===t)continue;
      if(t>now)next=Math.min(next,t);
      if(now-t>=-120*minute&&now-t<=300*minute)expected.set(id,t);
    }
    for(const [id,t] of expected){
      const r=feed[id];
      if(!r||kickoff(r.t)!==t){missing.push(id);continue}
      if(r.state==='post')continue;
      const at=Date.parse(r.checked);
      active.push({id,at});
      if(r.state==='in'&&r.clockDelayed)stopped.push(id);
      if(!Number.isFinite(at)||at>now+minute||now-at>=15*minute)late.push(id);
    }
    const oldest=active.length?Math.min(...active.map(a=>a.at)):NaN;
    return {active,oldest,late,missing,overdue,invalid,stopped,next,
      problem:!!(late.length||missing.length||overdue.length||invalid.length||stopped.length)};
  }
  function report(q,feed,calendar,now=Date.now()){
    const at=Date.parse(q.at),count=Object.keys(feed).filter(k=>/^\d+$/.test(k)).length;
    if(!Number.isFinite(at)||at>now+minute||!Array.isArray(q.flags)||!feed._meta?.form||!count)throw Error('format');
    const fixtures=Object.values(calendar).flatMap(league=>league.games.filter(g=>!league.interruptions?.[g[4]]).map(g=>[g[4],g]));
    const s=inspect(feed,fixtures,now);
    const retry=Object.keys(feed._meta.retry||{}).length;
    const reasons=[];
    if(s.stopped.length)reasons.push('경기 시간 재확인 중 '+s.stopped.length+'경기');
    if(s.invalid.length)reasons.push('잘못된 경기 정보 '+s.invalid.length+'건');
    if(s.missing.length)reasons.push('일정 대조 필요 '+s.missing.length+'경기');
    if(s.overdue.length)reasons.push('시작·종료 미확인 '+s.overdue.length+'경기');
    if(s.late.length)reasons.push('확인 지연 '+s.late.length+'경기');
    if(retry)reasons.push('재시도 대기 '+retry+'건');
    if(q.matches!==count)reasons.push('보고서와 경기 수 불일치');
    const extra=q.flags.filter(([label,key])=>!(label==='경기 재시도'&&feed._meta.retry?.[key]));
    if(extra.length)reasons.push('점검 경고 '+extra.length+'건');
    if(now-at>8*60*minute)reasons.push('점검 보고서 8시간 경과');
    const discovery=Date.parse(feed._meta.discovered);
    if(!Number.isFinite(discovery)||discovery>now+minute||now-discovery>8*60*minute)reasons.push('해외파 일정 확인 필요');
    return {...s,at,count,reasons};
  }
  return {inspect,report};
})();
