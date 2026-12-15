(() => {
  'use strict'
  const home=document.getElementById('sg-home')
  if(!home)return
  const elem=(tag,cls,txt)=>{
    const n=document.createElement(tag)
    n.className=cls
    if(txt!=null)n.textContent=txt
    return n
  }
  const link=(href,cls,txt)=>{
    const n=elem('a',cls,txt)
    n.href=href
    return n
  }
  // Original colour shields. Unknown clubs use a short text monogram.
  const teams={
    '가지안테프':['GFK','#d72533','#191a21'],'베식타시':['BJK','#16181c','#fff'],
    '아틀레티코':['ATM','#d6213e','#fff'],'발렌시아':['VAL','#ffa426','#141719'],
    '브렌트퍼드':['BRE','#db2138','#fff'],'뉴캐슬':['NEW','#1d222b','#fff'],
    '헐시티':['HUL','#f49d21','#202126'],'토트넘':['TOT','#fff','#253258']
  }
  function team(name){
    const [short,primary,secondary]=teams[name]||[name.slice(0,2),'#107f66','#ebfff5']
    const box=elem('span','club24')
    const badge=elem('span','shield24')
    badge.setAttribute('aria-hidden','true')
    badge.style.setProperty('--one',primary)
    badge.style.setProperty('--two',secondary)
    badge.append(elem('b','',short))
    box.append(badge,elem('span','',name))
    return box
  }
  const rail=document.getElementById('scores24')
  let briefs=[]
  function scores(){
    const cards=[]
    function add(h,a,value,status,url,upcoming=false){
      const card=link(url,'score24'+(upcoming?' upcoming':''))
      const info=elem('span','score-info')
      info.append(elem('strong','',value),elem('small','',status))
      card.append(team(h),info,team(a))
      if(url==='#match-centre')card.onclick=e=>{
        e.preventDefault()
        document.querySelector('#league-choices button')?.click()
        document.querySelectorAll('.m-options button')[upcoming?0:1]?.click()
        document.getElementById('match-centre').focus({preventScroll:true})
        document.getElementById('match-centre').scrollIntoView({block:'start'})
      }
      cards.push(card)
    }
    for(const b of briefs){
      const day=b.match?.match(/(\d+)월\s*(\d+)일/)
      const score=b.score?.match(/^(\d+)\s*[–—:-]\s*(\d+)$/)
      if(!b.home||!b.away||!score||!day)continue
      add(b.home,b.away,score[1]+' : '+score[2],day[1]+'.'+day[2]+' 종료',b.url)
      if(cards.length===2)break
    }
    const league=window.ccLeagueData?.leagues?.[0]
    const next=league?.next.find(row=>Date.parse(row[0]+':00+09:00')>Date.now())
    for(const [date,h,a,x,y] of league?.results||[]){
      if(cards.length>=(next?2:3))break
      add(h,a,x+' : '+y,date+' 종료','#match-centre')
    }
    if(next)add(next[1],next[2],next[0].slice(11,16),next[0].slice(5,10).replace('-','.')+' 예정','#match-centre',true)
    rail.replaceChildren(...cards)
  }
  document.addEventListener('cc-home-briefs',e=>{briefs=e.detail;scores()})
  scores()
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)scores()})
  let players,photos
  const panel=document.getElementById('focus24')
  function focus(){
    if(!players||!photos)return
    const star=players.find(p=>p.id==='son-heung-min')
    const photo=star&&photos.portrait(star.id,true)
    if(!photo){panel.hidden=true;return}
    const heading=elem('div','focus-title')
    heading.append(elem('h2','','해외파 포커스'),link('/players/korean/','','전체 보기   ›'))
    const grid=elem('div','focus-grid')
    const main=link('/players/'+star.id+'/','star24')
    const metrics=elem('span','stat24')
    for(const [label,value] of [['출전',star.starts+star.subs],['득점',star.goals],['도움',star.assists]]){
      const pair=elem('span','')
      pair.append(elem('small','',label),elem('b','',value??'–'))
      metrics.append(pair)
    }
    main.append(photo,elem('span','season24',star.season+' '+star.league),elem('strong','',star.name),elem('span','team24',star.club),metrics)
    const list=elem('div','ratings24')
    const rated=players.filter(p=>p.id!==star.id&&p.latest).map(p=>({p,r:window.ccMatchReview(p.latest).rating}))
      .filter(x=>x.r!==null).sort((a,b)=>b.p.latest.date.localeCompare(a.p.latest.date)||b.r-a.r)
    for(const {p,r} of rated){
      const face=photos.portrait(p.id)
      if(!face)continue
      const item=link('/players/'+p.id+'/','rating24')
      const names=elem('span','')
      names.append(elem('strong','',p.name),elem('small','',p.latest.date.slice(5).replace('-','.')+' · '+p.latest.opponent+'전'))
      const value=elem('b','',r.toFixed(1))
      value.setAttribute('aria-label','풋몹 평점 '+r.toFixed(1))
      item.append(face,names,value)
      list.append(item)
      if(list.childElementCount===3)break
    }
    grid.append(main)
    if(list.childElementCount)grid.append(list)
    panel.replaceChildren(heading,grid)
    panel.hidden=false
  }
  document.addEventListener('cc-home-photos',e=>{photos=e.detail;focus()})
  document.addEventListener('cc-home-players',e=>{players=e.detail;focus()})
})()
