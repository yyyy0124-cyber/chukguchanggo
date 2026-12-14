(() => {
  'use strict'
  const key = 'cc.recent.v1'
  const limit = 6, ttl = 30 * 86400000
  const valid = path => typeof path === 'string' && /^\/(players|teams|tools|mag|news)\/[a-z0-9-]+\/$/.test(path)
  function read() {
    let value
    try { value = JSON.parse(localStorage.getItem(key)) } catch {}
    const enabled = value?.enabled !== false
    const seen = new Set()
    const items = []
    if (enabled && Array.isArray(value?.items)) {
      for (const entry of value.items) {
        if (!valid(entry?.path) || seen.has(entry.path) || typeof entry.title !== 'string' ||
            !Number.isFinite(entry.time) || entry.time > Date.now() || Date.now() - entry.time >= ttl) continue
        items.push({path:entry.path, title:entry.title.slice(0,100), time:entry.time,
          progress:Number.isInteger(entry.progress) && entry.progress > 0 && entry.progress <= 100 ? entry.progress : 0})
        seen.add(entry.path)
        if (items.length === limit) break
      }
    }
    return {enabled,items}
  }
  function save(state) {
    try {
      localStorage.setItem(key, JSON.stringify(state))
      return true
    } catch { return false }
  }
  if (document.getElementById('my-home')) {
    const refresh = () => document.dispatchEvent(new Event('cc-history'))
    window.ccHistory = {
      read,
      change(action,path) {
        const state = read()
        if (action === 'toggle') state.enabled = !state.enabled
        if (action === 'toggle' || action === 'clear') state.items = []
        else if (action === 'remove') state.items = state.items.filter(x => x.path !== path)
        else return false
        if (!save(state)) return false
        refresh()
        return true
      }
    }
    const prune = () => {
      try {
        const state = read()
        const previous = JSON.parse(localStorage.getItem(key))
        if (Array.isArray(previous?.items) && previous.items.length > state.items.length) save(state)
      } catch {}
      refresh()
    }
    window.addEventListener('storage',e => { if (!e.key || e.key === key) refresh() })
    window.addEventListener('pageshow',prune)
    document.addEventListener('visibilitychange',() => { if (!document.hidden) prune() })
    return
  }
  const path = location.pathname.replace(/index\.html$/, '')
  if (!valid(path) || document.prerendering) {
    if (document.prerendering) document.addEventListener('prerenderingchange',visit,{once:true})
    else return
  }
  const article = /^\/(mag|news)\//.test(path)
  let recorded = false, timer, last = 0, time = 0
  function range() { return Math.max(0, document.documentElement.scrollHeight - innerHeight) }
  function visit() {
    if (document.hidden || recorded || !valid(path)) return
    recorded = true
    const state = read()
    if (!state.enabled) return
    const prev = state.items.find(x => x.path === path)
    const resume = article && location.hash === '#continue-reading' && prev?.progress > 0 && prev.progress < 98
    last = resume ? prev.progress : 0
    time = Date.now()
    const title = document.title.split('|')[0].trim().slice(0,100)
    state.items = [{path,title,time,progress:last}, ...state.items.filter(x => x.path !== path)].slice(0,limit)
    if (!save(state)) return
    if (resume) {
      const restore = () => requestAnimationFrame(() => {
        if (scrollY < 10) window.scrollTo(0,range() * prev.progress / 100)
      })
      if (document.readyState === 'complete') restore()
      else window.addEventListener('load',restore,{once:true})
    }
  }
  function rememberPosition() {
    clearTimeout(timer)
    if (!article || !recorded || !time || range() < 100) return
    const progress = Math.min(100,Math.max(0,Math.round(scrollY / range() * 100)))
    if (progress === last) return
    const state = read()
    const item = state.items.find(x => x.path === path && x.time === time)
    if (!item) return
    item.progress = last = progress
    save(state)
  }
  if (article) window.addEventListener('scroll',() => {
    clearTimeout(timer)
    timer = setTimeout(rememberPosition,350)
  },{passive:true})
  window.addEventListener('pagehide',rememberPosition)
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) rememberPosition()
    else visit()
  })
  window.addEventListener('pageshow',e => { if (e.persisted) recorded = false; visit() })
  if (!document.prerendering) visit()
})()
