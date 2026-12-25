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
        const visits=Number.isSafeInteger(entry.visits)&&entry.visits>0?entry.visits:1
        items.push({...(entry.path.startsWith('/tools/')?{visits}:{}),path:entry.path, title:entry.title.slice(0,100), time:entry.time,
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
        if (action === 'clear' || !state.enabled) {
          try { localStorage.removeItem('cc.brief103') } catch {}
          document.dispatchEvent(new Event('cc-brief-reset'))
          try { localStorage.removeItem('cc.news.read');localStorage.removeItem('cc.social.v1');localStorage.removeItem('cc.searchRecent.v1');localStorage.removeItem('cc.searchPlayers.v1');localStorage.removeItem('cc.visitDay40') } catch {}
        }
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
    const visits=path.startsWith('/tools/')?{visits:(prev?.visits||0)+1}:{}
    state.items = [{path,title,time,progress:last,...visits}, ...state.items.filter(x => x.path !== path)].slice(0,limit)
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

// The first tagged profile arrival opens a 30-day window on this browser.
// Count only the first later KST day. A pageview on launch day is not a return.
;(() => {
  'use strict'
  const key = 'cc.social.v1'
  const channels = ['youtube','instagram','naver_clip','naver_blog']
  const q = new URLSearchParams(location.search)
  const landing = /^\/links(?:\.html)?\/?$/.test(location.pathname)
  // YouTube's published channel link uses utm_content without utm_campaign.
  const tagged = q.get('utm_campaign')==='profile' ||
    (!q.has('utm_campaign') && q.get('utm_content')==='channel_profile')
  const channel = landing && q.get('utm_medium')==='social' && tagged &&
    channels.includes(q.get('utm_source')) ? q.get('utm_source') : ''
  const event = (name,source) => {
    if(typeof window.gtag==='function') window.gtag('event',name+'_'+source,{profile_channel:source})
  }
  function measure() {
    if (document.prerendering || document.hidden) return
    document.removeEventListener('visibilitychange',measure)
    document.removeEventListener('prerenderingchange',measure)
    if (channel) event('profile_entry',channel)
    try {
      if (JSON.parse(localStorage.getItem('cc.recent.v1'))?.enabled === false) {
        localStorage.removeItem(key)
        return
      }
      const today = Math.floor((Date.now()+32400000)/86400000)
      let first
      try { first = JSON.parse(localStorage.getItem(key)) } catch {}
      if (!channels.includes(first?.source) || !Number.isInteger(first.day) ||
          first.day > today || today - first.day > 30) {
        if (first) localStorage.removeItem(key)
        if (!channel) return
        localStorage.setItem(key,JSON.stringify({source:channel,day:today,returned:false}))
        event('profile_first',channel)
      } else if (first.day < today && !first.returned) {
        localStorage.setItem(key,JSON.stringify({source:first.source,day:first.day,returned:true}))
        event('profile_return',first.source)
      }
    } catch {}
  }
  document.addEventListener('visibilitychange',measure)
  document.addEventListener('prerenderingchange',measure)
  measure()
  if (landing && channel) {
    let counted = false
    document.addEventListener('click',e => {
      const a = e.target.closest('a[href]')
      if (counted || !a || a.origin!==location.origin || a.pathname===location.pathname) return
      counted = true
      event('profile_next',channel)
    },true)
  }
  if (/^\/(?:players|mag|news)\/[a-z0-9-]+\/(?:index\.html)?$/.test(location.pathname) &&
      !/^\/players\/(?:schedule|reviews|compare|korean)\//.test(location.pathname)) {
    const script = document.createElement('script')
    script.src = '/social-share.js?v=1'
    document.head.append(script)
  }
})()
