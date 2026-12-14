(() => {
  'use strict';
  const byId=id=>document.getElementById(id);
  const report=name=>{if(typeof window.gtag==='function')window.gtag('event', name);};
  function route(rank){
    const label=rank+'위 · ';
    if(rank<=8)return label+'16강 직행. 플레이오프를 통과한 팀과 만나며, 원칙적으로 16강 2차전은 홈에서 치릅니다.';
    if(rank>24)return label+'리그 페이즈 탈락. 플레이오프에 진출하려면 24위 이상이어야 합니다.';
    const seeded=rank<=16;
    const opponent=23-2*Math.floor((rank-9)/2);
    return label+'플레이오프 '+(seeded?'시드팀':'비시드팀')+'. '+opponent+'위 또는 '+(opponent+1)+'위 중 한 팀과 만나요. 원칙적으로 2차전은 '+(seeded?'홈':'원정')+'에서 치릅니다.';
  }
  const rank=byId('rank-choice');
  if(rank){
    const update=()=>{byId('rank-answer').textContent=route(Number(rank.value));};
    rank.addEventListener('change',()=>{update();report('ucl_rank_check');});
    window.addEventListener('pageshow',update);
    update();
  }
  const visit=byId('visit-check');
  if(visit){
    const boxes=Array.from(visit.querySelectorAll('input'));
    let completed=false;
    function progress(user){
      const n=boxes.filter(b=>b.checked).length;
      const done=n===boxes.length;
      byId('visit-status').textContent=n+' / '+boxes.length+' 확인'+(done?' · 준비 완료!':'');
      if(user && done && !completed){report('kleague_check_complete');completed=true;}
    }
    visit.addEventListener('change',()=>progress(true));
    window.addEventListener('pageshow',()=>progress(false));
    progress(false);
  }
  const chart=byId('shoe-chart');
  if(chart){
    const form=byId('calculator'),result=byId('result');
    const rows=Array.from(chart.querySelectorAll('[data-mm]'));
    const clear=()=>rows.forEach(r=>r.classList.remove('match'));
    form.addEventListener('input',clear);
    form.addEventListener('submit',()=>{
      clear();
      if(result.dataset.export!=='ok')return;
      const n=Math.max(form.elements.left.valueAsNumber,form.elements.right.valueAsNumber);
      const upper=rows.findIndex(r=>Number(r.dataset.mm)>=n);
      if(upper<0)return;
      rows[upper].classList.add('match');
      if(upper>0 && n!==Number(rows[upper].dataset.mm))rows[upper-1].classList.add('match');
      report('boot_size_check');
    });
  }
})();