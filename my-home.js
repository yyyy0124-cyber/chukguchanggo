(() => {
  'use strict'
  const root = document.getElementById('my-home')
  if (!root) return
  const el = (tag,text,cls) => {
    const node = document.createElement(tag)
    if (text != null) node.textContent = text
    if (cls) node.className = cls
    return node
  }
  const link = (url,text,cls) => {
    const a = el('a',text,cls)
    a.href = url
    return a
  }
  const button = (text,action) => {
    const b = el('button',text)
    b.type = 'button'
    b.dataset.action = action
    return b
  }
  const track = action => {
    if (typeof window.gtag === 'function') window.gtag('event','personal_home',{interaction:action})
  }
  let players = [], active = '', pending = ''
  const picked = () => window.ccFavorites?.chosen(players) || []
  const bar = el('div',null,'my-bar')
  const pick = button('☆ 관심 선수 선택','choose')
  const recent = button('최근 본 콘텐츠','history')
  const panel = el('div',null,'my-panel')
  panel.id = 'my-panel'
  for (const b of [pick,recent]) b.setAttribute('aria-controls',panel.id)
  const note = el('span','내 선수의 일정과 소식을 홈에서 만나보세요.','my-note')
  const news = el('div',null,'my-news')
  const status = el('p',null,'my-status')
  status.setAttribute('role','status')
  const schedule = link('/players/schedule/?player=saved','경기 일정 ↗','my-schedule')
  bar.append(pick,note,schedule,recent)
  root.append(bar,panel,status,news)
  root.hidden = false

  function headlines(saved) {
    news.replaceChildren()
    news.hidden = !saved.length
    if (!saved.length) return
    const stories = []
    for (const player of saved) {
      for (const n of player.news || []) {
        if (!n?.title || !/^\d{4}-\d{2}-\d{2}$/.test(n.date)) continue
        let url
        try { url = new URL(n.url) } catch { continue }
        if (url.protocol !== 'https:' || url.username || url.password) continue
        stories.push({...n,url,name:player.name})
      }
    }
    stories.sort((a,b) => b.date.localeCompare(a.date))
    const urls = new Set(), feed = el('div',null,'my-feed')
    const head = el('div',null,'my-heading')
    head.append(el('h2','관심 선수 소식'),link('/players/korean/?saved=1','기록·소식 전체 ↗'))
    news.append(head,feed)
    for (const story of stories) {
      if (urls.has(story.url.href)) continue
      urls.add(story.url.href)
      const a = link(story.url.href,null,'my-story')
      const external = story.url.origin !== location.origin
      if (external) { a.target = '_blank'; a.rel = 'noopener noreferrer' }
      a.append(el('b',story.name),el('span',story.title),el('small',story.date.slice(5).replace('-','.')+' · '+(story.source || story.url.hostname)+(external?' ↗':'')))
      feed.append(a)
      if (urls.size === 3) break
    }
    if (!urls.size) feed.append(el('p','새 소식을 확인하고 있어요.'))
  }
  function choose() {
    const intro = el('div',null,'my-heading')
    intro.append(el('h2','관심 선수 선택'),button('완료','close'))
    const group = el('div',null,'my-grid')
    panel.replaceChildren(intro,el('p','선수를 누르면 이 브라우저에 바로 저장돼요. 한 번 더 누르면 해제됩니다.'),group)
    if (!players.length || !window.ccFavorites?.toggle) {
      group.append(link('/players/korean/?edit=1','선수 페이지에서 선택하기 →'))
      return
    }
    for (const p of players.slice().sort((a,b) => a.name.localeCompare(b.name,'ko'))) {
      const b = button('','star')
      b.dataset.id = p.id
      const icon = el('i')
      icon.setAttribute('aria-hidden','true')
      b.append(icon,el('span',p.name))
      group.append(b)
    }
  }
  function favorites() {
    const saved = picked()
    pick.textContent = saved.length ? '★ 관심 선수 '+saved.length+'명' : '☆ 관심 선수 선택'
    note.textContent = saved.length ? saved.map(p => p.name).join(' · ') : '내 선수의 일정과 소식을 홈에서 만나보세요.'
    schedule.hidden = !saved.length
    const ids = new Set(saved.map(p => p.id))
    for (const b of panel.querySelectorAll('[data-id]')) {
      const on = ids.has(b.dataset.id)
      b.setAttribute('aria-pressed',String(on))
      b.firstChild.textContent = on ? '★' : '☆'
    }
    headlines(saved)
  }
  const labels = {players:'선수',teams:'구단',mag:'매거진',news:'경기 해설',tools:'도구'}
  function history() {
    const state = window.ccHistory?.read()
    const items = state?.items || []
    recent.textContent = '최근 본 콘텐츠'+(items.length?' '+items.length:'')
    if (active !== 'history') return
    const head = el('div',null,'my-heading')
    head.append(el('h2','최근 본 콘텐츠'),button('닫기','close'))
    panel.replaceChildren(head)
    if (!state) { panel.append(el('p','기록을 불러오지 못했어요.')); return }
    const list = el('div',null,'my-list')
    for (const item of items) {
      const row = el('div',null,'my-row')
      const category = item.path.split('/')[1]
      const resume = ['mag','news'].includes(category) && item.progress > 0 && item.progress < 98
      const a = link(item.path+(resume?'#continue-reading':''))
      a.append(el('small',labels[category]),el('span',item.title),el('b',resume?item.progress+'% 이어 읽기':'다시 보기 →'))
      const remove = button('×','remove')
      remove.dataset.path = item.path
      remove.setAttribute('aria-label',item.title+' 기록 지우기')
      row.append(a,remove)
      list.append(row)
    }
    const actions = el('div',null,'my-actions')
    if (pending) {
      actions.append(el('span',pending==='clear'?'목록을 모두 지울까요?':'기록을 끄면 목록도 지워져요.'),button('취소','cancel'),button(pending==='clear'?'모두 지우기':'끄고 지우기','confirm'))
    } else {
      if (items.length) actions.append(button('전체 삭제','clear'))
      actions.append(button(state.enabled?'기록 끄기':'기록 켜기','toggle'))
    }
    panel.append(el('p',state.enabled?'이 브라우저에서 최근 30일 동안 본 콘텐츠를 최대 6개까지 보관해요.':'이 브라우저의 기록 저장이 꺼져 있어요.'),list,actions)
    if (!items.length && state.enabled) list.append(el('p','아직 본 콘텐츠가 없어요. 선수, 구단, 도구, 기사 페이지를 열면 여기에 표시돼요.'))
  }
  function open(next) {
    active = active === next ? '' : next
    pending = ''
    status.textContent = ''
    panel.hidden = !active
    pick.setAttribute('aria-expanded',String(active==='choose'))
    recent.setAttribute('aria-expanded',String(active==='history'))
    panel.replaceChildren()
    if (active==='choose') { choose(); favorites() }
    history()
    if (active) track('open_'+active)
  }
  root.addEventListener('click',event => {
    const b = event.target.closest('button')
    if (!b) {
      if (event.target.closest('.my-story')) track('news_click')
      if (event.target.closest('.my-row a')) track('recent_click')
      return
    }
    const action = b.dataset.action
    if (action==='choose' || action==='history') return open(action)
    if (action==='close') {
      const trigger = active==='choose'?pick:recent
      open('')
      trigger.focus()
      return
    }
    if (action==='star') {
      const result = window.ccFavorites.toggle(b.dataset.id,'home')
      status.textContent = result===null?'저장할 수 없어요. 브라우저의 사이트 데이터 설정을 확인하세요.':
        b.lastChild.textContent+(result?' 선수를 해제했어요.':' 선수를 저장했어요.')
      return
    }
    if (action==='cancel' || action==='clear' || (action==='toggle' && window.ccHistory.read().items.length)) {
      pending = action==='cancel'?'':action
      history()
      panel.querySelector('.my-actions button')?.focus()
      return
    }
    const command = action==='confirm'?pending:action
    pending = ''
    const ok = window.ccHistory.change(command,b.dataset.path)
    status.textContent = ok?'최근 본 콘텐츠 설정을 반영했어요.':'기록을 변경할 수 없어요. 브라우저 설정을 확인하세요.'
    panel.querySelector('.my-actions button')?.focus()
  })
  root.addEventListener('keydown',e => {
    if (e.key==='Escape' && active) panel.querySelector('[data-action=close]')?.click()
  })
  document.addEventListener('cc-history',history)
  document.addEventListener('cc-home-players',e => {
    players = e.detail
    if (active==='choose') choose()
    favorites()
  })
  document.addEventListener('cc-favorites',favorites)
  open('')
  favorites()
})()
