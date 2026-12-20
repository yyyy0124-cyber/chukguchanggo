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
  async function collect(id,tasks,valid,progress) {
    const parts=tasks.map((_,i)=>read(id+'.'+i)),failed=[]
    const rows=()=>parts.flatMap(s=>Array.isArray(s?.data)?s.data.filter(valid):[])
    if(progress&&parts.some(s=>s?.data?.length))progress(rows())
    await Promise.all(tasks.map(async(task,i)=>{
      try{
        const data=await task
        if(!Array.isArray(data))throw Error('format')
        parts[i]=save(id+'.'+i,data.filter(valid).slice(0,100))
      }catch{
        failed.push(i)
        return
      }
      if(progress)progress(rows())
    }))
    const times=parts.filter(Boolean).map(s=>s.at)
    const state={failed:failed.length,total:tasks.length,restored:failed.filter(i=>parts[i]?.data?.some(valid)).length,
      oldest:times.length?Math.min(...times):null}
    save('health.'+id,state)
    return {rows:rows(),state}
  }
  // Bot commits need not trigger a Pages build. Read the published snapshot directly.
  function wire(){
    return once('wire',async()=>{
      const cached=read('wire',24*hour)?.data
      try{
        const u='https://raw.githubusercontent.com/yyyy0124-cyber/chukguchanggo/main/news/wire.json?m='+Math.floor(Date.now()/(5*minute))
        const load=url=>fetch(url,{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(3500)})
        let r=await load(u).catch(()=>null)
        if(!r?.ok)r=await load('/news/wire.json')
        if(!r.ok)throw Error('wire')
        const v=await r.json()
        if(v?.version!==1||!Number.isFinite(v.at)||v.at>Date.now()+5*minute||!Array.isArray(v.rows)||!v.sources)throw Error('format')
        if(!v.rows.every(r=>Array.isArray(r)&&r.length>=7&&r.slice(0,6).every(s=>typeof s==='string')&&Number.isFinite(r[6])))throw Error('rows')
        if(cached?.at>v.at)return cached
        save('wire',v)
        return v
      }catch{return cached||null}
    })
  }
  function unavailable(w){
    const denied=new Set()
    for(const r of w?.rows||[])if(r[7]?.miss>=2)denied.add(r[3])
    for(const [url,status] of Object.entries(w?.direct||{}))if(status.miss>=2)denied.add(url)
    return denied
  }
  function current(w,key){
    const s=w?.sources?.[key], t=s?.lastOK??w?.at
    return !!(s?.ok&&Number.isFinite(t)&&t<=Date.now()+5*minute&&Date.now()-t<30*minute)
  }
  function newsStatus(w){
    const entries=Object.entries(w?.sources||{})
    const times=entries.filter(([k])=>!/^market(?:_|$)/.test(k)).map(([,s])=>s.lastOK).filter(Number.isFinite)
    if(!times.length)return '서버 수집 시각 미확인'
    const delayed=entries.filter(([k])=>!current(w,k)).length
    return '일반 뉴스 수집 '+clock(Math.max(...times))+(delayed?' · '+delayed+'개 출처 지연':'')
  }
  async function retry(task){
    try{return await task()}catch(error){
      if(document.hidden||error?.name==='AbortError'||error?.name==='TimeoutError')throw error
      await new Promise(resolve=>setTimeout(resolve,650))
      if(document.hidden)throw error
      return task()
    }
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
  return {pulse,once,collect,wire,current,newsStatus,unavailable,retry,save,read,message,clock,roster};
})();
// The front page, recommendations and search use one immutable catalog per page load.
let catalog55;
window.ccIndex55 = (refresh=false) => {
  if(refresh===true)catalog55=null
  return catalog55 ??= fetch('/discovery-index.json',{cache:'no-cache',signal:AbortSignal.timeout(9000)})
  .then(async r=>{if(!r.ok)throw Error('catalog');const rows=await r.json();if(r.headers.get('X-CC-Saved')==='1')rows.saved100=true;return rows})
  .catch(error=>{catalog55=null;throw error;});
}
