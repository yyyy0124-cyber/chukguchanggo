// Attach controls to both the static list and the filtered results from overseas.js.
;(() => {
  const root = document.getElementById('results')
  const rank = document.getElementById('rank138')
  const rail = document.querySelector('details.extra112')
  const wide = matchMedia('(min-width: 1024px)')
  const saved = window.ccReturn66?.list
  if (saved?.rail && !wide.matches && rail) rail.open = true

  const expanded = {...saved?.expanded}
  window.ccReturn66?.bind(() => ({expanded, rail: rail?.open && !wide.matches}))
  let query = location.search

  function fold(list, key, selector, limit, label, unit) {
    const rows = [...list.querySelectorAll(selector)]
    if (rows.length <= limit) return
    const more = rows.slice(limit)
    list.id = key + '138'
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'more138'
    button.setAttribute('aria-controls', list.id)
    list.after(button)
    function update() {
      const open = !!expanded[key]
      button.setAttribute('aria-expanded', String(open))
      button.textContent = open ? label + ' 접기' : label + ' ' + more.length + unit + ' 더 보기'
      for (const row of more) row.classList.toggle('folded138', !open)
    }
    button.addEventListener('click', () => {
      expanded[key] = !expanded[key]
      update()
      // The button moves to the end of the expanded list. Keep the next row in reach.
      const target = expanded[key] ? more[0] : button
      target.focus({preventScroll: true})
      target.scrollIntoView({block: 'center', behavior: 'instant'})
    })
    update()
  }

  function jump(link, target) {
    link.addEventListener('click', event => {
      if (wide.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      target.tabIndex = -1
      target.focus({preventScroll: true})
      target.scrollIntoView({block: 'start', behavior: 'instant'})
    })
  }

  function enhance() {
    if (root.querySelector('.more138, .back138')) return
    if (query !== location.search) {
      query = location.search
      expanded.players = expanded.saved = expanded.news = false
    }
    const groups = [...root.querySelectorAll('.cards28')]
    groups.forEach((list, i) => {
      const pinned = i === 0 && groups.length > 1
      fold(list, pinned ? 'saved' : 'players', '.rank-row', 6, pinned ? '관심 선수' : '선수', '명')
    })
    const heading = root.querySelector('h2')
    const feed = heading?.nextElementSibling
    if (!feed?.querySelector('.story')) return
    fold(feed, 'news', '.story', 4, '소식', '건')
    heading.id = 'updates112'
    const toNews = root.querySelector('.rank-count a')
    if (toNews) jump(toNews, heading)
    const back = document.createElement('a')
    back.className = 'back138'
    back.href = '#rank138'
    back.textContent = '선수 순위 ↑'
    const title = document.createElement('div')
    title.className = 'title138'
    heading.before(title)
    title.append(heading, back)
    jump(back, rank)
  }

  enhance()
  document.addEventListener('cc-scope', enhance)
})()
