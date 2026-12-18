(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const el=(tag,t)=>{const n=document.createElement(tag);n.textContent=t;return n};
  const date=t=>new Date(t+9*3600000).toISOString().slice(0,10);
  function requireData(ok){if(!ok)throw Error('format')}
  function daily(days,info){
    requireData(days.length&&days.every(s=>/^\d{4}-\d\d-\d\d$/.test(s)&&s<=date(Date.now())&&date(Date.parse(s))===s));
    const first=days.sort()[0],last=days.at(-1);
    const old=first<=date(Date.now()-2*86400000);
    return [info+' · '+first+(first===last?'':' ~ '+last),old?'날짜 확인':'정상',old?'warn':'ok'];
  }
  const calendar='teams/data41/season47/calendar';
  const clock=ccData55.clock;
  function showHistory(feed,days,state){
    const box=$('history92'), records=new Map(),names=new Map();
    if(!box)return;
    for(const league of Object.values(days)){
      for(const g of league.games){
        const name=id=>{const v=league.teams?.[id];return Array.isArray(v)?v[0]:v};
        names.set(String(g[4]),[name(g[1]),name(g[2])].filter(Boolean).join(' vs '));
      }
    }
    for(const [id,at] of Object.entries(feed._meta.retry||{}))records.set(id,[[at,'재시도 대기']]);
    for(const id of state.missing)records.set(id,[[null,'경기 자료 대기']]);
    for(const [id,r] of Object.entries(feed)){
      if(!/^\d+$/.test(id))continue;
      if(r.names?.length===2)names.set(id,r.names.join(' vs '));
      const rows=[...(records.get(id)||[])];
      if(state.stopped.includes(id))rows.push([r.checked,'경기 시간 재확인 중']);
      if(state.late.includes(id))rows.push([r.checked,'갱신 지연']);
      const observations=Array.isArray(r.observations)?r.observations:[];
      if(r.checked)rows.push([r.checked,'최근 조회']);
      if(r.finalChecked&&!observations.some(x=>x[1]==='최종 점수 재확인'))rows.push([r.finalChecked,'최종 점수 재확인']);
      if(r.finishedAt&&!observations.some(x=>x[1]==='종료 확인'))rows.push([r.finishedAt,'종료 확인']);
      for(const row of [...observations].reverse()){
        if(rows.some(x=>x[0]===row[0]&&x[1]===row[1]))continue;
        rows.push(row);
      }
      if(rows.length)records.set(id,rows);
    }
    const open=new Set([...box.querySelectorAll('details[open]')].map(d=>d.dataset.id));
    const frag=document.createDocumentFragment();
    const priority=new Set([...state.missing,...state.late,...state.stopped,...Object.keys(feed._meta.retry||{})]);
    const ordered=[...records].sort(([i,a],[j,b])=>Number(priority.has(j))-Number(priority.has(i))||
      (Date.parse(b[0][0])||0)-(Date.parse(a[0][0])||0));
    for(const [id,rows] of ordered){
      const panel=el('details',''), label=el('summary',names.get(id)||'경기 '+id);
      panel.dataset.id=id;panel.open=open.has(id);
      label.append(el('small',rows[0][1]));
      panel.append(label);
      for(const [at,type,min,who,gap] of rows){
        const line=el('p','');
        const detail=type==='재시도 성공'&&who?'이전 시도 '+clock(Date.parse(who)):who;
        line.append(el('time',at?clock(Date.parse(at)):'대기'),el('span',[min,type,detail,gap>0?'이전 조회와 '+gap+'분 간격':''].filter(Boolean).join(' · ')));
        panel.append(line);
      }
      frag.append(panel);
    }
    box.replaceChildren(frag);
  }
  function match(q,feed,days,cups){
    const all={...days,...cups};
    const s=ccMatchHealth.report(q,feed,all);
    if(!cups||!ccCupBook.ids.every(id=>cups[id]?.games?.length))s.reasons.push('컵대회 일정 확인 필요');
    showHistory(feed,all,s);
    const trigger={push:'변경 후 점검',schedule:'예약 점검',workflow_dispatch:'수동 점검',backup:'경기 보조 점검',standby:'경기 예비 점검'}[q.trigger];
    const scheduled=Date.parse(q.scheduledAt);
    const hasTime=Number.isFinite(scheduled)&&scheduled<=s.at;
    const waiting=!s.active.length&&!s.problem;
    $('current56').textContent=waiting?'실시간 확인 대상 경기가 없어요':s.active.length?'실시간 확인 대상 '+s.active.length+'경기':'경기 상태를 확인해 주세요';
    $('timer56').textContent=waiting&&Number.isFinite(s.next)?
      '다음 경기 '+clock(s.next)+'\n실시간 확인 시작 '+clock(s.next-7200000):
      s.active.length&&Number.isFinite(s.oldest)&&s.oldest<=Date.now()+60000?
      '대상 경기 중 가장 이른 확인 '+clock(s.oldest):'경기센터에서 세부 일정을 확인할 수 있어요.';
    $('audit56').textContent=clock(s.at)+(trigger?' · '+trigger:'');
    $('scheduled56').textContent=hasTime?clock(scheduled)+(Date.now()-scheduled>28800000?' · 최근 기록 없음':''):'아직 확인된 기록 없음';
    $('reason56').hidden=!s.reasons.length;
    $('reason56').textContent=s.reasons.join(' · ');
    $('watch56').querySelector('.focus56').dataset.warn=String(!!s.reasons.length);
    $('watch56').hidden=false;
    const detail='저장된 '+s.count+'경기 · '+(s.reasons.length?s.reasons[0]:waiting?'실시간 확인 대기':'갱신 상태 정상');
    return [detail,s.reasons.length?'점검 필요':waiting?'대기':'정상',s.reasons.length?'warn':waiting?'idle':'ok'];
  }
  const jobs=[
    ['경기 결과와 선발 명단','/live/',['pulse/quality41','pulse/lineups',calendar,'cups'],match],
    ['대회 일정','/#matches',[calendar,'cups'],(d,cups)=>{
      const rows=Object.values(d);
      requireData([47,87,54,55,53,9080,9116,42,73,130,223].every(k=>d[k]?.games?.length));
      const count=window.ccCupBook?.ids.filter(id=>cups?.[id]?.games?.length).length;
      return daily(rows.map(r=>r.day),rows.length+'개 대회'+(count?' · 각국 컵대회 '+count+'개':''));
    }],
    ['해외파 기록','/players/korean/',['players/overseas','players/atlas/pool','players/coverage'],(core,pool,cover)=>{
      const extra=pool.players.filter(p=>p.kr),all=core.players.concat(extra);
      requireData(all.length>=32&&new Set(all.map(p=>p.id)).size===all.length&&extra.every(p=>cover.players.some(c=>c.id===p.id&&Array.isArray(c.fixtures))));
      return daily(all.map(p=>p.checked),all.length+'명');
    }],
    ['뉴스센터 편집 목록','/news/',['news/feed34'],rows=>{
      requireData(rows.length&&rows.every(r=>r[2]&&r[3]));
      return daily([rows.map(r=>r[1]).sort().at(-1)],rows.length+'건 · 최근 기사');
    }],
    ['경기 해설','/news/#briefs',['discovery-index'],index=>{
      const rows=index.filter(r=>r.kind==='brief'&&r.title&&r.url);
      return daily([rows.map(r=>r.date).sort().at(-1)],'최근 발행일');
    }]
  ];
  function row(title,href,[detail,label,tone]){
    const box=el('div',''),left=el('div',''),link=el('a',''),status=el('b',label);
    box.className='row';link.href=href;status.dataset.tone=tone;
    link.append(el('strong',title));left.append(link,el('p',detail));box.append(left,status);
    return box;
  }
  function local(){
    $('local').replaceChildren(...[['홈 해외축구','/#intl','intl'],['홈 국내축구','/#domestic','league'],['홈 대표팀','/#national','national'],['뉴스센터','/news/','centre']].map(([name,url,id])=>{
      const snap=ccData55.read('health.'+id,86400000),d=snap?.data;
      const state=!d?['아직 이 기기에서 확인한 기록이 없어요.','미확인','warn']:
        [ccData55.clock(snap.at)+' 확인 · '+(d.total-d.failed)+' / '+d.total+'개 출처 응답',d.failed?(d.failed===d.total?'연결 실패':'일부 지연'):'정상',d.failed?'warn':'ok'];
      return row(name,url,state);
    }));
  }
  async function json(url,ms){
    const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(ms)});
    if(!r.ok||r.headers.has('X-CC-Saved'))throw Error('network');
    return r.json();
  }
  // Collector commits may precede the static site. Keep the two match files on the same origin.
  async function pair(){
    const read=prefix=>Promise.all(['quality41','lineups'].map(file=>
      json(prefix+'pulse/'+file+'.json'+(prefix==='/'?'':'?m='+Math.floor(Date.now()/60000)),prefix==='/'?12000:4000)));
    try{return await read('https://raw.githubusercontent.com/yyyy0124-cyber/chukguchanggo/main/')}
    catch{return read('/')}
  }
  async function showWire(){
    const list=$('wire-status'),label=$('wire-time')
    const wire=await ccData55.wire()
    if(!wire){
      label.textContent='수집 기록을 불러오지 못했어요. 아래에서 이 브라우저의 연결 상태를 확인하세요.'
      list.replaceChildren()
      return
    }
    const codes={push:'변경 후 실행',schedule:'예약 실행',workflow_dispatch:'수동 실행'}
    const late=Date.now()-wire.at>90*60000
    const checks=wire.rows.filter(r=>r[7]).length+Object.keys(wire.direct||{}).length
    label.textContent=clock(wire.at)+' 한국시간 · '+(codes[wire.trigger]||'수집')+(late?' · 갱신 지연':'')+
      ' · 보관 '+wire.rows.length+'건 · 링크 점검 '+checks+'건 · 일시 숨김 '+ccData55.unavailable(wire).size+'건'
    const q=wire.quality
    if(q&&q.checked===wire.rows.length){
      label.textContent+=' · 기사 점검 '+q.checked+'건 · 분류 재검토 '+q.category+'건 · 이름 표기 검토 '+q.names+'건 · 매체명 검토 '+q.outlets+'건'
    }
    list.replaceChildren(...Object.values(wire.sources).map(s=>{
      const total=s.samples.length,n=s.samples.filter(Boolean).length
      const detail='마지막 성공 '+(s.lastOK?clock(s.lastOK):'기록 없음')+' · '+n+'/'+total+'회'+
        (total?' ('+Math.round(100*n/total)+'%)':'')+(s.ok?' · '+s.count+'건':'')+(s.retries?' · 재시도':'')
      const state=late?'지연':!s.ok?'실패':s.count?'정상':'0건'
      return row(s.name,'/news/',[detail,state,late||!s.ok?'warn':s.count?'ok':'idle'])
    }))
  }
  let last=0;
  async function run(){
    if($('refresh').disabled)return;
    $('refresh').disabled=true;$('checks').setAttribute('aria-busy','true');
    $('summary').textContent='공개 자료를 확인하고 있어요.';local();showWire().catch(()=>{$('wire-time').textContent='수집 기록을 확인할 수 없어요.'});
    const requests=new Map(),matches=pair();
    function get(file){
      if(file==='cups'){
        if(!requests.has(file))requests.set(file,window.ccCupBook?.load(true).catch(()=>null)??null);
        return requests.get(file);
      }
      if(file==='pulse/quality41')return matches.then(v=>v[0]);
      if(file==='pulse/lineups')return matches.then(v=>v[1]);
      if(!requests.has(file))requests.set(file,json('/'+file+'.json',12000));
      return requests.get(file);
    }
    const out=await Promise.all(jobs.map(async([name,url,files,check])=>{
      let state;
      try{state=check(...await Promise.all(files.map(get)));ccData55.save('monitor.'+url,state[0]);}
      catch(e){
        if(check===match)$('watch56').hidden=true;
        const old=ccData55.read('monitor.'+url)?.data;
        state=[(e.message==='format'?'자료 형식이나 항목 수를 확인해 주세요.':'자료를 불러오지 못했어요.')+(old?' 이전 확인 내역 · '+old:''),'확인 실패','fail'];
      }
      return row(name,url,state);
    }));
    $('checks').replaceChildren(...out);
    const n=$('checks').querySelectorAll('[data-tone=ok]').length;
    const idle=$('checks').querySelectorAll('[data-tone=idle]').length;
    last=Date.now();
    $('summary').textContent=clock(last)+' 확인 · 정상 '+n+'개'+(idle?' · 대기 '+idle+'개':'')+' · 점검 대상 '+(out.length-n-idle)+'개';
    $('checks').setAttribute('aria-busy','false');$('refresh').disabled=false;
  }
  function resume(){if(!document.hidden&&Date.now()-last>=300000)run()}
  document.addEventListener('visibilitychange',resume);
  setInterval(resume,60000);
  $('refresh').onclick=run;run();
})();
