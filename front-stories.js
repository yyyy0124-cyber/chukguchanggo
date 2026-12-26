// Both entry points use their existing discovery-index request. Dates are Korean publication days.
(() => {
  'use strict'
  const dateMs = value => {
    if (!/^\d{4}-\d\d-\d\d$/.test(value)) return NaN
    const ms = Date.parse(value+'T00:00:00Z')
    return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10)===value ? ms-9*3600000 : NaN
  }
  const labels={preview:'경기 프리뷰',review:'경기 리뷰',tactics:'전술 분석',player:'선수 집중 분석',overseas:'해외파 리포트',weekly:'주간 결산'}
  const legacy={'2026-12-17':'overseas','2026-12-16':'review','2026-12-15':'overseas','2026-12-14':'player'}
  function briefUrl(item){
    if(!item.type)return item.url==='/news/'+item.date+'/'
    if(!Object.hasOwn(labels,item.type))return false
    const slug=item.type==='weekly'?'weekly':/^[1-9]\d{1,11}$/.test(item.matchId)?item.type+'-'+item.matchId:null
    return !!slug&&item.url==='/news/'+item.date+'-'+slug+'/'
  }
  const section=b=>labels[b.type||legacy[b.date]]||'경기 해설'
  function el(tag,text){
    const n=document.createElement(tag)
    if(text)n.textContent=text
    return n
  }
  async function specials(){
    const area=document.getElementById('analysis21'),list=document.getElementById('briefs')
    if(!area&&!list)return
    const {briefs,stories}=await published()
    // On the home page the search index may be an offline copy. Wait for
    // the cover's successful retry before filling the other news sections.
    if(area&&document.querySelector('#lead42 .press[data-cover="error"]')){
      document.addEventListener('cc-home-briefs',()=>specials().catch(()=>{}),{once:true})
      return
    }
    if(!briefs.length)return
    const reports=document.getElementById('reports91')
    if(reports){
      const lead=document.querySelector('#lead42 a.feature')?.getAttribute('href')
      const covers=new Set([lead,...(stories||[]).map(b=>b.url)])
      const cards=briefs.filter(b=>!covers.has(b.url)&&/^\/news\/[\w-]+\/cover\.webp$/.test(b.image)).slice(0,4)
      for(const b of cards){
        const link=el('a'),img=el('img'),copy=el('div')
        link.href=b.url
        img.alt='';img.loading='lazy';img.decoding='async'
        if(window.ccNear59)window.ccNear59(img,b.image)
        else img.src=b.image
        img.width=360;img.height=206
        copy.append(el('small',b.category||section(b)),el('h3',b.short||b.title))
        link.append(img,copy)
        reports.querySelector('.stories91').append(link)
      }
      reports.hidden=!cards.length
    }
    if(area){
      const box=el('div'),head=area.querySelector('h2')
      if(!head||area.querySelector('#special77'))return
      head.textContent='축구창고 스페셜'
      area.setAttribute('aria-label',head.textContent)
      const more=head.parentElement.querySelector('a')
      if(more)more.href='/news/#columns-title'
      box.id='special77'
      const featured=new Set([...document.querySelectorAll('#lead42 .stories91 a,#lead42 .press a')].map(a=>a.getAttribute('href')))
        for(const item of stories||[])featured.add(item.url)
        const remaining=briefs.filter(b=>!featured.has(b.url))
        for(const b of remaining.slice(0,3)){
        const a=el('a'),time=el('time',b.date.slice(5).replace('-','.'))
        a.href=b.url
        time.dateTime=b.date
        const small=el('small',section(b))
        small.append(time)
        a.append(small,el('strong',b.short||b.title))
        box.append(a)
      }
      head.parentElement.after(box)
    }
    if(list){
      const rows=[...list.children].map(li=>{
        const href=li.querySelector('a')?.getAttribute('href')
        return [li,briefs.find(x=>x.url===href)||(href?.startsWith('/mag/')?{type:'review'}:null)]
      })
      const more=document.getElementById('more')
      const filters=el('div')
      filters.id='filters77';filters.setAttribute('role','group');filters.setAttribute('aria-label','기사 유형')
      for(const [li,b] of rows)if(b)li.querySelector('time')?.after(el('small',section(b)))
      const types=['전체',...new Set(rows.filter(([,b])=>b).map(([,b])=>section(b)))]
      if(types.length<=2)return
      for(const type of types){
        const n=type==='전체'?rows.length:rows.filter(([,b])=>b&&section(b)===type).length
        const button=el('button',type+' '+n)
        button.type='button';button.setAttribute('aria-pressed',type==='전체')
        button.onclick=()=>{
          const all=type==='전체'
          for(const x of filters.children)x.setAttribute('aria-pressed',x===button)
          for(const [li,b] of rows)li.hidden=!all&&(!b||section(b)!==type)
          list.classList.toggle('filtered77',!all)
          if(more)more.hidden=!all||rows.length<=4
        }
        filters.append(button)
      }
      const typesPanel=document.getElementById('types111')
      if(typesPanel){
        const summary=typesPanel.querySelector('summary')
        filters.addEventListener('click',e=>{
          const item=e.target.closest('button')
          if(!item)return
          summary.textContent='해설 분류 · '+item.textContent
          typesPanel.open=false
          summary.focus({preventScroll:true})
        })
        typesPanel.append(filters)
        typesPanel.hidden=false
      }else list.before(filters)
    }
  }
  const usable = (item,now) => item && typeof item.title==='string' && item.title.trim() &&
    (item.kind==='brief' ? dateMs(item.date)<=now && briefUrl(item) :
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
    const fields=[title,alias,...[item.desc,item.category,item.short,item.deck,item.home,item.away,item.kind==='brief'?section(item):''].map(clean)]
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
  // Reuse the published, date-checked search index. This request is optional on detail pages.
  async function published(){
    if(!window.ccSearchIndex&&!window.ccSearchLoading){
      window.ccSearchLoading=fetch('/discovery-index.json',{cache:'no-cache',signal:AbortSignal.timeout(7000)})
        .then(r=>r.ok?r.json():null).then(data=>{
          if(Array.isArray(data))window.ccSearchIndex=select(data).index
        }).catch(()=>{})
    }
    await window.ccSearchLoading
    return select(window.ccSearchIndex)
  }
  const teamKey=name=>{
    const key=clean(name)
    if(['아틀레티코마드리드','아틀레티코'].includes(key))return '아틀레티코'
    if(['arosasc','아로사sc','아로사'].includes(key))return '아로사'
    return variants.get(key)?.[0]||key
  }
  function showStory(root,anchor,story,label){
    // Other panels may contain the URL briefly before replacing their content.
    if(!anchor||!story||
        [...root.querySelectorAll('a.story64')].some(a=>a.pathname===story.url&&a.origin===location.origin))return
    const link=document.createElement('a'),tag=document.createElement('small'),title=document.createElement('strong')
    link.className='story64'
    link.href=story.url
    tag.textContent=label+' · '+story.date.replaceAll('-','.')
    title.textContent=story.short||story.title
    link.append(tag,title)
    anchor.after(link)
  }
  const scoreKey=v=>String(v).match(/^\s*(\d{1,2})\s*[-–:,]\s*(\d{1,2})\s*$/)?.slice(1).join('-')
  async function matchStory(root,game){
    const score=scoreKey(game.score)
    if(!game.home||!game.away)return
    const {briefs}=await published()
    const hero=root.querySelector('.hero33')
    const exact=briefs.filter(b=>b.matchId===String(game.matchId)&&b.kickoff===game.t)
    const before=exact.filter(b=>b.type==='preview')
    if(before.length===1)showStory(root,hero,before[0],'경기 프리뷰')
    if(!score)return
    const matches=briefs.filter(b=>{
      if(b.type)return b.type!=='preview'&&exact.includes(b)&&scoreKey(b.score)===score
      const age=Date.parse(b.date)-Date.parse(game.t.slice(0,10))
      return age>=0&&age<=3*86400000&&(!b.matchId||String(b.matchId)===String(game.matchId))&&
        teamKey(b.home)===teamKey(game.home)&&teamKey(b.away)===teamKey(game.away)&&scoreKey(b.score)===score
    })
    if(matches.length===1)showStory(root,root.querySelector('.hero33'),matches[0],matches[0].section||'이 경기 해설')
  }
  async function playerStory(root,id,name){
    const {briefs}=await published()
    const links=root.querySelector('.links75')
    if(!links||new URLSearchParams(location.search).get('player')!==String(id))return
    const match=briefs.find(b=>b.playerIds?.includes(String(id))||!b.type&&name?.length>=3&&b.title.includes(name))
    if(match)showStory(root,links,match,section(match))
  }
  async function profileStory(){
    const club=document.querySelector('main[data-team]:not([data-team="directory"])')
    const player=document.querySelector('#results[data-id]:not([data-id="korean"]),#atlas34[data-player]')
    if(!club&&!player)return
    const path=location.pathname.replace(/index\.html$/,'')
    const {index,briefs}=await published()
    const item=index.find(x=>x.url===path&&x.kind===(club?'club':'player'))
    if(!item)return
    const name=item.title.split(/ 경기 | 순위| 일정/)[0].trim()
    const root=club||player.closest('main')
    if(!root||!name)return
    const id=player?.dataset.player||item.playerId
    const stories=briefs.filter(b=>club?[b.home,b.away].some(side=>teamKey(side)===teamKey(name)):
      id&&b.playerIds?.includes(String(id))||[b.title,b.short,b.deck,b.desc].some(text=>text?.includes(name)))
    const anchor=club?club.querySelector('.intro'):player.id==='atlas34'?player.querySelector('.cc-title'):player
    for(const b of stories.slice(0,2).reverse())showStory(root,anchor,b,section(b))
  }
  if(typeof document!=='undefined')document.addEventListener?.('DOMContentLoaded',()=>{profileStory().catch(()=>{});specials().catch(()=>{})},{once:true})
  window.ccStories={select,paint,search,searchAll,matchStory,playerStory,published}
  if(typeof document!=='undefined')document.addEventListener?.('DOMContentLoaded',()=>{
    if(!document.querySelector('#feed34,#detail33,#results[data-id]:not([data-id="korean"]),#atlas34[data-player],main[data-team]:not([data-team="directory"])'))return
    const css=document.createElement('link'),js=document.createElement('script')
    css.rel='stylesheet';css.href='/features94.css?v=1'
    js.src='/features94.js?v=132'
    document.head.append(css,js)
  },{once:true})
})()
