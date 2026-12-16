(function(root){
 'use strict';
 const news = typeof module==='object' && module.exports ? require('./news-filters.js') : root.SGNewsFilters;
 function topic(title){return !!news.transferStage(title)}
 function select(items,now=Date.now()){
  const urls=new Set(),titles=new Set();
  return items.map(n=>({...n,t:String(n.t||n.title||'').trim(),l:n.l||n.link||'',d:Number(n.d)||0})).filter(n=>news?.football(n)&&topic(n.t)&&/^https?:\/\//i.test(n.l)&&n.d>=now-7*86400000&&n.d<=now+300000).sort((a,b)=>b.d-a.d).filter(n=>{
   const u=new URL(n.l);u.hash='';['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(k=>u.searchParams.delete(k));
   const key=news.headline(n.t)+'|'+news.transferStage(n.t);if(urls.has(u.href)||titles.has(key))return false;urls.add(u.href);titles.add(key);return true;
  });
 }
 const api={topic,select};if(typeof module==='object'&&module.exports){module.exports=api;return;}root.SGTransferNews=api;
 const view=document.querySelector('[data-view="transfer"]');if(!view)return;
 view.classList.add('transfer-news-only');
 const heading=view.querySelector('.edition-heading');heading.querySelector('p').textContent='선수 이적·임대·재계약 소식';
 const section=document.createElement('section');section.id='transfer-news-section';section.innerHTML='<p class="note">최근 7일 · 이적 단계는 기사 제목을 기준으로 나눴어요. 최종 결과는 구단 공식 발표를 확인하세요.</p><ul class="plist" id="transfer-news-list"></ul>';view.append(section);
 let archive=[],players=[],wire=[]
 root.ccData55?.wire().then(data=>{
   const deny=root.ccData55.unavailable(data)
   wire=(data?.rows||[]).filter(r=>!deny.has(r[3])&&news.validLink(r[3])&&topic(r[2]))
     .map(([,date,t,l,src,,d])=>({t,l,src,d}))
   render()
 }).catch(()=>{})
 // A report remains a report, regardless of the wording of its headline.
 const backup={t:'안토니오 누사 영입설, 아스널에 이어 PSG도 관심',d:Date.parse('2026-12-14T23:32:00Z'),src:'스카이스포츠',l:'https://www.skysports.com/football/news/13623854/arsenal-transfer-news-psg-join-race-for-gunners-target-rb-leipzig-winger-antonio-nusa-paper-talk'};
 document.addEventListener('cc-home-players',e=>{
   players=e.detail.flatMap(p=>(p.news||[]).filter(n=>news?.football(n)).map(n=>({t:n.title,l:n.url,d:Date.parse(n.date+'T00:00:00+09:00'),day:n.date,src:n.source})))
   render()
 })

 function render(){
  const rows=select([...(root.HOME_INTL||[]),...(root.HOME_KR||[]),...(root.HOME_NT||[]),...wire,...archive,...players,backup]);
  const box=document.getElementById('transfer-news-list');box.replaceChildren();
  box.dataset.count=rows.length;
  if(!rows.length){const li=document.createElement('li');li.textContent='현재 불러온 기사 중 조건에 맞는 최근 이적 소식이 없습니다.';box.append(li);return;}
  rows.forEach(n=>{const li=document.createElement('li');li.className='intl-news-row';const meta=document.createElement('div');meta.className='intl-news-meta';meta.textContent=news.transferStage(n.t)+' · '+root.ccNewsSource(n.src||n.tag||new URL(n.l).hostname)+' · '+(n.day||new Date(n.d).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+' 한국시간');const a=document.createElement('a');a.href=n.l;a.target='_blank';a.rel='noopener noreferrer';const b=document.createElement('b');b.textContent=window.ccNewsTitle(n.t);a.append(b);li.append(meta,a);box.append(li);});
 }
 const previous=root.mixHomeNews;root.mixHomeNews=function(){const result=previous.apply(this,arguments);render();return result;};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()})
 setInterval(render,3600000)
 document.addEventListener('sg-news-archive',e=>{archive=e.detail||[];render();});render();
})(typeof globalThis!=='undefined'?globalThis:this);
