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
  // Local crests with the original shirt symbols as a fallback.
  const teams={
    '가지안테프':['GFK','#d72533','#191a21'],'베식타시':['BJK','#16181c','#fff'],
    '아틀레티코':['ATM','#d6213e','#fff'],'발렌시아':['VAL','#ffa426','#141719'],
    '브렌트퍼드':['BRE','#db2138','#fff'],'뉴캐슬':['NEW','#1d222b','#fff'],
    '헐시티':['HUL','#f49d21','#202126'],'토트넘':['TOT','#fcfeff','#273255'],
    '맨유':['MUN','#e52a33','#171c25'],'팰리스':['CRY','#125ad4','#df2443'],
    '크리스털 팰리스':['CRY','#125ad4','#df2443'],'아스널':['ARS','#e52e35','#fff'],
    '맨체스터 시티':['MCI','#81cdf4','#fff'],'맨체스터시티':['MCI','#81cdf4','#fff'],
    '리버풀':['LIV','#cf162c','#fff'],'첼시':['CHE','#244fc3','#fff'],
    '브라이턴':['BHA','#0088db','#fff'],'본머스':['BOU','#ce2930','#10161c'],
    '리즈':['LEE','#fff','#ffe072'],'풀럼':['FUL','#fff','#191919'],
    '코번트리':['COV','#8aceef','#173556'],'입스위치':['IPS','#1871ca','#fff'],
    '선덜랜드':['SUN','#e22c44','#fff'],'애스턴 빌라':['AVL','#9f224b','#96d7fa'],
    '베식타스':['BJK','#16181c','#fff'],'아틀레티코 마드리드':['ATM','#d6213e','#fff'],
    '광주':['GWJ','#fbc714','#cd2539'],'서울 이랜드':['SEL','#173460','#d5a566']
  }
  function team(name){
    const [short,primary,secondary]=teams[name]||[name.slice(0,2),'#107f66','#ebfff5']
    const box=elem('span','club24')
    if(window.ccMark?.match){
      box.innerHTML=window.ccMark.match(name)
      box.append(elem('span','',name))
      return box
    }
    const badge=elem('span','kit25')
    badge.setAttribute('aria-hidden','true')
    const striped=['GFK','BJK','ATM','BRE','NEW','HUL','CRY','BHA','BOU','SUN'].includes(short)
    const sleeve=['ATM','ARS','AVL'].includes(short)?(short==='ATM'?'#16366b':secondary):primary
    // All SVG paths are fixed. Only the local palette and a plain-text abbreviation vary.
    const svgNS='http://www.w3.org/2000/svg'
    function shape(tag,attrs){
      const n=document.createElementNS(svgNS,tag)
      for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v)
      return n
    }
    const svg=shape('svg',{viewBox:'0 0 64 60',width:'100%',height:'100%'})
    svg.append(shape('path',{d:'M23 4L12 7 2 24 13 31 17 26V55Q32 58 47 55V26L51 31 62 24 52 7 41 4Q32 14 23 4Z',fill:sleeve,stroke:'#eafaf4','stroke-width':1.6,'stroke-linejoin':'round'}))
    svg.append(shape('path',{d:'M18 12L23 5Q32 15 41 5L46 12V54Q32 57 18 54Z',fill:primary}))
    if(striped)svg.append(shape('path',{d:'M23 8L29 11V55H23ZM35 11L41 8V55H35Z',fill:secondary}))
    svg.append(shape('path',{d:'M23 5Q32 18 41 5M4 21L14 27M50 27L60 21',stroke:secondary,'stroke-width':3,fill:'none'}))
    svg.append(shape('rect',{x:17,y:24,width:30,height:15,rx:2,fill:'#091b25'}))
    const label=shape('text',{x:32,y:35,'text-anchor':'middle',fill:'white','font-size':11,'font-weight':850,'letter-spacing':0})
    label.textContent=short
    svg.append(label)
    badge.append(svg)
    box.append(badge,elem('span','',name))
    return box
  }
  const rail=document.getElementById('scores24')
  const pager=document.getElementById('pages25')
  function markPage(){
    const overflow=rail.scrollWidth-rail.clientWidth
    const active=Number(rail.scrollLeft>overflow/2)
    pager.hidden=overflow<3
    Array.from(pager.children).forEach((button,i)=>button.setAttribute('aria-pressed',String(i===active)))
  }
  for(const [i,label] of ['앞 경기','다음 경기'].entries()){
    const btn=elem('button','')
    btn.type='button'
    btn.setAttribute('aria-label',label)
    btn.onclick=()=>rail.scrollTo({left:i*rail.scrollWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    pager.append(btn)
  }
  rail.addEventListener('scroll',markPage,{passive:true})
  new ResizeObserver(markPage).observe(rail)
  let briefs=[]
  function scores(){
    const cards=[]
    function add(h,a,value,status,url,competition,upcoming=false){
      const card=link(url,'score24'+(upcoming?' upcoming':''))
      const info=elem('span','score-info')
      info.append(elem('span','comp25',competition),elem('strong','',value),elem('small','',status))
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
      add(b.home,b.away,score[1]+' : '+score[2],day[1]+'.'+day[2]+' 종료',b.url,(b.category||'경기 해설').replace('튀르키예 ',''))
      if(cards.length===2)break
    }
    const league=window.ccLeagueData?.leagues?.[0]
    const next=league?.next.find(row=>Date.parse(row[0]+':00+09:00')>Date.now())
    for(const [date,h,a,x,y,,mid] of league?.results||[]){
      if(cards.length>=(next?2:3))break
      add(h,a,x+' : '+y,date+' 종료',mid?'/match/?game='+mid:'#match-centre','EPL')
    }
    if(next)add(next[1],next[2],next[0].slice(11,16),next[0].slice(5,10).replace('-','.')+' 예정',next[6]?'/match/?game='+next[6]:'#match-centre','EPL',true)
    rail.replaceChildren(...cards)
    markPage()
  }
  let storyFilter=null
  function international(){
    const target=document.getElementById('intl25')
    if(!target)return
    const matches=briefs.filter(b=>!/(국내축구|K리그|코리아컵|승강|국가대표|대표팀)/i.test(b.category+' '+b.match))
    matches.push({url:'/mag/palace-united-2026/',category:'프리미어리그',short:'맨유와 팰리스, 승점 차가 사라진 90분'})
    const visible=storyFilter?matches.filter(item=>storyFilter(item.category||'')).slice(0,1):matches.slice(0,3)
    const cards=visible.map(item=>{
      const a=link(item.url,'intl-story')
      a.append(elem('small','',item.category),elem('b','',item.short||item.title))
      return a
    })
    target.replaceChildren(...cards)
  }
  document.addEventListener('cc-international-filter',e=>{
    storyFilter=e.detail
    international()
  })
  document.addEventListener('cc-home-briefs',e=>{briefs=e.detail;scores();international()})
  international()
  scores()
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)scores()})
  let players,photos
  const panel=document.getElementById('focus24')
  let mode=0
  if(panel?.getAttribute('aria-busy')==='true'){
    setTimeout(()=>panel.removeAttribute('aria-busy'),11000)
  }
  function focus(){
    if(!players||!photos)return
    const heading=elem('div','focus-title')
    const modes=elem('div','switch42')
    const track=elem('div','faces42')
    function render(){
      for(const [i,b] of [...modes.children].entries())b.setAttribute('aria-pressed',String(i===mode))
      const season=mode===2
      const rows=players.map(p=>{
        const g=p.latest||p.form?.games?.[0]
        const rating=p.latest?window.ccMatchReview(p.latest).rating:g?.rating
        const points=Number.isInteger(p.goals)&&Number.isInteger(p.assists)?p.goals+p.assists:null
        const value=season?points:rating
        const played=Number(g?.minutes??p.form?.games?.[0]?.minutes??g?.status?.match(/(\d+)분/)?.[1]??0)
        return {p,g,value,played}
      }).filter(x=>mode===0?x.g?.date&&x.played>0:Number.isFinite(x.value)&&(season||x.g?.date))
      rows.sort((a,b)=>(season?0:b.g.date.localeCompare(a.g.date))||
        (mode===0?b.played-a.played:0)||(b.value||0)-(a.value||0)||b.p.goals-a.p.goals)
      track.replaceChildren()
      for(const {p,g,value} of rows.slice(0,mode===0?4:5)){
        const a=link('/players/'+(/^\d+$/.test(p.id)?'atlas/':'')+p.id+'/','person42')
        let face=photos.portrait(p.id)
        if(!face){
          face=elem('span','initial42','')
          face.setAttribute('aria-hidden','true')
          face.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>'
        }
        const line=elem('div','name42')
        line.append(elem('strong','',p.name),elem('small','',season?p.club:g.opponent+'전'))
        const stats=elem('div','form91')
        const status=season?p.goals+'골 · '+p.assists+'도움':g.status||g.minutes+'분'
        stats.append(elem('strong','',status))
        const sub=elem('small','',season?'리그 ':g.date.slice(5).replace('-','.'))
        if(Number.isFinite(value)){
          const badge=elem('b','number42',season?value+'P':'평점 '+value.toFixed(1))
          badge.setAttribute('aria-label',season?'공격포인트 '+value:'풋몹 평점 '+value.toFixed(1))
          sub.append(badge)
        }
        stats.append(sub)
        a.append(face,line,stats)
        track.append(a)
      }
      if(!track.childElementCount)track.append(elem('p','','표시할 기록이 없습니다.'))
      track.scrollLeft=0
    }
    for(const [i,label] of ['최근 출전','최근 평점','리그 공격포인트'].entries()){
      const b=elem('button','',label)
      b.type='button';b.onclick=()=>{mode=i;render()};modes.append(b)
    }
    heading.append(elem('h2','','해외파 포커스'),modes,link('/players/korean/','','전체 보기 ›'))
    render()
    panel.removeAttribute('aria-busy')
    panel.replaceChildren(heading,track)
    panel.hidden=false
  }
  document.addEventListener('cc-home-photos',e=>{photos=e.detail;focus()})
  document.addEventListener('cc-roster42',e=>{players=e.detail;focus()})
})()
