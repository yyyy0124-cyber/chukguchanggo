(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const el = (tag,text,cls) => {
    const node = document.createElement(tag)
    if (text != null) node.textContent = text
    if (cls) node.className = cls
    return node
  }
  const link = (url,label,action) => {
    const a = el('a',label)
    a.href = url
    a.onclick = () => track(action)
    return a
  }
  const button = (label,fn) => {
    const b = el('button',label)
    b.type = 'button'
    b.onclick = fn
    return b
  }
  const q = new URLSearchParams(location.search)
  // Always share the public profile here. The player panel has its own deep link.
  const profileUrl = document.querySelector('link[rel="canonical"]').href
  const shareLinks = $('share-links')
  shareLinks.hidden = false
  shareLinks.onclick = async () => {
    const note = $('share-status')
    note.replaceChildren()
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({title:'축구창고 공식 링크',url:profileUrl})
        track('share_profile')
        return
      } catch (error) {
        if (error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(profileUrl)
      note.textContent = '축구창고 링크를 복사했어요.'
      track('copy_profile')
    } catch {
      const field = el('input')
      field.readOnly = true
      field.setAttribute('aria-label','축구창고 공식 링크')
      field.value = profileUrl
      note.append('아래 주소를 복사해 주세요.',field)
      field.select()
    }
  }
  const openSection = () => {
    const target = $(location.hash.slice(1))
    if (!target) return
    const panel = target.closest('details')
    if (panel && !panel.open) {
      panel.open = true
      target.scrollIntoView({block:'start'})
    }
  }
  addEventListener('hashchange',openSection)
  const platforms = new Map([['youtube','유튜브'],['instagram','Instagram · 릴스'],['naver_clip','네이버 클립'],['naver_blog','네이버 블로그']])
  let origin = q.get('utm_source')
  if (!q.has('utm_source') && document.referrer) {
    const host = new URL(document.referrer).hostname
    if (['instagram.com','www.instagram.com','l.instagram.com','lm.instagram.com'].includes(host)) origin = 'instagram'
    if (['blog.naver.com','m.blog.naver.com'].includes(host)) origin = 'naver_blog'
    if (['www.youtube.com','m.youtube.com','youtube.com'].includes(host)) origin = 'youtube'
  }
  if (platforms.has(origin)) {
    const blog = origin === 'naver_blog'
    $('origin').textContent = platforms.get(origin)+' · 축구창고'
    $('more-stories').querySelector('summary').textContent = blog ? '글에서 본 경기 찾기' : origin === 'instagram' ? '인스타에서 본 경기 찾기' : '영상에서 본 경기 찾기'
    const actions = el('nav',null,'channel-actions')
    actions.setAttribute('aria-label','축구창고 바로가기')
    actions.append(link('/players/compare/','선수 비교','channel_compare'),
      blog ? link('/players/reviews/','경기 리뷰','channel_reviews') : link('#clips','영상 목록','channel_clips'),
      link('/players/korean/','선수 순위','channel_rank'))
    if (!blog) actions.children[1].hidden = true
    $('intro-title').after(actions)
  }
  const archive = [{"title":"김민수의 첫 올드펌","id":"jy5EXBXUJCc"},{"title":"백승호, 시즌 첫 골","id":"tlDXI_fqSJA"},{"title":"오현규의 첫 도움","id":"RKkslgXe2WI"},{"title":"황희찬, 샬케 데뷔전 도움","id":"QmuCOMqRBEQ"}]
  let players = [], briefs = [], videos = archive, current, selected=false
  const validPlayer = p => p && /^[a-z-]+$/.test(p.id) && typeof p.name==='string' && p.name &&
    [p.starts,p.subs,p.goals,p.assists].every(x=>Number.isInteger(x)&&x>=0)
  const relevant = (p,b) => [b.title,b.short,b.desc,b.deck].some(t=>typeof t==='string' && t.includes(p.name))
  function renderBrief() {
    const related = current && briefs.find(b=>relevant(current,b))
    const game = current?.latest
    $('reading').hidden=false
    if (current && !related) {
      const a = $('latest-brief')
      const review = game?.review
      const verified = review && game.date===review.date && game.opponent===review.opponent &&
        /^https:\/\//.test(review.source) && typeof review.summary==='string' && review.summary.trim()
      $('reading').querySelector('h2').textContent = current.name+' 최근 경기'
      const text = el('span',game ? game.opponent+'전 · '+game.status : current.name+' 경기 기록')
      text.append(el('small',game ? [game.date,game.competition,verified || '경기별 출전 기록과 평점 보기'].filter(Boolean).join(' · ') : '최근 경기와 선수 소식을 확인하세요.'))
      a.href = game ? '/players/reviews/?player='+current.id : '/players/'+current.id+'/'
      a.onclick = () => track('selected_review')
      a.replaceChildren(text,el('b','→'))
      return
    }
    const item = related || briefs[0]
    if (!item) return
    $('reading').hidden = [...$('story-desk').querySelectorAll('a')].some(a=>a.getAttribute('href')===item.url)
    $('reading').querySelector('h2').textContent = related ? current.name+' 경기 해설' : '축구창고 경기 해설'
    const a = $('latest-brief')
    a.onclick = () => track('latest_brief')
    a.href = item.url
    const text = el('span',item.short || item.title)
    text.append(el('small',[item.date,[item.home,item.score,item.away].filter(Boolean).join(' ')].filter(Boolean).join(' · ')))
    a.replaceChildren(text,el('b','→'))
  }
  function renderFav() {
    const b = $('follow')
    if(!b || !current) return
    const on = !!window.ccFavorites?.chosen([current]).length
    b.setAttribute('aria-pressed',String(on))
    b.textContent = on?'★ 관심 선수':'☆ 관심 추가'
    b.setAttribute('aria-label',current.name+' 관심 선수')
  }
  function render() {
    const p = current
    if(!p)return
    $('choose').value = p.id
    for (const b of $('quick').children) b.setAttribute('aria-pressed',String(b.dataset.id===p.id))
    const heading = el('div',null,'profile-head')
    const identity = el('div')
    identity.append(el('h2',p.name),el('p',p.club))
    heading.append(identity)
    if (window.ccFavorites?.toggle) {
      const follow = button('',()=>{
        const removed = window.ccFavorites.toggle(p.id,'links')
        const status = $('saved')
        status.textContent = removed===null?'저장하지 못했어요. 브라우저 설정을 확인하세요.':removed?'관심 선수에서 해제했어요.':'이 브라우저에 저장했어요. '
        if (removed===false) status.append(link('/','홈에서 일정과 소식 보기 →','saved_home'))
      })
      follow.id = 'follow'
      heading.append(follow)
    }
    const stats = el('dl')
    for (const [label,n] of [['출전',p.starts+p.subs],['득점',p.goals],['도움',p.assists],['공격포인트',p.goals+p.assists]]) {
      const cell = el('div')
      cell.append(el('dt',label),el('dd',String(n)))
      stats.append(cell)
    }
    const meta = el('small',[p.season,p.league,'정규리그',p.checked && p.checked.replaceAll('-','.')+' 기준'].filter(Boolean).join(' · '))
    const upcoming = (Array.isArray(p.fixtures)?p.fixtures:[]).filter(g=>
      g?.opponent && g.source && /^\d{4}-\d\d-\d\dT\d\d:\d\d:00\+09:00$/.test(g.kickoff) &&
      Date.parse(g.kickoff)>Date.now() && !(p.latest?.date===g.kickoff.slice(0,10) && p.latest?.opponent===g.opponent)
    ).sort((a,b)=>a.kickoff.localeCompare(b.kickoff))[0]
    const next = link('/players/schedule/?player='+p.id,null,'player_schedule')
    next.className = 'upcoming'
    next.append(el('small','소속팀 다음 경기 · 한국시간'),el('strong',upcoming?upcoming.kickoff.slice(5,16).replace('-','.').replace('T',' ')+'　'+upcoming.opponent+'전':'일정 확인 중 · 경기 결과 보기'),el('b','›'))
    const cta = el('div',null,'profile-actions')
    cta.append(link('/players/'+p.id+'/',p.name+' 기록·소식 →','player_record'),link('/players/reviews/?player='+p.id,'경기 리뷰','player_review'))
    $('player').replaceChildren(heading,stats,meta,next,cta)
    renderFav()
    renderBrief()
  }
  function select(p,source) {
    selected=true
    current = p
    const url = new URL(location.href)
    url.searchParams.set('player',p.id)
    history.replaceState(null,'',url)
    document.title=p.name+' 기록과 다음 경기 | 축구창고'
    $('saved').textContent = ''
    $('profile-share').replaceChildren()
    share()
    render()
    if (typeof window.gtag==='function') window.gtag('event','profile_player',{player_id:p.id,placement:source})
    if (source==='video') {
      $('player-panel').open = true
      $('choose').focus({preventScroll:true})
      $('player-box').scrollIntoView({block:'start'})
    }
  }
  function share() {
    $('share-tip').hidden = !window.ccSetupShare || typeof navigator.share !== 'function'
    window.ccSetupShare?.($('profile-share'),()=>({
      url:'/links'+(selected && current?'?player='+current.id:''),
      title:selected && current?current.name+' 기록과 다음 경기 | 축구창고':document.title,
      type:'profile'
    }))
  }
  function renderClips() {
    const list = $('clip-list')
    list.replaceChildren()
    const seen = new Set()
    for (const v of videos.concat(archive)) {
      const found = players.filter(p=>v.title.includes(p.name))
      if (!found.length || seen.has(v.id)) continue
      seen.add(v.id)
      const row = el('div',null,'clip')
      const watch = link('https://www.youtube.com/'+(v.short?'shorts/':'watch?v=')+v.id,(v.label||'')+v.title,'video_watch')
      watch.target='_blank'
      watch.rel='noopener noreferrer'
      const links = el('div')
      for (const p of found) links.append(button(p.name+' 기록 ↑',()=>select(p,'video')))
      row.append(watch,links)
      list.append(row)
      if(seen.size===4)break
    }
    $('clips').hidden=!seen.size
    if (location.hash === '#clips' && seen.size) openSection()
    const shortcut = document.querySelector('.channel-actions a[href="#clips"]')
    if (shortcut) shortcut.hidden = !seen.size
  }
  async function json(path) {
    const r = await fetch(path,{cache:'no-cache',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)})
    if(!r.ok) throw Error()
    return r.json()
  }
  function init(items) {
    players = items.filter(validPlayer)
    if(!players.length)return
    const direct=players.find(p=>p.id===q.get('player'))
    if (direct) {
      selected=true
      $('player-panel').open = true
      $('channels').before($('player-panel'))
      document.title=direct.name+' 기록과 다음 경기 | 축구창고'
      $('story-desk').querySelector('a[href="#player-box"]').textContent='선수 찾기 ↑'
    }
    current = direct || players.find(p=>p.id==='lee-kang-in') || players[0]
    for(const p of players.slice().sort((a,b)=>a.name.localeCompare(b.name,'ko'))) $('choose').add(new Option(p.name+' · '+p.club,p.id))
    $('choose').onchange = () => select(players.find(p=>p.id===$('choose').value),'list')
    for (const p of players.slice(0,4)) {
      const b = button(p.name,()=>select(p,'shortcut'))
      b.dataset.id = p.id
      $('quick').append(b)
    }
    document.querySelector('.controls').hidden = false
    render()
    renderClips()
    document.addEventListener('cc-favorites',renderFav)
    window.addEventListener('pageshow',renderFav)
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()})
    setInterval(()=>{if(!document.hidden) {
      const soon = current.fixtures?.some(g=>Date.parse(g.kickoff)<=Date.now()&&Date.parse(g.kickoff)>Date.now()-65000)
      if(soon)render()
    }},60000)
  }
  share()
  json('/discovery-index.json').then(data=>{
    const feed=window.ccStories.select(data)
    briefs=feed.briefs
    if(feed.stories.length===3 && feed.stories[0].kind==='brief'){
      const slots=$('story-desk').querySelectorAll('.desk-lead,.desk-list a')
      feed.stories.forEach((item,i)=>window.ccStories.paint(slots[i],item))
      const photo = slots[0].querySelector('img')
      // Newly published stories ship with their own cover before homepage thumbnails exist.
      photo.onerror = () => {
        photo.onerror = null
        photo.src = '/icon-192.png?v=23'
      }
      photo.src = feed.stories[0].url+'cover.webp'
    }
    renderBrief()
  }).catch(()=>{})
  // Channel links and the latest story work independently of the two optional panels.
  let roster,channel
  function loadPanel() {
    if ($('player-panel').open || $('more-stories').open || q.has('player')) {
      roster ??= json('/players/overseas.json').then(data=>init(data.players)).catch(()=>{roster=null})
    }
    if ($('more-stories').open) {
      channel ??= json('/news/youtube.json').then(data=>{
        if(data.channel!=='UCrnWcWwlBUSvYra46zPqK_w')return
        const row=(item,short)=>item&&/^[\w-]{11}$/.test(item.id)&&typeof item.title==='string'?
          {id:item.id,title:item.title,short,label:short?'쇼츠 · ':'롱폼 · '}:null
        videos=Array.from({length:12},(_,i)=>[row(data.videos?.[i],false),row(data.shorts?.[i],true)]).flat().filter(Boolean)
        if(players.length)renderClips()
      }).catch(()=>{channel=null})
    }
  }
  for (const id of ['player-panel','more-stories']) $(id).addEventListener('toggle',loadPanel)
  openSection()
  loadPanel()
})()
