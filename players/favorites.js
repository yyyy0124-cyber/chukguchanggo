(() => {
  'use strict'
  const key = 'cc.favoritePlayers.v1'
  const atlas='cc.favoriteAtlas.v1'
  try {
    const saved=JSON.parse(localStorage.getItem(atlas)||'[]')
    const eligible=new Set(["1232390","1328820","433677","1440103","1107251","1149438","1109166","253836","949673","1341538","1085809"])
    if(Array.isArray(saved)&&saved.some(id=>!eligible.has(id)))localStorage.setItem(atlas,JSON.stringify(saved.filter(id=>eligible.has(id))))
  }catch{}
  function read() {
    try {
      const base=JSON.parse(localStorage.getItem(key)||'[]'),more=JSON.parse(localStorage.getItem(atlas)||'[]')
      const ids=[...(Array.isArray(base)?base:[]),...(Array.isArray(more)?more:[])]
      if (Array.isArray(ids)) return new Set(ids.filter(id => typeof id === 'string' && /^(?:[a-z-]+|[0-9]+)$/.test(id)))
    } catch {}
    return new Set()
  }
  let ids = read()
  const chosen = players => players.filter(p => ids.has(p.id))
  const notify = () => document.dispatchEvent(new Event('cc-favorites'))
  function sync() {
    const next = read()
    if (ids.size === next.size && [...next].every(id => ids.has(id))) return
    ids = next
    notify()
  }
  window.addEventListener('storage', event => { if (!event.key || event.key === key || event.key===atlas) sync() })
  window.addEventListener('pageshow', sync)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync() })
  function toggle(id,placement) {
    if (!/^(?:[a-z-]+|[0-9]+)$/.test(id)) return null
    const next = read()
    const remove = next.has(id)
    if (remove) next.delete(id)
    else next.add(id)
    try {
      const numeric=/^\d+$/.test(id)
      localStorage.setItem(numeric?atlas:key,JSON.stringify([...next].filter(x=>/^\d+$/.test(x)===numeric)))
    } catch {
      return null
    }
    ids = next
    notify()
    if (typeof window.gtag === 'function') window.gtag('event','favorite_player_change',{action:remove?'remove':'add',placement})
    return remove
  }
  function styles(){
    if(document.querySelector('link[href^="/pulse/focus93.css"]'))return
    const l=document.createElement('link')
    l.rel='stylesheet';l.href='/pulse/focus93.css?v=152'
    l.onerror=()=>l.remove();document.head.append(l)
  }
  function script(name,ready){
    if(window[ready])return Promise.resolve()
    return new Promise((resolve,reject)=>{
      const loaded=document.querySelector('script[src^="/pulse/'+name+'.js"]')
      const s=loaded||document.createElement('script')
      s.addEventListener('load',()=>window[ready]?resolve():reject(),{once:true})
      s.addEventListener('error',()=>{s.remove();reject()},{once:true})
      if(!loaded){s.src='/pulse/'+name+'.js?v=152';document.head.append(s)}
    })
  }
  async function loadAlerts(){
    styles()
    await script('alerts93','ccAlerts93')
    await script('notify93','ccNotify93')
  }
  function paintAlert(b){
    let enabled=false
    try{
      const saved=JSON.parse(localStorage.getItem('cc.events93'))
      enabled=!!(saved?.players?.includes(b.dataset.alertPlayer)&&Date.now()-saved.playerSince<30*86400000)
    }catch{}
    b.textContent=enabled?'선수 알림 켜짐':'선수 알림 설정'
    b.setAttribute('aria-pressed',String(enabled))
    b.setAttribute('aria-label',b.dataset.name+' '+b.textContent)
  }
  function alertChoice(id,name){
    styles()
    const b=document.createElement('button')
    b.type='button';b.dataset.alertPlayer=id;b.dataset.name=name
    b.setAttribute('aria-haspopup','dialog')
    paintAlert(b)
    b.onclick=async()=>{
      b.disabled=true
      try{
        await loadAlerts()
        b.disabled=false
        window.ccNotify93.openPlayer(id,name)
      }catch{
        b.disabled=false
        b.textContent='다시 시도'
        b.setAttribute('aria-label','알림 설정을 불러오지 못했어요. 다시 시도')
      }
    }
    return b
  }
  function paintAlerts(){
    document.querySelectorAll('[data-alert-player]').forEach(paintAlert)
  }
  document.addEventListener('cc-alerts128',paintAlerts)
  addEventListener('storage',e=>{if(!e.key||e.key==='cc.events93')paintAlerts()})
  addEventListener('pageshow',paintAlerts)
  window.ccFavorites = {chosen,toggle,alertChoice,loadAlerts}

  const atlasProfile=document.querySelector('#atlas34[data-player]')
  const root = atlasProfile||document.querySelector('#results[data-id]')
  if (!root) return
  const profileId=atlasProfile?root.dataset.player:root.dataset.id
  const hub = profileId === 'korean'
  const canAlert = p => !['out_of_contract','pending'].includes(p.registration?.status)
  const bar = document.createElement('section')
  bar.className = 'cc-fav'
  bar.setAttribute('aria-label', '관심 선수')
  let players = [], buttons = []
  const status = document.createElement('div')
  status.className = 'cc-fav-status'
  status.setAttribute('role', 'status')

  function update() {
    if (!buttons.length) return
    const count = chosen(players).length
    for (const b of buttons) {
      const active = ids.has(b.dataset.savePlayer)
      b.setAttribute('aria-pressed', String(active))
      b.querySelector('i').textContent = active ? '★' : '☆'
      if (!hub) b.querySelector('span').textContent = active ? '관심 선수 해제' : '관심 선수 추가'
    }
    const label = bar.querySelector('summary')
    if (label) label.textContent = count ? '관심 선수 편집 · '+count+'명' : '☆ 관심 선수 선택'
    const toSaved = bar.querySelector('[data-saved-link]')
    toSaved.hidden = !count
    const only = bar.querySelector('[data-saved-only]')
    if (only) {
      only.hidden = !count
      only.setAttribute('aria-pressed', String(count > 0 && new URLSearchParams(location.search).get('saved') === '1'))
    }
  }
  function build(ps) {
    players = ps
    const list = hub ? ps.slice().sort((a,b) => a.name.localeCompare(b.name, 'ko')) : ps.filter(p => p.id === profileId)
    if (!list.length) return
    const open = bar.querySelector('details')?.open
    bar.innerHTML = hub ?
      '<div class="cc-fav-actions"><button type="button" data-saved-only>관심 선수만 보기</button><a data-saved-link href="/players/today/?mine=1">관심 경기 일정 →</a></div><details><summary></summary><p>이 브라우저에 자동 저장돼요. 홈에서 선택한 선수의 일정과 소식을 먼저 볼 수 있어요.</p><div class="cc-fav-grid"></div></details>' :
      '<div class="cc-fav-actions"><a data-saved-link href="/players/korean/?saved=1">관심 선수 모아보기 →</a></div>'
    const group = bar.querySelector(hub ? '.cc-fav-grid' : '.cc-fav-actions')
    buttons = list.map(p => {
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.savePlayer = p.id
      b.innerHTML = '<i aria-hidden="true"></i><span></span>'
      b.querySelector('span').textContent = p.name
      if (hub) group.append(b)
      else { b.setAttribute('aria-label', p.name+' 관심 선수'); group.prepend(b) }
      return b
    })
    if (hub) {
      const panel = bar.querySelector('details')
      panel.open = !!open || new URLSearchParams(location.search).get('edit') === '1'
      bar.prepend(panel)
      document.querySelector('.rank-tools').before(bar)
    } else {
      if(canAlert(list[0]))buttons[0].after(alertChoice(profileId,list[0].name))
      root.querySelector(atlasProfile?'.cc-title':'.hero').after(bar)
    }
    status.textContent = ''
    bar.append(status)
    update()
  }
  bar.addEventListener('click', e => {
    const b = e.target.closest('button[data-save-player]')
    if (!b) return
    const p = players.find(x => x.id === b.dataset.savePlayer)
    if (!p) return
    const remove = toggle(p.id,hub?'rank':'profile')
    if (remove === null) {
      status.textContent = '저장하지 못했어요. 브라우저의 사이트 데이터 설정을 확인해 주세요.'
      return
    }
    const message = p.name + (remove ? ' 선수를 해제했어요.' : ' 선수를 이 브라우저에 저장했어요.')
    status.textContent = message
    if(hub&&!remove&&canAlert(p))status.append(alertChoice(p.id,p.name))
    if(remove&&bar.querySelector('[data-alert-player][aria-pressed=true]'))status.append(' 선수 알림은 따로 해제할 수 있어요.')
  })
  if(atlasProfile)document.addEventListener('cc-profile40',e=>build([{id:profileId,name:e.detail.name,registration:e.detail.registration}]))
  else document.addEventListener('cc-players', e => build(e.detail))
  document.addEventListener('cc-favorites', () => {status.textContent = ''; update()})
  document.addEventListener('cc-scope', update)
})()
