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
  let briefs=[]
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
  document.addEventListener('cc-home-briefs',e=>{briefs=e.detail;international()})
  international()
  let players,photos
  const panel=document.getElementById('focus24')
  let mode=0,refreshRows
  const strip=document.getElementById('kr121')
  document.addEventListener('cc-home-strip',()=>refreshRows?.())
  if(panel?.getAttribute('aria-busy')==='true'){
    setTimeout(()=>panel.removeAttribute('aria-busy'),11000)
  }
  function focus(){
    if(!players||!photos)return
    const heading=elem('div','focus-title')
    const modes=elem('div','switch42')
    const track=elem('div','faces42')
    let last
    function render(){
      for(const [i,b] of [...modes.children].entries())b.setAttribute('aria-pressed',String(i===mode))
      const season=mode===2
      // A future fixture for the same player is not a duplicate result.
      const featured=new Set()
      if(mode===0)for(const n of strip?.querySelectorAll('.krCard[data-result-day]')||[]){
        const {krPlayer,krPlayers,resultDay}=n.dataset
        for(const id of (krPlayers||krPlayer||'').split(' '))featured.add(id+'@'+resultDay)
      }
      const signature=mode+'|'+[...featured].sort().join(',')
      if(last===signature)return
      last=signature
      const active=track.contains(document.activeElement)&&document.activeElement.getAttribute('href')
      const rows=players.map(p=>{
        const g=p.latest||p.form?.games?.[0]
        const rating=p.latest?window.ccMatchReview(p.latest).rating:g?.rating
        const points=Number.isInteger(p.goals)&&Number.isInteger(p.assists)?p.goals+p.assists:null
        const value=season?points:rating
        const played=Number(g?.minutes??p.form?.games?.[0]?.minutes??g?.status?.match(/(\d+)분/)?.[1]??0)
        return {p,g,value,played}
      }).filter(x=>mode===0?x.g?.date&&x.played>0&&!featured.has(x.p.id+'@'+x.g.date):Number.isFinite(x.value)&&(season||x.g?.date))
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
        const team=season?p.club:g.opponent
        const name=window.ccKo44?.(team)||team
        line.append(elem('strong','',p.name),elem('small','',name?name+(season?'':'전'):''))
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
      if(!track.childElementCount)track.append(mode===0?link('/players/schedule/','','해외파 경기 결과 보기 ›'):elem('p','','표시할 기록이 없습니다.'))
      if(active)([...track.children].find(n=>n.getAttribute('href')===active)||modes.children[mode]).focus({preventScroll:true})
      track.scrollLeft=0
    }
    for(const [i,label] of ['최근 출전','최근 평점','리그 공격포인트'].entries()){
      const b=elem('button','',label)
      b.type='button';b.onclick=()=>{mode=i;render()};modes.append(b)
    }
    heading.append(elem('h2','','해외파 포커스'),modes,link('/players/korean/','','전체 보기 ›'))
    refreshRows=render
    render()
    panel.removeAttribute('aria-busy')
    panel.replaceChildren(heading,track)
    panel.hidden=false
  }
  document.addEventListener('cc-home-photos',e=>{photos=e.detail;focus()})
  document.addEventListener('cc-roster42',e=>{players=e.detail;focus()})
})()
