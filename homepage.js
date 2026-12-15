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
    const title = String(n.t || n.title || '').trim();
    const href = (n.l || n.link) && safeURL(n.l || n.link);
    const d = Number(n.d) || Date.parse(n.date || '');
    let source = n.src || n.source || n.tag || '';
    if (!source && href) source = new URL(href).hostname.replace(/^www\./,'');
    return {title,href,d,source,category:n.category,tag:n.tag||n.cat,summary:n.summary,archive:!!n.archive,world:!!n.world,dayOnly:n.dayOnly};
  }
  function currentNews() {
    const seen = new Set();
    return stories.concat(archive,live).map(normalise).filter(n => {
      if (!filters?.football(n)) return false;
      if (!n.title || !n.href || !Number.isFinite(n.d) || n.d < Date.now()-3*DAY || n.d > Date.now()+300000) return false;
      const key = filters.headline(n.title);
      if (seen.has(n.href) || seen.has(key)) return false;
      seen.add(n.href); seen.add(key); return true;
    });
  }
  function renderNews() {
    const all = currentNews();
    const sorted = all.map(n=>({...n,topics:filters.classify(n)})).sort((a,b)=>b.d-a.d);
    if (roundup) roundup.hidden = !all.some(n=>n.world);
    const isPlayer = n => n.archive || (!n.world && n.topics.korean && n.topics.intl);
    const players = sorted.filter(isPlayer);
    const world = sorted.filter(n=>n.world || (!n.archive && !isPlayer(n) && n.topics.intl));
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
    const newsDate = n => n.dayOnly || dateText(n.d);
    listBox.setAttribute('aria-busy', String(!settled && !all.length));
    const teamFeed = document.getElementById('nt-feed')
    const teamNews = filters.select(all,'national',6)
    if(teamNews.length){
      teamFeed.replaceChildren(...teamNews.map(n=>{
        const a=document.createElement('a')
        a.href=n.href; a.target='_blank'; a.rel='noopener noreferrer'
        a.textContent=n.title
        const byline=document.createElement('small')
        byline.textContent=n.source+' · '+newsDate(n)
        a.append(byline)
        return a
      }))
    } else teamFeed.textContent=settled?'최근 3일 내 확인된 대표팀 기사가 없습니다.':'대표팀 소식을 확인하고 있어요.'
    const label = {all:'주요 소식',korean:'해외파 소식',intl:'해외축구 소식',domestic:'국내축구 · 최신순',national:'한국 대표팀 · 최신순',transfer:'선수 영입·이적·재계약 · 최신순'}[selected];
    status.textContent = rows.length ? '최근 3일 · '+label+' · 한국시간' : settled ? '최근 3일 내 확인된 기사가 없습니다.' : '최신 소식을 확인하고 있습니다.';
    listBox.innerHTML = rows.length ? rows.map(n => '<a class="hr-news" href="'+esc(n.href)+'" target="_blank" rel="noopener noreferrer"><h3>'+esc(n.title)+'</h3><div class="hr-news-meta"><span class="hr-source">'+esc(n.source)+'</span><time datetime="'+new Date(n.d).toISOString()+'">'+esc(newsDate(n))+'</time><span>원문 보기 ↗</span></div></a>').join('') : '<div class="hr-empty">'+(all.length ? '이 분야의 최근 소식이 아직 없습니다.' : settled ? '축구창고 가이드 · <a href="/mag/ucl/">챔스 진출 방식</a> · <a href="/mag/xg/">기대 득점 읽는 법</a><br>' : '뉴스를 불러오는 중입니다.')+'<a href="/news/">축구창고 경기 해설 보기 →</a></div>';
  }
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
  const previousNewsRender = window.renderHomeNewsLive;
  window.renderHomeNewsLive = function(items) {
    const accepted = (items || []).filter(n=>filters?.football(n));
    try { previousNewsRender(accepted); } finally { live = accepted; settled = true; renderNews(); }
  };
  live = window.SG_NEWS_CACHE || [];
  async function getText(path) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    try { const response = await fetch(path, {signal:controller.signal}); if (!response.ok) throw new Error('Unavailable'); return await response.text(); }
    finally { clearTimeout(timeout); }
  }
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
  scheduleHourly(renderNews,5);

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

  // Use the existing daily transfer dataset; do not label collection time as transfer date.
  const major = /토트넘|맨체스터|맨유|아스널|리버풀|첼시|레알|바르셀로나|뮌헨|파리|리옹|아틀레티코|유벤투스|밀란|tottenham|arsenal|chelsea|liverpool|manchester|madrid|barcelona|bayern|paris|lyon/i;
  async function renderTransfers() {
    const box = document.getElementById('sg-transfer-list');
    try {
      const data = JSON.parse(await getText('/transfer/tm.json'));
      const rows = (data.items || []).filter(r=>r.name && safeURL(r.url)).sort((a,b)=>(Number(!!b.kr)*2+Number(major.test(b.from+' '+b.to)))-(Number(!!a.kr)*2+Number(major.test(a.from+' '+a.to)))).slice(0,4);
      document.getElementById('hr-transfer-status').textContent = (data.updated ? data.updated+' 수집 · ' : '')+'Transfermarkt';
      box.innerHTML = rows.length ? rows.map(r=>'<div class="sg-tr"><span class="sg-badge" style="background:var(--hr-soft);color:var(--hr-brand);padding:5px 8px;border-radius:6px;font-size:12px">이적</span><a href="'+esc(safeURL(r.url))+'" target="_blank" rel="noopener noreferrer"><b>'+esc(r.name)+'</b><small>'+esc(sgKoClub(r.from)||r.from)+' → '+esc(sgKoClub(r.to)||r.to)+'</small></a></div>').join('') : '<p class="hr-empty">새 이적 소식이 아직 없습니다.</p>';
    } catch (_) { box.innerHTML='<p class="hr-empty">이적 소식을 불러오지 못했습니다. <a href="/transfer/">이적시장 보기 →</a></p>'; }
  }
  // Existing asynchronous collectors call this renderer as their data arrives.
  let transferRequest;
  window.sgRenderTransfers = function() { if (!transferRequest) transferRequest=renderTransfers().finally(()=>{transferRequest=null;}); return transferRequest; };
  window.sgRenderTransfers();
})();
