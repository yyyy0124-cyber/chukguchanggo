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
  const jobs=[
    ['경기 결과와 선발 명단','/live/',['pulse/quality41','pulse/lineups'],(q,m)=>{
      const at=Date.parse(q.at), games=Object.keys(m).filter(k=>/^\d+$/.test(k));
      requireData(Number.isFinite(at)&&at<Date.now()+300000&&Array.isArray(q.flags)&&m._meta?.form&&games.length&&games.every(k=>['pre','in','post'].includes(m[k]?.state)&&Array.isArray(m[k].score)));
      const issues=q.flags.length||games.length!==q.matches,late=Date.now()-at>7200000;
      return [games.length+'경기 · '+ccData55.clock(at)+' 수집'+(issues?' · 점검 기록 불일치 또는 경고':''),issues?'점검 필요':late?'시각 확인':'정상',issues||late?'warn':'ok'];
    }],
    ['대회 일정','/#matches',['teams/data41/season47/calendar'],d=>{
      const rows=Object.values(d);
      requireData([47,87,54,55,53,9080,9116,42,73,130,223].every(k=>d[k]?.games?.length));
      return daily(rows.map(r=>r.day),rows.length+'개 대회');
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
  async function get(file){
    const r=await fetch('/'+file+'.json',{cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(!r.ok||r.headers.has('X-CC-Saved'))throw Error('network');
    return r.json();
  }
  async function run(){
    if($('refresh').disabled)return;
    $('refresh').disabled=true;$('checks').setAttribute('aria-busy','true');
    $('summary').textContent='공개 자료를 확인하고 있어요.';local();
    const out=await Promise.all(jobs.map(async([name,url,files,check])=>{
      let state;
      try{state=check(...await Promise.all(files.map(get)));ccData55.save('monitor.'+url,state[0]);}
      catch(e){
        const old=ccData55.read('monitor.'+url)?.data;
        state=[(e.message==='format'?'자료 형식이나 항목 수를 확인해 주세요.':'자료를 불러오지 못했어요.')+(old?' 이전 확인 내역 · '+old:''),'확인 실패','fail'];
      }
      return row(name,url,state);
    }));
    $('checks').replaceChildren(...out);
    const n=$('checks').querySelectorAll('[data-tone=ok]').length;
    $('summary').textContent=ccData55.clock(Date.now())+' 확인 · 정상 '+n+'개 · 점검 대상 '+(out.length-n)+'개';
    $('checks').setAttribute('aria-busy','false');$('refresh').disabled=false;
  }
  $('refresh').onclick=run;run();
})();
