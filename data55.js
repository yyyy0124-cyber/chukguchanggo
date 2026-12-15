// Public feed snapshots only. No account, favorites or search data.
window.ccData55 = (() => {
  'use strict';
  const minute = 60000, hour = minute * 60;
  const memory = new Map(), active = new Map();
  const key = id => 'cc.data55.' + id;
  const clock = ms => new Date(ms).toLocaleString('ko-KR', {
    timeZone:'Asia/Seoul', month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit', hour12:false
  });
  function read(id, ttl=72*hour) {
    let value = memory.get(id);
    try {
      const saved = JSON.parse(localStorage.getItem(key(id)));
      if(saved && (!value || saved.at > value.at))value=saved;
    } catch {}
    const age = Date.now()-value?.at;
    return Number.isFinite(age) && age>=0 && age<ttl ? value : null;
  }
  function save(id, data) {
    const value={at:Date.now(),data};
    memory.set(id,value);
    try { localStorage.setItem(key(id),JSON.stringify(value)); } catch {}
    return value;
  }
  function once(id, task) {
    if(!active.has(id))active.set(id,Promise.resolve().then(task).finally(()=>active.delete(id)));
    return active.get(id);
  }
  // Preserve each source separately. A successful empty response clears that source.
  async function collect(id, tasks, valid) {
    const result=await Promise.allSettled(tasks);
    const rows=[], failed=[], times=[];
    let restored=0;
    result.forEach((r,i)=>{
      const name=id+'.'+i;
      let source;
      if(r.status==='fulfilled' && Array.isArray(r.value)) {
        source=save(name,r.value.filter(valid).slice(0,100));
      } else {
        failed.push(i);
        source=read(name);
        if(Array.isArray(source?.data)&&source.data.length)restored++;
      }
      if(Array.isArray(source?.data)) {
        rows.push(...source.data.filter(valid));
        times.push(source.at);
      }
    });
    const state={failed:failed.length,total:tasks.length,restored,oldest:times.length?Math.min(...times):null};
    save('health.'+id,state);
    return {rows,state};
  }
  function message(s) {
    if(!s)return '소식 확인 중';
    const time=s.oldest ? clock(s.oldest)+' 기준' : '';
    if(!s.failed)return time;
    const warning=s.failed===s.total?'연결 실패':'일부 소식 갱신 지연';
    return [warning,s.restored?'이전 자료 포함':'',time].filter(Boolean).join(' · ');
  }
  function pulse(fn,interval=5*minute) {
    let last=null, timer, running=false;
    async function run(force=false) {
      clearTimeout(timer);
      if(document.hidden || running)return;
      const remain=last===null ? 0 : interval-(Date.now()-last);
      if(force!==true && remain>0){timer=setTimeout(run,remain);return;}
      running=true;
      try { await fn(); }
      finally {
        last=Date.now();
        running=false;
        if(!document.hidden)timer=setTimeout(run,interval);
      }
    }
    document.addEventListener('visibilitychange',()=>run());
    run();
    return ()=>run(true);
  }
  async function roster() {
    return once('roster',async()=>{
      const valid=data=>Array.isArray(data?.players)&&data.players.length>0&&
        new Set(data.players.map(p=>p?.id)).size===data.players.length&&
        data.players.every(p=>p&&/^[a-z-]+$/.test(p.id)&&p.name&&Array.isArray(p.fixtures)&&
          Array.isArray(p.news)&&p.news.length&&[p.starts,p.subs,p.goals,p.assists,p.minutes??0].every(n=>Number.isInteger(n)&&n>=0));
      try {
        const r=await fetch('/players/overseas.json',{cache:'no-cache',signal:AbortSignal.timeout(10000)});
        if(!r.ok || r.headers.has('X-CC-Saved'))throw Error('roster unavailable');
        const data=await r.json();
        if(!valid(data))throw Error('invalid roster');
        save('roster',data);
        return {raw:JSON.stringify(data),cached:false};
      } catch(error) {
        const old=read('roster',48*hour);
        if(!valid(old?.data))throw error;
        return {raw:JSON.stringify(old.data),cached:true,at:old.at};
      }
    });
  }
  return {pulse,once,collect,save,read,message,clock,roster};
})();
// The front page, recommendations and search use one immutable catalog per page load.
let catalog55;
window.ccIndex55 = () => catalog55 ??= fetch('/discovery-index.json',{cache:'no-cache',signal:AbortSignal.timeout(9000)})
  .then(r=>{if(!r.ok)throw Error('catalog');return r.json();})
  .catch(error=>{catalog55=null;throw error;});
