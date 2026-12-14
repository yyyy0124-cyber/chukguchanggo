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
  function init(catalog) {
    const players = Object.entries(catalog).filter(([id,p])=>/^[a-z-]+$/.test(id) &&
      p.name && p.photo && [p.photo.file,p.photo.small].every(f=>/^[a-z-]+\.webp$/.test(f)) &&
      p.photo.credit && p.photo.license && p.photo.terms && p.photo.source)
      .map(([id,p])=>({id,name:p.name,...p.photo}))
    const byId = new Map(players.map(p=>[p.id,p]))
    const byLink = a => a && byId.get(a.pathname.split('/')[2])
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
      if(type==='pd-cover' && ['oh-hyeon-gyu','lee-jae-sung','kim-min-su','lee-young-jun','seol-young-woo'].includes(p.id))box.classList.add('pd-portrait')
      img.decoding='async'
      if(large)img.fetchPriority='high'
      else img.loading='lazy'
      box.title=p.name+' · '+p.year+'년 자료사진 · '+p.credit+' · '+p.license
      const framed=box.classList.contains('pd-portrait')
      const zoom=framed || (type==='pd-tile' && p.id==='seol-young-woo')
      const frame=zoom?el('span','pd-frame'):box
      if(type==='pd-face' || zoom) {
        const [x,y,side]=p.focus
        img.style.height=10000/side+'%'
        img.style.transform='translate(-'+x+'%, -'+y+'%)'
      }
      if(type!=='pd-face') {
        img.style.objectPosition=p.focus[0]+'% '+Math.max(0,p.focus[1]-15)+'%'
        const mark=el('span','pd-year',p.year+' 자료사진')
        box.append(mark)
      }
      img.onerror=()=>{box.hidden=true}
      img.src=base+(large?p.file:p.small)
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
      photo.dataset.player=p.id
      node.prepend(photo)
    }
    function credits(host) {
      if(!host||host.querySelector('.pd-source'))return
      host.append(creditLink())
    }
    function press() {
      const lead=document.querySelector('.press .feature')
      if(!lead)return
      decorate(lead,byTitle(lead.querySelector('strong')?.textContent||''),'pd-cover',true)
      for(const a of document.querySelectorAll('.press-list a[id]'))
        decorate(a,byTitle(a.querySelector('b')?.textContent||''),'pd-tile')
    }
    function news() {
      for(const a of document.querySelectorAll('#hr-news-list a.hr-news, #briefs li a, #recent-items li a')) {
        const title=(a.querySelector('h3')||a).textContent
        decorate(a,byTitle(title),'pd-tile')
      }
    }
    function homeStats() {
      const poster=document.querySelector('#fx-home .cc-poster')
      const names=poster?.querySelectorAll('.cc-name a')
      if(poster)decorate(poster,names.length===1?byLink(names[0]):null,'pd-cover',true)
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
      if(p && hero){
        decorate(hero,p,'pd-face',true)
        if(!hero.querySelector('.pd-source')) {
          const caption=el('div','pd-caption',p.year+'년 자료사진 · '+p.credit+' · '+p.license+'　')
          caption.append(creditLink(p.id))
          hero.append(caption)
        }
      }
    }
    const article=document.querySelector('article header h1')
    if(article) {
      const p=byTitle(article.textContent)
      if(p) {
        const line=el('div','pd-byline')
        const info=el('div','')
        info.append(el('strong','',p.name),el('div','',p.year+'년 자료사진 · '+p.credit+' · '+p.license),creditLink(p.id))
        line.append(visual(p,'pd-face'),info)
        article.after(line)
      }
    }
    credits(document.querySelector('.press-top'))
    credits(document.querySelector('#sg-newslinks-sec .sg-sechead > div'))
    credits(document.querySelector('.expats21 .player-links'))
    credits(document.querySelector('#briefs')?.previousElementSibling)
    if(results?.dataset.id==='korean')credits(document.querySelector('main > .hero'))
    // Observe only named feed containers. Disconnect while decorating so inserting images never loops.
    function watch(selector,paint) {
      const nodes=document.querySelectorAll(selector)
      if(!nodes.length)return
      const observer=new MutationObserver(update)
      function update(){
        observer.disconnect()
        paint()
        for(const n of nodes)observer.observe(n,{childList:true,subtree:true,characterData:true})
      }
      update()
    }
    watch('.press',press)
    watch('#hr-news-list,#briefs,#recent-items',news)
    watch('#fx-home',homeStats)
    watch('#results',roster)
  }
  fetch(base+'catalog.json',{cache:'no-cache'}).then(r=>{
    if(!r.ok)throw Error('photo catalog')
    return r.json()
  }).then(init).catch(()=>{}) // Existing text, links and stats remain usable if the catalog is offline.
})()
