(()=>{
 const article=document.querySelector('article')
 if(!article)return
 const byline=article.querySelector('header > small:first-child')
 const date=byline?.querySelector('time')
 if(date){
  const [kind,author]=byline.textContent.split('·').map(s=>s.trim())
  const role=author?.replace(/^축구창고\s*/,'')
  if(role&&kind.endsWith(role)){
   const desk=document.createElement('strong')
   desk.textContent=kind
   byline.replaceChildren(desk,'축구창고',date)
  }
 }
 const score=article.querySelector('.final')
 const teams=[...article.querySelectorAll('.final>b,.score>div>span')].map(n=>n.textContent.trim())
 for(const club of article.querySelectorAll('.final>b,.score>div>span')){
  if(window.ccMark)club.insertAdjacentHTML('afterbegin',(ccMark.match||ccMark)(club.textContent.trim()))
 }
 if(score){
  const panel=score.parentElement
  let prev=0
  for(const goal of panel.querySelectorAll('.goal')){
   const home=Number.parseInt(goal.querySelector('b').textContent,10)
   goal.classList.add(home>prev?'left28':'right28')
   prev=home
  }
  article.querySelector('header figure')?.after(panel)
 }
 const heading=article.querySelector('h1').textContent
 const nav=article.querySelector('.match-links')
 if(!nav)return
 // Keep the source list and share links in view, even with a long player list.
 if(nav.childElementCount>4){
  const details=document.createElement('details'),summary=document.createElement('summary')
  details.className='links111'
  summary.textContent=nav.getAttribute('aria-label')||'관련 기록과 기사'
  nav.before(details)
  details.append(summary,nav)
 }
 const edition=import('/insights/edition98.js?v=126').then(()=>window.ccEdition98).catch(()=>null)
 const show=(path,label)=>{
   if([...document.querySelectorAll('main a')].some(a=>a.getAttribute('href')===path))return
   const a=document.createElement('a')
   a.href=path;a.textContent=label+' →';nav.append(a)
 }
 const load=url=>fetch(url,{signal:AbortSignal.timeout(7000)}).then(r=>r.ok?r.json():null)
 const result=(article.querySelector('.final>strong,.score>div>b')?.textContent||'').match(/\d+/g)?.join('-')
 const norm=t=>String(t).normalize('NFKC').replace(/\s/g,'').toLowerCase()
 const aliases=new Map([['아틀레티코','atletico'],['아틀레티코마드리드','atletico'],['맨유','man-utd'],['맨체스터유나이티드','man-utd'],['크리스털팰리스','crystal-palace'],['아스널','arsenal'],['토트넘','tottenham'],['토트넘홋스퍼','tottenham'],['서울이랜드','seoul-eland'],['가지안테프','gaziantepfk'],['포르투','porto']])
 const key=t=>aliases.get(norm(t))||norm(t)
 const when=article.querySelector('time')?.dateTime
 const text=[...article.querySelectorAll('h1,h2,p,.goal')].map(n=>n.textContent).join(' ')
 const names=load('/discovery-index.json').then(data=>{
  if(!Array.isArray(data))return
  const links=new Map(),players=[]
  function inline(label,url){
   if(label.length<3)return
   for(const p of article.querySelectorAll('p:not(.meta)')){
    if(p.closest('a,.match-links,figure,.sources'))continue
    for(const node of [...p.childNodes]){
     if(node.nodeType!==3)continue
     const start=node.data.indexOf(label)
     if(start<0)continue
     const target=node.splitText(start)
     target.splitText(label.length)
     const a=document.createElement('a')
     a.textContent=label;a.href=url;a.style.cssText='color:var(--cc-key);text-decoration:underline;text-underline-offset:3px;font-weight:700'
     target.replaceWith(a);return
    }
   }
  }
  for(const x of data){
   if(x.kind==='player'&&x.category==='해외파'&&/^\/players\/(?:atlas\/)?[a-z0-9-]+\/$/.test(x.url)){
    const name=x.title.split(' 경기')[0]
    if(name.length>=3&&text.includes(name)){
     show(x.url,name+' 기록·일정');inline(name,x.url);players.push([name,x.url.split('/').at(-2)])
    }
   }
   if(x.kind==='club'&&/^\/teams\/[a-z0-9-]+\/$/.test(x.url)){
    const id=x.url.split('/')[2],name=x.title.split(/ 경기 | 순위| 일정/)[0]
    if(id)links.set(id,{name,url:x.url})
    if(teams.some(t=>key(t)===id||key(t)===key(name))){show(x.url,name+' 구단 정보');inline(name,x.url)}
   }
  }
  if(players.length){
   const [[a,id],other]=players
   show('/players/compare/?left='+id+(other?'&right='+other[1]:'')+'&mode=90',other?a+' · '+other[0]+' 비교':a+' 90분당 기록 비교')
  }
  const stories=data.filter(x=>x.kind==='brief'&&/^\/news\/\d{4}-\d\d-\d\d(?:-(?:weekly|(?:preview|review|tactics|player|overseas)-[1-9]\d{1,11}))?\/$/.test(x.url)&&x.url!==location.pathname.replace(/index\.html$/,''))
  const current=data.find(x=>x.kind==='brief'&&x.url===location.pathname.replace(/index\.html$/,''))
  const terms=[...teams,...players.map(p=>p[0]),current?.home,current?.away].filter(Boolean)
  for(const id of current?.teamIds||[]){
   const club=links.get(id)
   if(club){
    terms.push(club.name)
    show(club.url,club.name+' 구단 정보')
   }
  }
  if(current?.matchId&&/^\d+$/.test(current.matchId)&&current.kickoff&&!article.querySelector('a[href^="/match/"]')){
   load('/pulse/lineups.json').then(feed=>{
    const r=feed?.[current.matchId]
    if(!r||r.t!==current.kickoff||current.teamIds?.length!==2||
       !current.teamIds.every((k,i)=>String(k)===String(i?r.b:r.a)))return
    const id=current.matchId
    if(!article.querySelector('a[href^="/match/"]'))show('/match/?'+(String(r.c).startsWith('x')?'day='+id:'game='+id+(/^\d+$/.test(r.c)?'&cup='+r.c:'')),'경기 상세 기록')
    for(const [,pid,name,,slug] of r.kr||[]){
     if(!/^(atlas\/\d+|[a-z-]+)$/.test(slug))continue
     if(current.playerIds?.includes(String(pid))||text.includes(name))show('/players/'+slug+'/',name+' 기록·일정')
    }
   }).catch(()=>{})
  }
  edition.then(async api=>{
   if(!api||!terms.length)return
   for(const item of await api.related(terms)){
    if([...article.querySelectorAll('a')].some(a=>a.href===item.url))continue
    const a=document.createElement('a')
    a.textContent=item.kind+' · '+item.title+' ↗'
    a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.className='related98'
    nav.append(a)
   }
  }).catch(()=>{})
  const related=stories.find(x=>x.matchId&&x.matchId===current?.matchId&&x.kickoff===current.kickoff)||
    stories.find(x=>x.playerIds?.some(id=>current?.playerIds?.includes(id)))||
    stories.find(x=>[x.home,x.away].some(n=>n&&teams.some(t=>key(t)===key(n))))
  if(related)show(related.url,related.short||related.title)
  return links
 }).catch(()=>null)
 if(teams.length===2&&result&&when&&!nav.querySelector('a[href^="/match/"]')){
  Promise.all([names,load('/pulse/lineups.json')]).then(([links,feed])=>{
   if(!feed||!links)return
   const matches=Object.entries(feed).filter(([k,r])=>{
    if(!/^\d+$/.test(k)||r.state!=='post'||r.score.join('-')!==result||!r.u?.endsWith('#'+k))return false
    const diff=Date.parse(when)-Date.parse(r.t.slice(0,10))
    return diff>=0&&diff<=6*86400000&&teams.every((t,i)=>{
     const id=i?r.b:r.a
     return key(t)===key(r.names[i])||key(t)===id||key(t)===key(links.get(id)?.name)
    })
   })
   if(matches.length!==1)return
   const [id,r]=matches[0]
   show('/match/?'+(r.c.startsWith('x')?'day='+id:'game='+id+(/^\d+$/.test(r.c)?'&cup='+r.c:'')),'경기 상세 기록')
   for(const k of [r.a,r.b])if(links.has(k))show(links.get(k).url,links.get(k).name+' 구단 정보')
  }).catch(()=>{})
 }
})()

