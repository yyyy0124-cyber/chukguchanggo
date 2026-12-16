/* Home presentation uses the existing collectors; no additional external feeds. */
(function () {
  'use strict';
  const home = document.getElementById('sg-home');
  if (!home) return;
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeURL = value => { try { const u = new URL(value, location.href); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch (_) { return ''; } };
  const dateText = value => new Date(value).toLocaleString('ko-KR', {timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
  const DAY = 86400000;
  const filters = window.SGNewsFilters;
  let live = [], archive = [], selected = 'all', settled = false;
  const listBox = document.getElementById('hr-news-list');
  const status = document.getElementById('hr-news-status');

  document.getElementById('sg-tools-grid').innerHTML = SG_POPULAR_TOOLS.slice(0,4).map(SGToolCard).join('');
  document.querySelector('#sg-mag-sec .sg-more').setAttribute('href','/mag/');
  document.querySelectorAll('#sg-mag-grid > a').forEach((a,i) => { const slug=['watch','boots','xg'][i]; if(slug) a.setAttribute('href','/mag/'+slug+'/'); });
  const input = document.getElementById('gsearch');
  input.placeholder = '선수·도구·글 검색';
  input.setAttribute('aria-label', '선수, 도구, 글, 영상 검색');
  const settings = document.createElement('button');
  settings.id = 'hr-settings'; settings.type = 'button'; settings.textContent = '설정 · 블랙 / 화이트 모드';
  settings.onclick = event => { event.stopPropagation(); window.sgSheetClose(false); window.scrollTo({top:0,behavior:'instant'}); toggleCfg(); const first = document.querySelector('#cfg-panel button'); if (first) first.focus(); };

  document.addEventListener('keydown', event => {
    const panel = document.getElementById('cfg-panel');
    if (event.key === 'Escape' && !panel.hidden) {
      panel.hidden = true;
      const target = document.getElementById('cfg-btn');
      target.focus();
    }
  });

  const roundup = document.getElementById('world-roundup');
  const stories = roundup ? [...roundup.querySelectorAll('a[data-source]')].filter(a=>{
    const keep=filters?.football({title:a.querySelector('b')?.textContent,href:a.href,
      summary:a.querySelector('span')?.textContent,source:a.dataset.source});
    if(!keep)a.remove();
    return keep;
  }).map(a => ({
    t:a.querySelector('b').textContent, l:a.href, src:a.dataset.source, category:'intl', world:true,
    d:Date.parse(roundup.dataset.date+'T00:00:00+09:00'), dayOnly:roundup.dataset.date
  })) : [];
  function normalise(n) {
    let title = String(n.t || n.title || '').trim();
    const href = (n.l || n.link) && safeURL(n.l || n.link);
    const d = Number(n.d) || Date.parse(n.date || '');
    let source = n.src || n.source || n.tag || '';
    const split=title.lastIndexOf(' - ')
    if(href&&new URL(href).hostname==='news.google.com'&&split>0&&title.length-split<34){
      source=title.slice(split+3).trim()
      title=title.slice(0,split)
    }
    if (!source && href) source = new URL(href).hostname.replace(/^www\./,'');
    return {title,href,d,source,unknownTime:n.unknownTime,category:n.category,tag:n.tag||n.cat,summary:n.summary,archive:!!n.archive,world:!!n.world,dayOnly:n.dayOnly};
  }
  function currentNews() {
    const seen = new Set();
    const denied=ccData55.unavailable(ccData55.read('wire',86400000)?.data)
    return stories.concat(archive,live).map(normalise).filter(n => {
      if (!filters?.football(n)) return false;
      if (!n.title || !n.href || denied.has(n.href) || !filters.validLink(n.href) || !Number.isFinite(n.d) || n.d < Date.now()-3*DAY || n.d > Date.now()+300000) return false;
      const key = filters.headline(n.title)+'|'+filters.transferStage(n.title);
      if (seen.has(n.href) || seen.has(key)) return false;
      seen.add(n.href); seen.add(key); return true;
    });
  }
  function renderNews() {
    const blocked=window.ccReader?.pref('hidden')||[]
    const all = currentNews().filter(n=>!blocked.includes(n.source));
    roundup?.querySelectorAll('a[data-source]').forEach(a=>{a.hidden=blocked.includes(a.dataset.source)})
    const sorted = all.map(n=>({...n,topics:filters.classify(n)})).sort((a,b)=>b.d-a.d);
    if (roundup) roundup.hidden = !all.some(n=>n.world);
    const isPlayer = n => n.topics.korean;
    const players = sorted.filter(isPlayer);
    const world = sorted.filter(n=>!isPlayer(n) && n.topics.intl);
    // Keep both desks visible alongside the live feed. Dated stories carry no publication time.
    const focus = (items, test) => {
      const first = items.find(test);
      return first && items[0].d-first.d<DAY ? first : items[0];
    };
    const playerLead = focus(players,n=>n.archive);
    const worldLead = focus(world,n=>n.world);
    let rows;
    if (selected==='all') {
      const latest = sorted.filter(n=>!n.archive && !n.world);
      rows = [...new Set([playerLead,worldLead,...latest,players[1],world[1],...sorted].filter(Boolean))].slice(0,4);
    } else if (selected==='korean' || selected==='intl') {
      const [lead,items] = selected==='korean' ? [playerLead,players] : [worldLead,world];
      rows = [...new Set([lead,...items].filter(Boolean))].slice(0,6);
    } else {
      rows = filters.select(sorted,selected);
    }
    const reader=window.ccReader
    const newsDate = n => n.unknownTime?'시각 미제공':n.dayOnly || dateText(n.d);
    listBox.setAttribute('aria-busy', String(!settled && !all.length));
    const teamFeed = document.getElementById('nt-feed')
    const teamNews = filters.select(all,'national',6)
    if(teamNews.length){
      teamFeed.replaceChildren(...teamNews.map(n=>{
        const a=document.createElement('a')
        a.href=n.href; a.target='_blank'; a.rel='noopener noreferrer'
        a.textContent=window.ccNewsTitle(n.title)
        const byline=document.createElement('small')
        byline.textContent=window.ccNewsSource(n.source)+' · '+newsDate(n)
        a.append(byline)
        return a
      }))
    } else teamFeed.textContent=settled?'최근 3일 내 확인된 대표팀 기사가 없습니다.':'대표팀 소식을 확인하고 있어요.'
    const label = {all:'주요 소식',korean:'해외파 소식',intl:'해외축구 소식',domestic:'국내축구 · 최신순',national:'한국 대표팀 · 최신순',transfer:'선수 영입·이적·재계약 · 최신순'}[selected];
    status.textContent = rows.length ? '최근 3일 · '+label+' · 한국시간' : failed ? '뉴스 연결이 원활하지 않아요.' : settled ? '최근 3일 내 확인된 기사가 없습니다.' : '최신 소식을 확인하고 있습니다.';
    listBox.innerHTML = rows.length ? rows.map(n => '<a class="hr-news" href="'+esc(n.href)+'" target="_blank" rel="noopener noreferrer"><h3>'+esc(window.ccNewsTitle(n.title))+'</h3><div class="hr-news-meta"><span class="hr-source">'+esc([filters.transferStage(n.title),window.ccNewsSource(n.source)].filter(Boolean).join(' · '))+'</span><time datetime="'+new Date(n.d).toISOString()+'">'+esc(newsDate(n))+'</time><span>원문 보기 ↗</span></div></a>').join('') : '<div class="hr-empty">'+(all.length ? '이 분야의 최근 소식이 아직 없습니다.' : failed ? '새 소식을 불러오지 못했어요. ' : settled ? '축구창고 가이드 · <a href="/mag/ucl/">챔스 진출 방식</a> · <a href="/mag/xg/">기대 득점 읽는 법</a><br>' : '뉴스를 불러오는 중입니다.')+'<a href="/news/">축구창고 경기 해설 보기 →</a></div>';
    if(reader){
      listBox.querySelectorAll('a.hr-news').forEach((a,i)=>{
        const n=rows[i], x={title:n.title,from:n.source,ms:n.d,dayOnly:!!n.dayOnly,unknownTime:n.unknownTime}
        a.querySelector('time').replaceWith(reader.timestamp(x))
        a.after(reader.bookmark(a,x))
      })
      reader.repaint()
    }
  }
  window.addEventListener('storage',e=>{if(!e.key||e.key==='cc.news.hidden')renderNews()})
  home.querySelectorAll('[data-news-filter]').forEach(button => button.addEventListener('click', () => {
    selected = button.dataset.newsFilter;
    home.querySelectorAll('[data-news-filter]').forEach(b => b.setAttribute('aria-pressed', String(b===button)));
    renderNews();
  }));
  home.addEventListener('click',event=>{
    const a=event.target.closest('a[href]');
    if(a && typeof window.gtag==='function' && a.origin===location.origin)
      window.gtag('event','home_content_click',{link_url:a.pathname});
  });
  const health=document.getElementById('health55'),retry=document.getElementById('retry55');
  let failed=false;
  document.addEventListener('cc-news-health',({detail})=>{
    const totals=detail.reduce((a,s)=>({failed:a.failed+s.failed,total:a.total+s.total,restored:a.restored+s.restored,
      oldest:Math.min(a.oldest||Infinity,s.oldest||Infinity)}),{failed:0,total:0,restored:0});
    if(!Number.isFinite(totals.oldest))totals.oldest=null;
    failed=totals.failed>0;
    health.textContent=ccData55.message(totals);
    retry.hidden=!failed;
    if(detail.length===3)settled=true;
    renderNews();
  });
  retry.onclick=async()=>{retry.disabled=true;try{await window.refreshNews55();}finally{retry.disabled=false;}};
  const previousNewsRender = window.renderHomeNewsLive;
  window.renderHomeNewsLive = function(items) {
    const accepted = (items || []).filter(n=>filters?.football(n));
    try { previousNewsRender(accepted); } finally { live = accepted; settled = true; renderNews(); }
  };
  live = window.SG_NEWS_CACHE || [];
  // The player feed has publication dates only. Never display an invented kickoff or news time.
  document.addEventListener('cc-home-players', ({detail})=>{
    if (!Array.isArray(detail)) return;
    archive=detail.flatMap(p=>Array.isArray(p.news)?p.news:[])
      .filter(n=>n?.source && filters?.football(n) && /^https:\/\//i.test(n.url) && /^\d{4}-\d{2}-\d{2}$/.test(n.date))
      .map(n=>({t:n.title,l:n.url,d:Date.parse(n.date+'T00:00:00+09:00'),dayOnly:n.date,src:n.source,category:'intl',archive:true}));
    renderNews();
  });
  renderNews();
  setTimeout(()=>{settled=true;renderNews();},12000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderNews();});

  // Extend the existing tool/article search without changing its navigation behavior.
  const previousSearch = window.gSearch;
  window.gSearch = function() {
    previousSearch();
    const q = input.value.trim().toLowerCase(); if (!q) return;
    const out = document.getElementById('gs-out');
    const players = (window.SG_PLAYERS_DB || []).filter(p=>(p.nameKo+' '+p.nameEn).toLowerCase().includes(q));
    const videos = (window.SG_VIDEOS || []).filter(v=>(v.title||'').toLowerCase().includes(q)).slice(-4).reverse();
    let extra = players.length ? '<div class="gcat">한국 선수</div>'+players.map(p=>'<a href="/players/'+encodeURIComponent(p.slug)+'/">'+esc(p.nameKo)+'</a>').join('') : '';
    if (videos.length) extra += '<div class="gcat">축구창고 영상 · YouTube</div>'+videos.map(v=>'<a href="'+esc(safeURL(v.href))+'" target="_blank" rel="noopener noreferrer">'+esc(v.title)+' ↗</a>').join('');
    if (extra) { if (!out.querySelector('a')) out.innerHTML=''; out.insertAdjacentHTML('afterbegin',extra); }
  };

})();
