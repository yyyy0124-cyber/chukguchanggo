// Only reviewed local assets are eligible. News refreshes cannot introduce remote image URLs.
(() => {
  'use strict'
  const base = '/player-photos/'
  const el = (tag, cls, value) => {
    const node = document.createElement(tag)
    node.className = cls
    if (value) node.textContent = value
    return node
  }
  const creditLink = (id='') => {
    const a = el('a','pd-source','사진 출처')
    a.href = base + (id ? '#'+id : '')
    return a
  }
  const matchArt=new Map([
    ['/news/2026-12-15/','oh'],
    ['/news/2026-12-14/','lee'],
    ['/mag/palace-united-2026/','palace'],
    ['/mag/gwangju-seoul-e-2026/','gwangju']
  ])
  function illustrate(a, tile=false) {
    if(!a)return false
    const local=a.origin===location.origin || a.origin==='https://chukguchanggo.com'
    const path=local ? a.pathname : ''
    // Daily covers are siblings of the article, with no URL supplied by news feeds.
    const key=matchArt.get(path) || (/^\/news\/\d{4}-\d{2}-\d{2}(?:-(?:weekly|(?:preview|review|tactics|player|overseas)-[1-9]\d{1,11}))?\/$/.test(path) ? 'daily' : null)
    const src=key==='daily' ? path+'cover.webp' : key?'/assets/match24/'+key+'.webp':''
    const prior=a?.querySelector(':scope > .match24-art')
    if(prior && prior.dataset.src!==src)prior.remove()
    if(!key)return false
    if(prior?.dataset.src===src)return true
    a.querySelector(':scope > .pd-image')?.remove()
    const frame=el('span','match24-art'+(tile?' pd-tile':''))
    frame.dataset.art=key
    frame.dataset.src=src
    const img=new Image()
    img.alt=''
    img.decoding='async'
    if(tile || a.closest('#intl25') || !a.classList.contains('feature')){img.loading='lazy';img.fetchPriority='low'}
    else if(a.classList.contains('feature'))img.fetchPriority='high'
    if(a.closest('.press-list'))img.loading='lazy'
    const badge=el('span','art-label',tile?'AI':'AI 생성 이미지')
    img.onload=()=>{frame.hidden=false;frame.append(badge)}
    img.onerror=()=>{
      if(img.getAttribute('src')!==src){img.src=src;return}
      badge.remove()
      frame.dataset.failed='true'
      img.style.visibility='hidden'
      if(!a.closest('.press'))frame.hidden=true
    }
    frame.append(img)
    const hero=()=>a.closest('#sg-home')&&window.ccPreview101?window.ccPreview101(src,'hero'):src
    if(a.closest('.press-list')&&a.getAttribute('aria-hidden')==='true'){
      const viewer=new MutationObserver(()=>{
        if(a.getAttribute('aria-hidden')==='true')return
        viewer.disconnect()
        img.src=hero()
      })
      viewer.observe(a,{attributes:true,attributeFilter:['aria-hidden']})
    }else if(tile&&window.ccNear59)window.ccNear59(img,src)
    else img.src=hero()
    a.prepend(frame)
    return true
  }
  window.addEventListener('online',()=>{
    for(const frame of document.querySelectorAll('.match24-art[data-failed]')){
      const img=frame.querySelector('img')
      delete frame.dataset.failed
      frame.hidden=false
      img.style.visibility=''
      img.src=frame.dataset.src
    }
  })
  // Discover the current article while parsing. Use the same mapping after daily updates.
  const early=document.currentScript?.hasAttribute('data-home59')
  if(early){
    document.addEventListener('cc-home-briefs',()=>{
      for(const a of document.querySelectorAll('#lead42 .feature,#lead42 .press-list a[id]'))illustrate(a)
    })
    function discover(){
      const a=document.querySelector('#sg-home .press a.feature')
      if(!a)return false
      illustrate(a)
      return true
    }
    if(!discover()&&document.readyState==='loading'){
      const parser=new MutationObserver(()=>{if(discover())parser.disconnect()})
      parser.observe(document.documentElement,{childList:true,subtree:true})
      document.addEventListener('DOMContentLoaded',()=>parser.disconnect(),{once:true})
    }
  }
  function start(){
  // Start the main stories independently of the portrait catalogue.
  for(const a of document.querySelectorAll('.press a.feature,.press-list a[id]'))illustrate(a)
  function init(catalog) {
    const players = Object.entries(catalog).filter(([id,p])=>/^[a-z0-9-]+$/.test(id) &&
      p.name && p.photo && [p.photo.file,p.photo.small].every(f=>/^[a-z0-9-]+\.(?:webp|jpg)$/.test(f)) &&
      p.photo.credit && ['CC0','CC BY 3.0','CC BY 4.0','CC BY-SA 4.0'].includes(p.photo.license) &&
      p.photo.terms?.startsWith('https://creativecommons.org/') && p.photo.source?.startsWith('https://commons.wikimedia.org/wiki/File:'))
      .map(([id,p])=>({id,name:p.name,...p.photo}))
    const byId = new Map(players.map(p=>[p.id,p]))
    const byLink = a => a && byId.get(a.pathname.split('/').filter(Boolean).at(-1))
    const byTitle = title => {
      const found = Object.keys(catalog).filter(id=>title.includes(catalog[id].name))
      // Avoid assigning a single portrait to a comparison or a namesake in another sport.
      if (found.length!==1 || /야구|농구|배구|배드민턴|동명이인|배우|가수/.test(title)) return
      return byId.get(found[0])
    }
    function visual(p,type,large=false) {
      const box=el('span','pd-image '+type)
      const img=new Image()
      img.alt=''
      if(type==='pd-cover' && (p.focus[2]<22 || ['oh-hyeon-gyu','lee-jae-sung','kim-min-su','lee-young-jun','seol-young-woo'].includes(p.id)))box.classList.add('pd-portrait')
      img.decoding='async'
      if(large)img.fetchPriority=type==='pd-face'?'high':'auto'
      else img.loading='lazy'
      box.dataset.player=p.id
      const framed=box.classList.contains('pd-portrait')
      const zoom=framed || (type!=='pd-face' && p.focus[2]<22) || (p.id==='1109166' && type==='pd-tile') || (type==='pd-tile' && p.id==='seol-young-woo')
      const frame=zoom?el('span','pd-frame'):box
      if(type==='pd-face' || zoom) {
        const [x,y,side]=p.focus
        img.style.height=10100/side+'%'
        // Static crop offsets must survive reduced-motion styles that remove transforms.
        img.style.setProperty('transform','translate(-'+x+'%, -'+y+'%)','important')
      }
      if(type!=='pd-face') {
        img.style.objectPosition=p.focus[0]+'% '+Math.max(0,p.focus[1]-15)+'%'
      }
      img.onerror=()=>{box.hidden=true}
      if(large&&type==='pd-face'&&p.file!==p.small){
        img.srcset=base+p.small+' 1x, '+base+p.file+' 2x'
      }
      const path=base+(large||p.id==='seol-young-woo'?p.file:p.small)
      if(!large&&window.ccNear59)window.ccNear59(img,path)
      else img.src=path
      frame.prepend(img)
      if(zoom)box.prepend(frame)
      return box
    }
    function decorate(node,p,type,large=false) {
      if(!node)return
      const old=node.querySelector(':scope > .pd-image')
      if(old && old.dataset.player===p?.id)return
      old?.remove()
      if (!p) return
      const photo=visual(p,type,large)
      node.prepend(photo)
    }
    function credits(host) {
      if(!host||host.querySelector('.pd-source'))return
      host.append(creditLink())
    }
    function press() {
      const lead=document.querySelector('.press .feature')
      if(!lead)return
      if(!illustrate(lead))decorate(lead,byTitle(lead.querySelector('strong')?.textContent||''),'pd-cover',true)
      for(const a of document.querySelectorAll('.press-list a[id]'))
        if(!illustrate(a))decorate(a,byTitle(a.querySelector('b')?.textContent||''),'pd-tile')
    }
    function news() {
      for(const a of document.querySelectorAll('#intl25 a'))illustrate(a)
      for(const a of document.querySelectorAll('#hr-news-list a.hr-news, #briefs li a, #recent-items li a.nr-story')) {
        if(illustrate(a,true))continue
        const title=(a.querySelector('h3')||a).textContent
        decorate(a,byTitle(title),'pd-tile')
      }
    }
    function homeStats() {
      const poster=document.querySelector('#fx-home .cc-poster')
      const names=poster?.querySelectorAll('.cc-name a')
      if(poster)decorate(poster,names.length===1?byLink(names[0]):null,'pd-cover',false)
      for(const a of document.querySelectorAll('#fx-home .cc-row'))
        decorate(a.querySelector('strong'),byLink(a),'pd-face')
    }
    const results=document.getElementById('results')
    function roster() {
      if(!results)return
      for(const a of results.querySelectorAll('a.rank-row'))
        decorate(a.querySelector('.identity'),byLink(a),'pd-face')
      const p=byId.get(results.dataset.id)
      const hero=results.querySelector('.hero')
      const info=hero?.querySelector('.pf-info p')
      const profile=catalog[results.dataset.id]?.profile
      if(!p && info && !info.querySelector('.pd-profile') &&
         /^https:\/\/www\.(?:bundesliga\.com|crvenazvezdafk\.com)\//.test(profile)){
        const a=el('a','pd-profile','공식 프로필 ↗')
        a.href=profile;a.target='_blank';a.rel='noopener'
        a.style.cssText='display:inline-block;color:inherit;margin-inline-start:10px;text-decoration:underline;text-underline-offset:3px'
        info.append(a)
      }
      if(p && hero){
        decorate(hero,p,'pd-face',true)
      }
    }
    const footer=document.querySelector('footer .links')||document.querySelector('footer')
    if(footer && !footer.querySelector('a[href="/player-photos/"]'))credits(footer)
    const photos={
      portrait(id,large=false){
        const p=byId.get(String(id).split("/").at(-1))
        return p?visual(p,large?'pd-cover':'pd-face',large):null
      }
    }
    if(early)window.ccHomePhotos59=photos
    if(document.querySelector('main[data-team]'))window.ccClubPhotos=photos
    document.dispatchEvent(new CustomEvent('cc-home-photos',{detail:photos}))
    // Observe only named feed containers. Disconnect while decorating so inserting images never loops.
    function watch(selector,paint) {
      const nodes=document.querySelectorAll(selector)
      if(!nodes.length)return
      const observer=new MutationObserver(update)
      function update(){
        observer.disconnect()
        paint()
        for(const n of nodes)observer.observe(n,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['href']})
      }
      update()
    }
    watch('.press',press)
    watch('#intl25,#hr-news-list,#briefs,#recent-items',news)
    watch('#fx-home',homeStats)
    watch('#results',roster)
  }
  window.ccPhotoCatalog??=fetch(base+'catalog.json',{cache:'no-cache'}).then(r=>{
    if(!r.ok)throw Error('photo catalog')
    return r.json()
  }).catch(()=>({}))
  window.ccPhotoCatalog.then(init) // Existing text, links and stats remain usable if the catalog is offline.
  }
  if(early&&document.readyState!=='complete'&&!performance.getEntriesByType('navigation')[0]?.domContentLoadedEventStart)
    document.addEventListener('DOMContentLoaded',start,{once:true})
  else start()
})()