// Set this only after a responsive display unit is provisioned for articles.
;(()=>{
 // The dashboard evaluates this same rule on inert copies of the latest articles.
 function placement(doc){
  const article=doc.querySelector('main>article')
  if(!doc.body.classList.contains('story28')||!article||article.querySelector('ins.adsbygoogle,.articleAd43'))return null
  const gaps=[]
  let length=0
  for(const el of article.children){
   if(el.tagName==='P'&&!el.hidden)length+=el.textContent.replace(/\s/g,'').length
   if(el.tagName==='H2'&&el.previousElementSibling?.tagName==='P'&&el.nextElementSibling?.tagName==='P'){
    gaps.push({heading:el,before:length})
   }
  }
  // Keep short phone articles uninterrupted and allow room on both sides.
  const narrow=doc.defaultView?.matchMedia?.('(max-width: 600px)').matches
  if(length<(narrow?650:350))return null
  const center=length/2
  return gaps.filter(g=>Math.min(g.before,length-g.before)>=Math.max(narrow?260:150,length*.3))
   .filter(g=>![g.heading.previousElementSibling,g.heading.nextElementSibling].some(p=>p.querySelector('a,button,iframe,video,input')))
   .sort((a,b)=>Math.abs(a.before-center)-Math.abs(b.before-center))[0]?.heading||null
 }
 if(document.documentElement.hasAttribute('data-local-console')){window.ccPlacement95=placement;return}
 const slot=''
 if(!/^\d{10}$/.test(slot)||!document.body.classList.contains('story28'))return
 const script=document.querySelector('script[src^="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="]')
 const client=script&&new URL(script.src).searchParams.get('client')
 if(client!=='ca-pub-2139001800218485')return
 const pivot=placement(document)
 if(!pivot)return
 const room=()=>innerWidth>600||(innerHeight>=550&&pivot.parentElement.clientWidth>=280)
 if(!room())return
 const wrapper=document.createElement('div'),label=document.createElement('small'),unit=document.createElement('ins')
 wrapper.className='articleAd43';label.textContent='광고'
 unit.className='adsbygoogle';unit.style.display='block'
 Object.assign(unit.dataset,{adClient:client,adSlot:slot,adFormat:innerWidth<=600?'horizontal':'auto',fullWidthResponsive:'false'})
 wrapper.append(label,unit);pivot.before(wrapper)
 function request(){
  if(!wrapper.isConnected)return
  if(!room())return wrapper.remove()
  try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}catch{wrapper.remove()}
 }
 if(!window.IntersectionObserver)return request()
 const observer=new IntersectionObserver(entries=>{
  if(!entries.some(e=>e.isIntersecting))return
  observer.disconnect()
  request()
 },{rootMargin:'480px 0px'})
 observer.observe(wrapper)
})()
