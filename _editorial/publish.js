// Only JSON obtained from the publication's base commit is accepted here.
const sections77={preview:'경기 프리뷰',review:'경기 리뷰',tactics:'전술 분석',player:'선수 집중 분석',overseas:'해외파 리포트',weekly:'주간 결산'}
const day77=ms=>new Date(ms+32400000).toISOString().slice(0,10)
const key77=v=>String(v).normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'')
const teams77=v=>key77(v).replace(/^아틀레티코마드리드$/,'아틀레티코').replace(/^(arosa|아로사)(sc)?$/,'아로사')
const isGoal77=e=>['득점','자책골','PK 득점'].includes(e[3])
function candidates(files,now){
  const ms=Date.parse(now),date=day77(ms),hr=3600000
  const start=Date.parse(date+'T00:00:00+09:00')
  const index=JSON.parse(files['discovery-index.json']).filter(b=>b.kind==='brief')
  const today=index.filter(b=>b.date===date),slots=Math.max(0,6-today.length)
  const games=[],week=[]
  const book=JSON.parse(files['teams/data41/domestic.json']||'{}')
  for(const [id,r] of Object.entries(JSON.parse(files['pulse/lineups.json']))){
    if(!/^[1-9]\d{1,11}$/.test(id)||r?.source!=='FotMob'||!r.u?.endsWith('#'+id)||!r.u.startsWith('/matches/')||
        r.names?.length!==2||!r.names.every(Boolean)||!r.a||!r.b||r.a===r.b||!Array.isArray(r.events)||
        !Array.isArray(r.stats)||!Array.isArray(r.kr)||!Array.isArray(r.score))continue
    const kick=Date.parse(r.t+':00+09:00'),checked=Date.parse(r.checked)
    if(!Number.isFinite(kick)||!Number.isFinite(checked)||checked>ms+60000)continue
    const cup=book[String(r.c).replace(/^x/,'')]
    const fixture=cup?.games?.find(g=>String(g[4])===id)
    if(fixture&&(fixture[0]!==r.t||fixture[1]!==r.a||fixture[2]!==r.b||fixture[3]&&fixture[3]!==r.score.join('-')))continue
    const decision=cup?.decisions?.[id]||r.decision
    if(decision?.shootout||decision?.pens)continue
    const types=[],preview=r.state==='pre'
    const players=r.stats.filter(p=>/^[1-9]\d+$/.test(p[1])&&p[4]>0)
    if(preview){
      if(r.score.length||r.events.length||kick-ms<30*60000||kick-ms>30*hr||ms-checked>24*hr)continue
      if(r.form?.length===2&&r.form.every(v=>/^[WDL]{3,5}$/.test(v))||r.h2h?.length>=2||r.l?.length===2)types.push('preview')
    }else{
      if(r.state!=='post'||!r.complete||r.fastSource||r.score.length!==2||checked<kick||kick>ms)continue
      const count=[0,0],goals=r.events.filter(isGoal77)
      if(goals.some(e=>![0,1].includes(e[2])||!Number.isInteger(e[0])||!e[4]))continue
      for(const e of goals)count[e[2]]++
      if(!r.score.every((n,i)=>n===count[i]))continue
      if(kick>=start-7*24*hr&&kick<start)week.push({id,r})
      const end=r.finishedAt?Date.parse(r.finishedAt):kick
      if(!Number.isFinite(end)||end<kick||end>ms||ms-end>36*hr)continue
      if(goals.length||players.length>=11||r.shots?.length>=5)types.push('review')
      if(r.l?.length===2&&r.l.every(x=>x?.[1]?.length===11)&&r.shots?.length>=5&&r.events.some(e=>e[3]==='교체'))types.push('tactics')
      if(players.length)types.push('player')
      if(players.some(p=>r.kr.some(k=>k[1]===p[1]&&k[0]===p[0])))types.push('overseas')
    }
    const used=index.some(b=>{
      if(b.type==='weekly'||(b.type==='preview')!==preview)return false
      if(b.matchId)return b.matchId===id
      if(b.url==='/news/2026-12-17/'&&id==='1000025096')return true
      const age=Date.parse(b.date)-Date.parse(r.t.slice(0,10))
      return age>=0&&age<=3*24*hr&&teams77(b.home)===teams77(r.names[0])&&teams77(b.away)===teams77(r.names[1])
    })
    if(!used&&types.length){
      const reasons=[]
      let priority=0
      const add=(points,label)=>{priority+=points;reasons.push(label)}
      if(r.kr.length)add(10,'한국 선수 소속팀')
      if(!preview){
        if(index.some(b=>b.type==='preview'&&b.matchId===id))add(5,'프리뷰 후속')
        if(types.includes('overseas'))add(5,'한국 선수 출전')
        const contributions=players.filter(p=>r.kr.some(k=>k[1]===p[1]&&k[0]===p[0])&&(p[8]>0||p[9]>0))
        if(contributions.length)add(8,'한국 선수 공격포인트')
        if(types.includes('tactics'))add(2,'교체와 슈팅 기록')
        if(r.score[0]+r.score[1]>=4)add(2,'4골 이상')
        if(r.events.some(e=>isGoal77(e)&&e[0]>=85))add(3,'85분 이후 득점')
      }
      games.push({id,r,types,priority,reasons})
    }
  }
  games.sort((a,b)=>b.priority-a.priority||Math.abs(Date.parse(a.r.t+':00+09:00')-ms)-Math.abs(Date.parse(b.r.t+':00+09:00')-ms))
  const monday=new Date(date+'T00:00Z').getUTCDay()===1
  return {date,slots,games:slots?games:[],week:slots&&monday&&week.length>=3&&!today.some(b=>b.type==='weekly')?week:[]}
}
function verify77(d,files,search,check){
  check(Object.hasOwn(sections77,d.type)&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?\+09:00$/.test(d.checkedAt),'type or KST')
  check(files['teams/data41/domestic.json'],'cup decisions')
  const plan=candidates(files,d.checkedAt)
  check(plan.date===d.date&&plan.slots>0,'date or daily cap')
  const latest=search.filter(b=>b.kind==='brief').slice(0,30)
  const old=latest.filter(b=>b.date===d.date)
  check(old.filter(b=>(b.type||'review')===d.type).length<(['preview','review'].includes(d.type)?2:1),'type cap')
  const fingerprint=s=>key77(s).replace(/\d+/g,'#')
  check(!latest.some(b=>fingerprint(b.title)===fingerprint(d.title)||key77(b.desc)===key77(d.summary)||key77(b.short)===key77(d.short)),'repeated headline or summary')
  const lines=d.sections.flat().map(key77)
  check(new Set(lines).size===lines.length&&!latest.some(b=>b.opening&&b.opening===lines[0]),'repeated copy')
  const weekly=d.type==='weekly',preview=d.type==='preview'
  if(weekly){
    check(!d.goals.length&&Array.isArray(d.matchIds)&&d.matchIds.length>=3&&d.matchIds.length<=7&&new Set(d.matchIds).size===d.matchIds.length,'weekly sample')
    const rows=d.matchIds.map(id=>plan.week.find(g=>g.id===id)?.r)
    check(rows.every(Boolean),'weekly fixtures')
    return {type:d.type,matchIds:d.matchIds,rows,slug:d.date+'-weekly',opening:lines[0]}
  }
  const game=plan.games.find(g=>g.id===d.matchId)
  check(game?.types.includes(d.type),'unavailable, incomplete or duplicate fixture')
  const r=game.r
  check(d.kickoff===r.t&&d.teamIds?.[0]===r.a&&d.teamIds[1]===r.b&&[d.home,d.away].every((v,i)=>teams77(v)===teams77(r.names[i])||(!/[가-힣]/.test(r.names[i])&&/[가-힣]/.test(v)&&d.sourceNames?.[i]===r.names[i])),'fixture identity')
  check(!latest.some(b=>b.type!=='weekly'&&(b.type==='preview')===preview&&teams77(b.home)===teams77(d.home)&&teams77(b.away)===teams77(d.away)&&Math.abs(Date.parse(b.date)-Date.parse(r.t.slice(0,10)))<=259200000),'duplicate teams')
  const goals=r.events.filter(isGoal77)
  check(d.goals.length===goals.length&&d.goals.every(([m,n,h,a],i)=>{
    const e=goals[i]
    const before=i?d.goals[i-1].slice(2):[0,0]
    return m===e[0]+(e[1]?'+'+e[1]:'')+'′'&&[h,a][e[2]]===before[e[2]]+1&&
      d.scorers?.[i]===e[4]&&n.includes('자책골')===(e[3]==='자책골')
  }),'score timeline or scorer')
  const playerIds=d.playerIds||[]
  check(Array.isArray(playerIds)&&playerIds.length<=6&&new Set(playerIds).size===playerIds.length&&playerIds.every(id=>
    /^[1-9]\d+$/.test(id)&&typeof id==='string'&&(preview?r.kr.some(k=>k[1]===id):r.stats.some(p=>p[1]===id&&p[4]>0))),'player identity')
  if(['player','overseas'].includes(d.type))check(playerIds.length&&
    (d.type!=='overseas'||r.kr.some(k=>k[1]===playerIds[0])),'featured player')
  return {type:d.type,matchId:d.matchId,teamIds:[r.a,r.b],kickoff:r.t,playerIds,rows:[r],slug:d.date+'-'+d.type+'-'+d.matchId,opening:lines[0]}
}

