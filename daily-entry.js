(() => {
  'use strict';
  // Use existing game saves. Do not store or send answers here.
  const games = {balance:['cc.balance.day.v1',3,2],quiz:['cc.fanquiz.v1',5,3]};
  const day = () => Math.floor((Date.now()+32400000)/86400000);
  function refresh() {
    for (const a of document.querySelectorAll('.cc-daily [data-round]')) {
      const [key,total,limit] = games[a.dataset.round];
      let count=0;
      try {
        const v=JSON.parse(localStorage.getItem(key));
        if (v?.day===day() && Array.isArray(v.answers) && v.answers.length<=total &&
            v.answers.every(n=>Number.isInteger(n)&&n>=0&&n<limit)) count=v.answers.length;
      } catch {}
      a.querySelector('small').textContent=count===total?'오늘 완료 · 결과 보기':
        count?count+'/'+total+' · 이어하기':'오늘의 '+total+'문제';
    }
  }
  refresh();
  for(const event of ['pageshow','storage','focus']) window.addEventListener(event,refresh);
  document.addEventListener('visibilitychange',refresh);
  setInterval(refresh,60000);
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a || typeof window.gtag!=='function')return;
    const id=a.dataset.round;
    if(id && a.closest('#sg-home'))window.gtag('event','home_'+id+'_click',{link_name:id});
    if(a.closest('#sg-home .sg-shortcuts'))window.gtag('event','home_shortcut_click',{link_name:a.pathname.split('/')[2]});
    if(a.closest('#sg-home .media-heading')&&a.classList.contains('sg-lead'))window.gtag('event','home_feature_click',{link_url:a.pathname});
  });
})();