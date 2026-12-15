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
  // Index only the vetted local records returned by select(). Normalize once per record.
  const cache=new WeakMap()
  const clean=t=>String(t||'').normalize('NFKC').toLowerCase().replace(/[\s·.\-–_’']/g,'')
  const initials=t=>String(t).replace(/[^가-힣]/g,'').replace(/[가-힣]/g,c=>
    'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0)-44032)/588)])
  const related=[
    ['epl','프리미어리그','잉글랜드프리미어리그'],['ucl','챔스','챔피언스리그'],
    ['uel','유로파','유로파리그'],['맨유','맨체스터유나이티드','manutd','manchesterunited'],
    ['맨시티','맨체스터시티','mancity','manchestercity'],['아스날','아스널','arsenal'],
    ['psg','파리생제르맹','파리생제르망'],['뮌헨','바이에른뮌헨','바이에른뮌켄'],
    ['바르사','바르셀로나','barcelona'],['라리가','laliga'],['세리에a','seriea'],
    ['분데스리가','bundesliga'],['k리그','케이리그','kleague'],['리그1','ligue1']
  ]
  const variants=new Map(related.flatMap(group=>group.map(word=>[word,group])))
  function prepare(item){
    if(cache.has(item))return cache.get(item)
    const title=clean(item.title),alias=clean(item.alias)
    const entity=item.kind==='player'||item.kind==='club'
    const name=entity?item.title.split(' 경기')[0]:item.title
    const short=clean(name)
    const tags=String(item.alias||'').split(/\s+/).map(clean).filter(Boolean)
    const fields=[title,alias,...[item.desc,item.category,item.short,item.deck,item.home,item.away].map(clean)]
    const keys=[initials(name),...tags.filter(x=>item.kind==='club'&&/[가-힣]/.test(x)).map(initials)]
    const record={title,alias,name,short,tags,fields,keys}
    cache.set(item,record)
    return record
  }
  function searchAll(term,data){
    const raw=term.trim().slice(0,100)
    const consonants=raw.replace(/\s/g,'')
    const useInitials=/^[ㄱ-ㅎ]{2,}$/.test(consonants)
    const article=raw.match(/(?:^|\s)(기사|뉴스|해설|매거진)$/)?.[1]
    const query=article?raw.replace(/(?:기사|뉴스|해설|매거진)$/,'').trim():raw
    const q=clean(query)
    if(!q&&!article)return []
    const words=query.split(/\s+/).map(clean).filter(Boolean)
    const options=w=>variants.get(w)||[w]
    const groups=words.map(options)
    const whole=options(q)
    const translated=window.ccKo44?.(query)
    const korean=translated&&translated!==query?clean(translated):''
    const hits=[]
    for(const item of data){
      const story=item.kind==='brief'||item.kind==='mag'
      if(article&&(!story||article==='매거진'&&item.kind!=='mag'||article==='해설'&&item.kind!=='brief'))continue
      const {title,alias,name,short,tags,fields,keys}=prepare(item)
      if(useInitials){
        if(keys.some(k=>k.startsWith(consonants))){
          hits.push({item,rank:keys.includes(consonants)?16:8})
        }
        continue
      }
      const player=item.category==='해외파'&&item.id!=='player-korean'&&/^\/players\/(?:[a-z0-9-]+|atlas\/\d+)\/$/.test(item.url)
      if(player&&!article){
        const names=name==='옌스 카스트로프'?[short,'옌스','카스트로프']:[short]
        const rest=q.replace(names.find(n=>q.includes(n))||'','')
        if(rest!==q&&/^(?:(?:다음|오늘|내일)?경기|(?:다음|오늘|내일)?(?:경기)?(?:일정|중계|시간|방송|몇시))$/.test(rest)){
          const id=item.url.split('/').at(-2)
          hits.push({rank:20,item:{...item,category:'경기 일정',title:name+' 소속팀 일정·중계',url:'/players/schedule/?player='+id}})
        }
      }
      const direct=whole.some(w=>short===w)||!!korean&&short===korean
      const clubAlias=item.kind==='club'&&tags.includes(q)
      if(!direct&&!clubAlias&&!whole.some(w=>fields.some(v=>v.includes(w)))&&
         !groups.every(group=>group.some(w=>fields.some(v=>v.includes(w)))))continue
      const rank=direct?18:clubAlias?17:player&&title.startsWith(q)?15:
        title.startsWith(q)?14:whole.some(w=>title.includes(w))?12:
        words.every(w=>title.includes(w))?10:item.kind==='brief'?9:
        whole.includes(fields[3])?8:alias.includes(q)?6:2
      hits.push({rank,item})
    }
    const unique=new Map()
    for(const {item} of hits.sort((a,b)=>b.rank-a.rank)){
      if(!unique.has(item.url))unique.set(item.url,item)
    }
    return [...unique.values()]
  }
  const search=(term,data)=>searchAll(term,data).slice(0,8)
  window.ccStories={select,paint,search,searchAll}
})()
