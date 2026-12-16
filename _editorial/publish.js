function publish(d,files){
  'use strict';
  const site='https://chukguchanggo.com',date=d.date,path='/news/'+date+'/',url=site+path;
  const check=(ok,why)=>{if(!ok)throw Error(why)};
  const valid=(s,n=200)=>typeof s==='string'&&s.trim()&&s.length<=n&&!/[\x00-\x1f<>]/.test(s);
  const esc=s=>String(s).replace(/["&'<>]/g,c=>({'&':'&amp;','"':'&quot;',"'":'&#39;','<':'&lt;','>':'&gt;'}[c]));
  const one=(s,mark,value)=>{check(s.split(mark).length===2,'marker: '+mark);return s.replace(mark,()=>value)};
  check(/^\d{4}-\d\d-\d\d$/.test(date)&&new Date(date+'T00:00:00Z').toISOString().startsWith(date),'date');
  // Use the release already on the news page. Never emit a partial header.
  const news=files['news/index.html']
  const rev=new Set([...news.matchAll(/\/(?:site-frame\.(?:css|js)|front-stories\.js)\?v=([\w-]+)"/g)].map(m=>m[1]))
  const [frame]=rev
  check(rev.size===1&&['site-frame.css','site-frame.js','front-stories.js'].every(name=>news.includes('/'+name+'?v='+frame+'"')),'inconsistent shared assets')
  const image=path+'cover.webp'
  check(valid(d.imageAlt,70)&&!d.imageAlt.includes('AI 생성'),'imageAlt')
  const alt=d.imageAlt+' · AI 생성 이미지'
  const search=JSON.parse(files['discovery-index.json']),map=files['sitemap.xml'];
  check(!files[path.slice(1)+'index.html']&&!map.includes(url)&&!search.some(x=>x.url===path||x.title===d.title||x.kind==='brief'&&x.match===d.match&&x.home===d.home&&x.away===d.away||x.kind==='brief'&&x.date>=date),'duplicate or out of order');
  for(const [key,n] of Object.entries({title:70,short:38,deck:60,category:20,match:42,home:15,away:15,summary:145,intro:450}))check(valid(d[key],n),key);
  check(d.goals.length<=30&&d.home!==d.away,'match');
  check(d.sections.length>=2&&d.sections.every(a=>a.length>=2&&a.every(v=>valid(v,600)))&&d.sections.flat().join('').length>=350,'analysis');
  let h=0,a=0;
  for(const [minute,player,x,y] of d.goals){
    check(valid(minute,16)&&valid(player,45)&&Number.isInteger(x)&&Number.isInteger(y)&&x>=h&&y>=a&&x+y===h+a+1,'score');
    h=x;a=y;
  }
  const domains=new Set();
  for(const [name,link] of d.sources){
    check(valid(name)&&valid(link,800)&&/^https:\/\/[a-z0-9.-]+\//i.test(link),'source');
    domains.add(link.split('/')[2].replace(/^www\./,''));
  }
  check(domains.size>=2,'sources');
  check(d.related.length>=2&&d.related.every(([n,u])=>valid(n)&&/^\/(mag|tools|news|players|teams)\/[a-z0-9-]+\/$/.test(u)&&map.includes('<loc>'+site+u+'</loc>')),'related');
  const item={id:'brief-'+date,kind:'brief',url:path,date,category:d.category,title:d.title,desc:d.summary,short:d.short,deck:d.deck,match:d.match,home:d.home,away:d.away,score:h+' – '+a};
  item.image=image
  const briefs=[item,...search.filter(x=>x.kind==='brief')]
  const recent=briefs.slice(0,30)
  const schema={'@context':'https://schema.org','@type':'NewsArticle',headline:d.title,url,inLanguage:'ko-KR',articleSection:d.category,image:site+image,description:d.summary,datePublished:date,mainEntityOfPage:url,author:{'@type':'Organization',name:'축구창고',url:site+'/'},publisher:{'@type':'Organization',name:'축구창고',url:site+'/'},citation:d.sources.map(x=>x[1])};
  const crumbs={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[['홈',site+'/'],['경기 해설',site+'/news/'],[d.title,url]].map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))}
  const linkable=search.filter(x=>x.category==='해외파'&&x.kind==='player'&&/^\/players\/(?:atlas\/)?[a-z0-9-]+\/$/.test(x.url)||x.kind==='club'&&/^\/teams\/[a-z0-9-]+\/$/.test(x.url))
  const articleText=[d.title,d.intro,...d.sections.flat()].join(' ')
  const links=linkable.flatMap(x=>{
    const club=x.kind==='club',name=x.title.split(/ 경기 | 순위| 일정/)[0]
    if(club?![d.home,d.away].includes(name):name.length<3||!articleText.includes(name))return []
    if(!map.includes('<loc>'+site+x.url+'</loc>'))return []
    return ['<a href="'+esc(x.url)+'">'+esc(name)+(club?' 구단 정보':' 기록·일정')+' →</a>']
  }).slice(0,6).join('')
  const html=`<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1, viewport-fit=cover">
<link rel="preload" as="image" fetchpriority="high" href="${image}">
<title>${esc(d.title)} | 축구창고</title>
<meta name="description" content="${esc(d.summary)}"><link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(d.title)}"><meta property="og:description" content="${esc(d.summary)}">
<meta property="og:url" content="${url}"><meta property="og:type" content="article"><meta property="og:image" content="${site+image}"><meta property="og:image:alt" content="${esc(alt)}">
<meta property="og:locale" content="ko_KR"><meta property="article:section" content="${esc(d.category)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${site+image}"><meta name="twitter:title" content="${esc(d.title)}">
<script type="application/ld+json">${JSON.stringify(crumbs).replace(/</g,'\\u003c')}</script>
<link rel="alternate" type="application/rss+xml" title="축구창고 경기 해설" href="/news/feed.xml">
<link rel="stylesheet" href="/news/brief.css?v=1">
<link rel="stylesheet" href="/player-photos/desk.css?v=25">
<script defer src="/player-photos/desk.js?v=30"></script>
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-TKC505GRGB"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-TKC505GRGB')</script>
<link rel="icon" type="image/png" sizes="128x128" href="/favicon.png?v=23">
<link rel="apple-touch-icon" sizes="192x192" href="/icon-192.png?v=23">
<meta name="theme-color" content="#0b1918">
<link rel="stylesheet" href="/site-frame.css?v=${frame}">
<link rel="stylesheet" href="/detail-frame.css?v=${frame}">
<link rel="preload" href="/site-frame.js?v=${frame}" as="script">
<script defer src="/front-stories.js?v=${frame}"></script>
<link rel="stylesheet" href="/club-mark.css?v=32"><link rel="stylesheet" href="/news/match28.css?v=43">
<script defer src="/club-mark.js?v=32"></script><script defer src="/news/match28.js?v=43"></script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2139001800218485" crossorigin="anonymous"></script>
<script defer src="/recent.js?v=57"></script>
</head><body class="cc-site cc-sub cc-detail cc-reader story28">
<nav id="cc-fallback" aria-label="바로가기" data-section="news"><a href="/">축구창고 홈</a> <a href="/news/">분석·칼럼</a></nav>
<script src="/site-frame.js?v=${frame}"></script>
<main>
<article><header><small>${esc(d.category)}　·　축구창고 경기 해설　·　<time datetime="${date}">${date.replaceAll('-','.')}</time></small>
<h1>${esc(d.title)}</h1>
<figure class="match24-art" data-art="daily"><img src="${image}" width="1440" height="686" fetchpriority="high" alt="${esc(alt)}"><figcaption>AI 생성 이미지</figcaption></figure>
<p>${esc(d.intro)}</p></header>
<section aria-label="경기 결과"><small>${esc(d.match)}</small>
<div class="final"><b>${esc(d.home)}</b><strong>${item.score}</strong><b>${esc(d.away)}</b></div>
${d.goals.map(([m,n,x,y])=>`<div class="goal"><span>${esc(m)}</span><span>${esc(n)}</span><b>${x} – ${y}</b></div>`).join('\n')}
</section>
${d.sections.map(([title,...body])=>`<h2>${esc(title)}</h2>`+body.map(p=>`<p>${esc(p)}</p>`).join('')).join('\n')}
<div class="match-links" role="group" aria-label="관련 기록과 기사">${links}</div>
<aside>자료 출처　${d.sources.map(([n,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(n)} ↗</a>`).join('　')}</aside>
<button hidden id="copy">이 해설 링크 복사</button><span id="status" role="status"></span>
</article>
<h2>이어서 보기</h2>
${d.related.map(([n,u])=>`<a class="next" href="${u}">${esc(n)} →</a>`).join('\n')}
<a class="next" href="/news/">다른 경기 해설과 최근 소식 →</a>
<footer><a href="/about.html#editing">편집 기준</a> <a href="/contact.html">문의·정정 요청</a><a href="/privacy.html">개인정보처리방침</a></footer>
</main><script>
const copy=document.getElementById('copy'),link=document.querySelector('link[rel=canonical]').href;
copy.hidden=false;
copy.onclick=async()=>{const note=document.getElementById('status');try{await navigator.clipboard.writeText(link);note.textContent='링크를 복사했어요.';gtag('event','share',{method:'clipboard',content_type:'brief'})}catch{note.textContent=link}};
document.querySelectorAll('.next').forEach(a=>a.addEventListener('click',()=>gtag('event','brief_next',{link_url:a.pathname})));
</script></body></html>\n`;
  for(const required of ['viewport-fit=cover','id="cc-fallback"','/site-frame.css?v='+frame,'/site-frame.js?v='+frame,
      '/front-stories.js?v='+frame,'/detail-frame.css?v='+frame,'BreadcrumbList','NewsArticle','adsbygoogle.js?client=ca-pub-2139001800218485','/contact.html','/privacy.html']){
    check(html.includes(required),'missing article field: '+required)
  }
  const feed=`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>축구창고 경기 해설</title><link>${site}/news/</link><language>ko</language><description>스코어와 기록으로 다시 보는 축구 경기</description><atom:link href="${site}/news/feed.xml" rel="self" type="application/rss+xml"/>
${recent.map(i=>`<item><title>${esc(i.title)}</title><category>${esc(i.category)}</category><description>${esc(i.desc)}</description><link>${site+i.url}</link><guid>${site+i.url}</guid></item>`).join('\n')}
</channel></rss>\n`;
  const mark='<!-- brief-list -->';
  const list=one(files['news/index.html'],mark,mark+`\n<li><a href="${path}"><time>${date}</time> ${esc(d.title)}</a></li>`);
  const sitemap=one(map,'</urlset>',`<url><loc>${url}</loc><lastmod>${date}</lastmod></url>\n</urlset>`).replace(/(<loc>https:\/\/chukguchanggo\.com\/news\/<\/loc><lastmod>)[^<]+/,(_,p)=>p+date);
  return {[path.slice(1)+'index.html']:html,'news/index.html':list,'news/feed.xml':feed,'discovery-index.json':JSON.stringify([...briefs,...search.filter(x=>x.kind!=='brief')]),'sitemap.xml':sitemap};
}
