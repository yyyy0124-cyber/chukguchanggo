// Both entry points use their existing discovery-index request. Dates are Korean publication days.
(() => {
  'use strict'
  const dateMs = value => {
    if (!/^\d{4}-\d\d-\d\d$/.test(value)) return NaN
    const ms = Date.parse(value+'T00:00:00Z')
    return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10)===value ? ms-9*3600000 : NaN
  }
  const usable = (item,now) => item && typeof item.title==='string' && item.title.trim() &&
    (item.kind==='brief' ? dateMs(item.date)<=now && item.url==='/news/'+item.date+'/' :
      ['/live/','/transfer/','/briefing/','/week-xi/','/stats/','/my/'].includes(item.url) || /^\/(?:mag|teams|players|tools)\/(?:[a-z0-9-]+\/)?$/.test(item.url) || /^\/players\/atlas\/(?:#\d+|\d+\/)$/.test(item.url))
  function select(items,now=Date.now()) {
    const index = Array.isArray(items) ? items.filter(x=>usable(x,now)) : []
    const briefs = index.filter(x=>x.kind==='brief').sort((a,b)=>b.date.localeCompare(a.date))
    const stories = []
    const add = item => {
      if (!item || stories.some(s=>s.url===item.url)) return
      stories.push(item)
    }
    const magazine = id=>index.find(x=>x.kind==='mag' && x.id===id)
    const domestic = x=>/국내축구|K리그|코리아컵|승강/i.test(x.category||'')
    const abroad = x=>!domestic(x) && /해외축구|프리미어리그|EPL|라리가|세리에|분데스리가|챔피언스리그|리그 ?1|유로파|MLS/i.test(x.category||'')
    const recent = briefs.filter(x=>now-dateMs(x.date)<7*86400000)
    add(recent[0] || briefs[0])
    // Prioritize coverage from both desks. Keep both sections populated between publications.
    const other = test=>recent.find(b=>b!==recent[0] && test(b))
    const korea = other(domestic) || magazine('gwangju-seoul-e-2026')
    const intl = other(abroad) || magazine('palace-united-2026')
    if (recent[0] && domestic(recent[0])) { add(intl); add(korea) }
    else { add(korea); add(intl) }
    // The publisher may retire one of the original magazine features.
    for (const fallback of [...briefs,...index.filter(x=>x.kind==='mag')]) {
      if (stories.length===3) break
      add(fallback)
    }
    return {index,briefs,stories}
  }
  function paint(node,item) {
    if (!node || !item) return
    node.href=item.url
    const label=node.querySelector('small'), title=node.querySelector('b')
    label.textContent=item.category || '경기 해설'
    title.textContent=item.short || item.title
    const date=node.querySelector('time')
    if (date) {
      date.hidden=!item.date
      if(item.date) {
        date.dateTime=item.date
        date.textContent=item.date.replaceAll('-','.')
      }
    }
    const deck=node.querySelector('[data-deck]')
    if(deck) {
      deck.textContent=item.deck || item.desc || ''
      deck.hidden=!deck.textContent
    }
  }
  // Search across fields, including brief captions and club names. Keep a player's schedule one click away.
  function search(term,data) {
    const clean=t=>String(t||'').toLowerCase().replace(/[\s·.\-–]/g,'')
    const q=clean(term)
    if(!q)return []
    const words=term.split(/\s+/).map(clean).filter(Boolean)
    const hits=[]
    for(const item of data) {
      const title=clean(item.title),alias=clean(item.alias)
      const all=[title,alias,clean(item.desc),clean(item.category),clean(item.short),clean(item.deck),clean(item.home),clean(item.away)]
      if(item.category==='해외파' && item.id!=='player-korean' && /^\/players\/(?:[a-z0-9-]+|atlas\/\d+)\/$/.test(item.url)) {
        const name=item.title.split(' 경기')[0]
        const names = name==='옌스 카스트로프' ? [clean(name),'옌스','카스트로프'] : [clean(name)]
        const rest=q.replace(names.find(n=>q.includes(n))||'','')
        if(rest!==q && /^(?:(?:다음|오늘|내일)?경기|(?:다음|오늘|내일)?(?:경기)?(?:일정|중계|시간|방송|몇시))$/.test(rest)){
          const id=item.url.split('/').at(-2)
          hits.push({rank:12,item:{...item,category:'경기 일정',title:name+' 소속팀 일정·중계',url:'/players/schedule/?player='+id}})
        }
      }
      if(!words.every(w=>all.some(v=>v.includes(w))))continue
      const rank=(item.category==='해외파'&&item.id!=='player-korean'&&title.startsWith(q))?10:title.startsWith(q)?9:alias.startsWith(q)?8:title.includes(q)?7:
        words.every(w=>title.includes(w))?6:item.kind==='brief'?5:alias.includes(q)?4:2
      hits.push({rank,item})
    }
    return hits.sort((a,b)=>b.rank-a.rank).slice(0,8).map(x=>x.item)
  }
  window.ccStories={select,paint,search}
})()
