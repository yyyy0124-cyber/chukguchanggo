// One local view over existing subscriptions. Each control edits only its own source.
;(()=>{
 'use strict'
 const root=document.getElementById('alerts128')
 if(!root)return
 const settings=window.ccNotify93,engine=window.ccAlerts93,kick=window.ccKickoff,tv=window.ccBroadcast
 const items=root.querySelector('.alertsList128'),status=root.querySelector('[role=status]'),add=root.querySelector('[data-add-players]')
 const node=(tag,content,cls)=>{const n=document.createElement(tag);if(content)n.textContent=content;if(cls)n.className=cls;return n}
 const button=(title,label,fn)=>{
  const n=node('button',title)
  n.type='button';n.setAttribute('aria-label',label+' '+title);n.onclick=fn
  return n
 }
 const stamp=ms=>new Date(ms+32400000).toISOString().slice(5,16).replace('-','.').replace('T',' ')
 const title=(label,sub)=>{
  const n=node('div',null,'alertText128')
  n.append(node('strong',label))
  if(sub)n.append(node('small',sub))
  return n
 }
 let catalog={},last='',pending
 function names(){
  if(pending)return
  pending=fetch('/player-photos/catalog.json').then(r=>r.json()).then(data=>{
   catalog=data
   draw(true)
  }).catch(()=>{pending=null})
 }
 function draw(force=false){
  const now=Date.now()
  const {games={},players=[],prefs,playerSince}=settings?.settings()||{}
  const gamesList=Object.entries(games).filter(([id,g])=>/^\d+$/.test(id)&&engine.validGame(g)&&now-engine.clock(g.t)<=86400000)
  const starts=Object.entries(kick?.read()||{}).filter(([,x])=>Number.isFinite(x?.kick)&&(x.suspended||now-x.kick<86400000)&&!x.done)
  const broadcasts=Object.entries(tv?.subscriptions()||{}).filter(([,x])=>x?.pair&&tv.kick(x.t)+10800000>now)
  const paused=players.filter(k=>window.ccMatchPicks?.players?.[k]===null)
  const snapshot=JSON.stringify([gamesList,players,paused,prefs,playerSince,starts,broadcasts])
  if(!force&&last===snapshot)return
  last=snapshot
  const count=players.length+gamesList.length+starts.length+broadcasts.length
  root.querySelector('.alertsCount128').textContent=count+'건'
  add.textContent=players.length?'선수 추가·편집':'선수 알림 설정'
  root.querySelector('.alertsNote128').textContent=count?'이 브라우저에 저장돼요. 경기와 선수 알림은 홈·경기센터·오늘의 해외파를 열어 두면 받을 수 있어요.':'관심 선수를 골라 경기 시작과 출전 소식을 받아 보세요.'
  const focus=items.contains(document.activeElement)?document.activeElement.closest('[data-alert-item]')?.dataset.alertItem:null
  items.replaceChildren()
  function group(label,n){
   const block=node('div',null,'alertGroup128')
   block.append(node('h3',label+' '+n+(label==='선수'?'명':'건')))
   items.append(block)
   return (key,info,...controls)=>{
    const row=node('div',null,'alertRow128')
    row.dataset.alertItem=key
    row.append(info,...controls);block.append(row)
   }
  }
  if(players.length){
   if(!Object.keys(catalog).length)names()
   const row=group('선수',players.length)
   for(const id of players){
    const name=catalog[id]?.name||id
    const info=title(name,(paused.includes(id)?'소속팀 미정 · 구단 경기 알림 일시 중지 · ':'')+stamp(playerSince+30*86400000)+'까지')
    const link=node('a',name)
    link.href='/players/'+(/^\d+$/.test(id)?'atlas/':'')+encodeURIComponent(id)+'/'
    info.firstChild.replaceChildren(link)
    row('p'+id,info,button('관리',name,()=>settings.openPlayer(id,name)))
   }
  }
  if(gamesList.length){
   const row=group('경기 소식',gamesList.length)
   for(const [id,g] of gamesList.sort((a,b)=>a[1].t.localeCompare(b[1].t))){
    const name=g.names.join(' vs ')
    row('g'+id,title(name,stamp(engine.clock(g.t))+' · 한국시간'),button('관리',name,()=>settings.open(id,g)))
   }
  }
  function done(ok,text){
   status.textContent=ok?text:'저장할 수 없어요. 이 브라우저의 사이트 데이터 설정을 확인해 주세요.'
   draw()
  }
  if(starts.length){
   const row=group('시작 전 알림',starts.length)
   for(const [id,x] of starts.sort((a,b)=>a[1].kick-b[1].kick)){
    const lead=kick.selector(x.lead||60)
    lead.disabled=!!(x.suspended||x.start||x.kick<=now||x.sent===x.kick)
    lead.setAttribute('aria-label',x.title+' 시작 전 알림 시간')
    lead.onchange=()=>{
     const list=kick.read()
     if(!list[id])return draw()
     list[id].lead=+lead.value
     const ok=kick.write(list)
     if(ok)kick.tick()
     else lead.value=x.lead||60
     done(ok,'시작 전 알림 시간을 변경했어요.')
    }
    row('s'+id,title(x.title,x.suspended?'일정 확인 중':stamp(x.kick)+(x.start||x.kick<=now?' · 시작 시각 경과':x.sent===x.kick?' · 발송 완료':'')),lead,
     button('해제',x.title+' 시작 전 알림',()=>{
      const list=kick.read()
      delete list[id]
      done(kick.write(list),'시작 전 알림을 해제했어요.')
     }))
   }
  }
  if(broadcasts.length){
   const row=group('중계 편성',broadcasts.length)
   for(const [id,g] of broadcasts.sort((a,b)=>a[1].t.localeCompare(b[1].t))){
    row('b'+id,title(g.pair,stamp(tv.kick(g.t))+' · 한국시간'),button('해제',g.pair+' 편성 알림',()=>{
     if(!Object.hasOwn(tv.subscriptions(),id))return draw()
     done(tv.toggleWatch({id}),'편성 알림을 해제했어요.')
    }))
   }
  }
  if(focus){
   const next=[...items.querySelectorAll('[data-alert-item]')].find(r=>r.dataset.alertItem===focus)
   ;(next?.querySelector('select,button')||add).focus({preventScroll:true})
  }
 }
 if(settings){
  add.onclick=()=>settings.open(null)
  add.disabled=false
 }else status.textContent='선수 알림을 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.'
 document.addEventListener('cc-alerts128',()=>{status.textContent='알림 설정을 저장했어요.';draw()})
 document.addEventListener('cc-kickoffs128',()=>draw())
 document.addEventListener('cc-plan145',()=>draw())
 window.addEventListener('storage',e=>{if(!e.key||['cc.events93','cc.matchAlerts.v1',tv?.watchKey].includes(e.key))draw()})
 window.addEventListener('pageshow',()=>draw())
 setInterval(()=>{if(!document.hidden)draw()},60000)
 draw()
})()