function newsCollection95(html,briefs){
  const base='https://chukguchanggo.com/news/'
  return html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g,(original,start,body,end)=>{
    const data=JSON.parse(body)
    const page=[data].flat().find(x=>x['@type']==='CollectionPage'&&x.url===base)
    if(!page)return original
    const items=briefs.filter(b=>b.kind==='brief'&&html.includes('href="'+b.url+'"')).slice(0,10)
    page.mainEntity={'@type':'ItemList',name:'축구창고 최신 경기 해설',itemListElement:items.map((b,i)=>({
      '@type':'ListItem',position:i+1,name:b.title,url:'https://chukguchanggo.com'+b.url
    }))}
    return start+JSON.stringify(data).replace(/</g,'\\u003c')+end
  })
}
function publish(d,files){
  'use strict';
  const site='https://chukguchanggo.com',date=d.date,weekly=d.type==='weekly',preview=d.type==='preview';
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
  check(valid(d.imageAlt,70)&&!d.imageAlt.includes('AI 생성'),'imageAlt')
  const alt=d.imageAlt+' · AI 생성 이미지'
  const search=JSON.parse(files['discovery-index.json']),map=files['sitemap.xml'];
  const {rows=[],slug=date,...meta}=d.type?verify77(d,files,search,check):{}
  const path='/news/'+slug+'/',url=site+path
  const image=path+'cover.webp',label=sections77[d.type]||'경기 해설'
  check(!files[image.slice(1)]&&!files[path.slice(1)+'index.html']&&!map.includes(url)&&!search.some(x=>x.url===path||x.title===d.title||!d.type&&x.kind==='brief'&&x.match===d.match&&x.home===d.home&&x.away===d.away||x.kind==='brief'&&(x.date>date||!d.type&&x.date===date)),'duplicate or out of order');
  for(const [key,n] of Object.entries({title:70,short:38,deck:60,category:20,match:52,...(weekly?{}:{home:36,away:36}),summary:145,intro:450}))check(valid(d[key],n),key);
  check(d.goals.length<=30&&(weekly||d.home!==d.away),'match');
  check(d.sections.length>=2&&d.sections.every(a=>a.length>=2&&a.every(v=>valid(v,600)))&&d.sections.flat().join('').length>=350,'analysis');
  let h=0,a=0;
  for(const [minute,player,x,y] of d.goals){
    check(valid(minute,16)&&valid(player,45)&&Number.isInteger(x)&&Number.isInteger(y)&&x>=h&&y>=a&&x+y===h+a+1,'score');
    h=x;a=y;
  }
  const domains=new Set();
  for(const [name,link] of d.sources){
    check(valid(name)&&valid(link,800)&&/^https:\/\/[a-z0-9.-]+\//i.test(link),'source');
    domains.add(link.split('/')[2].toLowerCase().replace(/^www\./,''));
  }
  check(domains.size>=2,'sources');
  check(d.related.length>=2&&d.related.every(([n,u])=>valid(n)&&/^\/(mag|tools|news|players|teams)\/[a-z0-9-]+\/$/.test(u)&&map.includes('<loc>'+site+u+'</loc>')),'related');
  const item={...meta,id:'brief-'+slug,kind:'brief',url:path,date,category:d.category,title:d.title,desc:d.summary,short:d.short,deck:d.deck,match:d.match,home:d.home,away:d.away,score:weekly||preview?'':h+' – '+a};
  if(weekly){delete item.home;delete item.away}
  item.image=image
  if(d.type)item.section=label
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
  const gameLink=(id,r)=>'/match/?'+(r.c.startsWith('x')?'day='+id:'game='+id+(/^\d+$/.test(r.c)?'&cup='+r.c:''))
  const cards=rows.map((r,i)=>{
    const id=weekly?d.matchIds[i]:d.matchId
    const facts=[]
    if(weekly)facts.push(r.names.join(' vs ')+' · '+r.score.join(' – '))
    else if(preview){
      facts.push(r.t.replace('T',' ')+' 한국시간')
      for(const [j,form] of (r.form||[]).entries())if(/^[WDL]{3,5}$/.test(form)){
        const count=c=>form.split(c).length-1
        facts.push([d.home,d.away][j]+' 최근 '+form.length+'경기 '+count('W')+'승 '+count('D')+'무 '+count('L')+'패')
      }
    }else if(d.type==='tactics'){
      facts.push('선발 포메이션 '+r.l.map(team=>team[0]).join(' / '))
      const subs=r.events.filter(e=>e[3]==='교체')
      for(const side of [0,1]){
        const change=subs.find(e=>e[2]===side)
        if(change)facts.push([d.home,d.away][side]+' 첫 교체 '+change[0]+(change[1]?'+'+change[1]:'')+'분')
      }
    }else if(d.type==='player'||d.type==='overseas'){
      const p=r.stats.find(x=>x[1]===d.playerIds[0]),kor=r.kr.find(k=>k[1]===p[1])
      facts.push([kor?.[2]||p[2],p[4]+'분 출전',p[8]!=null?p[8]+'골':'',p[9]!=null?p[9]+'도움':'',p[3]?'평점 '+p[3].toFixed(1):''].filter(Boolean).join(' · '))
    }
    return '<div class="record77">'+facts.map(t=>'<span>'+esc(t)+'</span>').join('')+'<a href="'+esc(gameLink(id,r))+'">'+(weekly?esc(r.t.slice(5,10))+' ':'')+'경기 상세 보기 →</a></div>'
  }).join('')
  const scorePanel=weekly||preview?'':'<div class="final"><b>'+esc(d.home)+'</b><strong>'+item.score+'</strong><b>'+esc(d.away)+'</b></div>'
  const previous=meta.matchId&&!preview?briefs.find(b=>b.type==='preview'&&b.matchId===meta.matchId&&b.url==='/news/'+b.date+'-preview-'+meta.matchId+'/'):null
  const earlier=previous?'<a class="next" href="'+esc(previous.url)+'">경기 전에는 · '+esc(previous.title)+' →</a>':''
  const playerLinks=(meta.playerIds||[]).map(id=>{
    const r=rows[0],k=r.kr.find(x=>x[1]===id),p=r.stats.find(x=>x[1]===id)
    if(k&&/^(atlas\/)?[a-z0-9-]+$/.test(k[4])&&map.includes('<loc>'+site+'/players/'+k[4]+'/</loc>'))return links.includes('href="/players/'+k[4]+'/"')?'':'<a href="/players/'+k[4]+'/">'+esc(k[2])+' 기록 →</a>'
    return p&&d.profileIds?.includes(id)?'<a href="/players/atlas/?player='+id+'">'+esc(p[2])+' 기록 →</a>':''
  }).join('')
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
<script defer src="/club-mark.js?v=32"></script><script defer src="/news/match28.js?v=100"></script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2139001800218485" crossorigin="anonymous"></script>
<script defer src="/recent.js?v=57"></script>
<style>.record77{display:grid;gap:5px;padding:14px 0;border-top:1px solid var(--cc-line);font-size:14px;line-height:1.6;overflow-wrap:anywhere}.record77 a{font-weight:750;color:var(--cc-key)}</style>
</head><body class="cc-site cc-sub cc-detail cc-reader story28">
<nav id="cc-fallback" aria-label="바로가기" data-section="news"><a href="/">축구창고 홈</a> <a href="/news/">분석·칼럼</a></nav>
<script src="/site-frame.js?v=${frame}"></script>
<main>
<article><header><small>${esc(d.category)}　·　축구창고 ${label}　·　<time datetime="${date}">${date.replaceAll('-','.')}</time></small>
<h1>${esc(d.title)}</h1>
<figure class="match24-art" data-art="daily"><img src="${image}" width="1440" height="686" fetchpriority="high" alt="${esc(alt)}"><figcaption>AI 생성 이미지</figcaption></figure>
<p>${esc(d.intro)}</p></header>
<section aria-label="${preview?'경기 일정':weekly?'이번 주 경기':'경기 결과'}"><small>${esc(d.match)}</small>
${scorePanel}
${d.goals.map(([m,n,x,y])=>`<div class="goal"><span>${esc(m)}</span><span>${esc(n)}</span><b>${x} – ${y}</b></div>`).join('\n')}
${cards}
</section>
${d.sections.map(([title,...body])=>`<h2>${esc(title)}</h2>`+body.map(p=>`<p>${esc(p)}</p>`).join('')).join('\n')}
<div class="match-links" role="group" aria-label="관련 기록과 기사">${playerLinks}${links}</div>
<aside>${d.type?'경기 기록 · FotMob / '+esc(d.checkedAt.slice(0,16).replace('T',' '))+' 한국시간 기준<br>':''}자료 출처　${d.sources.map(([n,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(n)} ↗</a>`).join('　')}</aside>
<button hidden id="copy">이 해설 링크 복사</button><span id="status" role="status"></span>
</article>
<h2>이어서 보기</h2>
${earlier}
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
  const list=one(files['news/index.html'],mark,mark+`\n<li data-section="${label}"><a href="${path}"><time>${date}</time> ${esc(d.title)}</a></li>`);
  const sitemap=one(map,'</urlset>',`<url><loc>${url}</loc><lastmod>${date}</lastmod></url>\n</urlset>`).replace(/(<loc>https:\/\/chukguchanggo\.com\/news\/<\/loc><lastmod>)[^<]+/,(_,p)=>p+date);
  return {[path.slice(1)+'index.html']:html,'news/index.html':newsCollection95(list,recent),'news/feed.xml':feed,'discovery-index.json':JSON.stringify([...briefs,...search.filter(x=>x.kind!=='brief')]),'sitemap.xml':sitemap};
}

// The private desktop console uses the same eligibility rules as publication.
if(typeof module!=='undefined'&&module.exports){module.exports={candidates}}
