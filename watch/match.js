// Shared by the viewing guide, match detail and cup detail.
;(()=>{
 'use strict'
 const tv=window.ccBroadcast,alerts=window.ccKickoff
 if(!tv)return
 function node(tag,text,cls){
  const el=document.createElement(tag)
  if(text)el.textContent=text
  if(cls)el.className=cls
  return el
 }
 function button(text,fn){
  const b=node('button',text)
  b.type='button';b.onclick=fn
  return b
 }
 function link(text,url){
  const a=node('a',text)
  a.href=url
  if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}
  return a
 }
 const lead=document.getElementById('tv-lead')
 const choice=lead&&alerts?.selector()
 if(choice)lead.append(node('strong','경기 알림'),choice,node('small','축구창고를 열어 둔 동안 알려드려요.'))
 function share(game,opener){
  const {t,league,info}=game,title=tv.title(game.title)
  const date=t.replace('T',' ')+' 한국시간',label=tv.description(info)
  const url=new URL(game.url,'https://chukguchanggo.com').href
  const text=[title,info.matchup,league+' · '+date,label].filter(Boolean).join('\n')
  const dialog=node('dialog',null,'broadcast-share')
  dialog.setAttribute('aria-label','경기 공유 미리보기')
  dialog.dataset.match=game.id
  const top=node('div',null,'broadcast-row'),card=node('div',null,'broadcast-preview')
  const close=()=>{dialog.remove();if(opener.isConnected)opener.focus({preventScroll:true})}
  dialog.onclose=close
  top.append(node('strong','경기 공유'),button('닫기',()=>dialog.close?dialog.close():close()))
  const [home,away]=title.split(' vs ')
  if(info.matchup)card.append(node('span',info.matchup))
  card.append(node('small',league+'  ·  축구창고'),node('b',title),node('strong',date),node('span',label))
  const field=node('input');field.readOnly=true;field.value=url
  field.setAttribute('aria-label','경기 링크')
  field.onclick=()=>field.select()
  const actions=node('div',null,'broadcast-row'),msg=node('p')
  msg.setAttribute('role','status')
  const copy=async(value,notice)=>{
   try{await navigator.clipboard.writeText(value);msg.textContent=notice}
   catch{field.focus();field.select();msg.textContent='선택된 링크를 길게 누르거나 복사해 주세요.'}
  }
  if(navigator.share)actions.append(button('공유하기',async()=>{
   try{await navigator.share({title:title+' | 축구창고',text,url})}
   catch(err){if(err.name!=='AbortError')msg.textContent='공유할 수 없어 링크를 복사해 주세요.'}
  }))
  actions.append(button('링크 복사',()=>copy(url,'링크를 복사했어요.')),button('일정과 링크 복사',()=>copy(text+'\n'+url,'일정과 링크를 복사했어요.')))
  dialog.append(top,card,field,actions,msg)
  window.ccCard40?.(dialog,{kind:'경기 일정',title:home,other:away,sub:league+'  ·  한국시간',big:t.slice(11),day:t.slice(0,10),line:label})
  document.body.append(dialog)
  if(dialog.showModal)dialog.showModal()
  else dialog.setAttribute('open','')
 }
 function paintAlert(b,a){
  const pressed=!!a
  b.setAttribute('aria-pressed',String(pressed))
  b.textContent=pressed?(a.lead||60)+'분 전 · 해제':'알림 받기'
  b.setAttribute('aria-label',b.dataset.pair+' '+b.textContent)
 }
 function sync(){
  if(!alerts)return
  const state=alerts.read()
  document.querySelectorAll('[data-alert-for]').forEach(b=>paintAlert(b,state[b.dataset.alertFor]))
 }
 function paintWatch(b){
  const saved=tv.subscriptions()
  const on=(b.dataset.watchIds||b.dataset.watchFor).split(' ').some(id=>Object.hasOwn(saved,id))
  b.setAttribute('aria-pressed',String(on))
  b.textContent=on?'편성 알림 해제':'편성 알림'
  b.setAttribute('aria-label',b.dataset.pair+' '+b.textContent)
 }
 function syncWatch(){document.querySelectorAll('[data-watch-for]').forEach(paintWatch)}
 addEventListener('storage',e=>{if(!e.key||e.key===tv.watchKey)syncWatch()})
 function actions(game,detail=false){
  const title=tv.title(game.title),row=node('div',null,'broadcast-actions')
  const msg=node('small',null,'broadcast-msg');msg.setAttribute('role','status')
  if(game.time>Date.now()){
   const clock=node('time',tv.countdown(game.time,Date.now()))
   clock.dataset.countTo=game.time
   clock.dateTime=game.t+':00+09:00'
   row.append(clock)
   if(alerts&&(!detail||!document.querySelector('#alarm34'))){
    const select=choice||alerts.selector()
    if(!choice)row.append(select)
    const b=button('',async()=>{
     if(game.time<=Date.now())return
     b.disabled=true
     try{
      const ok=await alerts.toggle(game.id,title,game.time,game.url,select.value)
      const active=alerts.read()[game.id]
      msg.textContent=!ok?'알림을 저장할 수 없어요.':active?'축구창고를 열어 두면 시작 '+active.lead+'분 전에 알려드려요.':'알림을 해제했어요.'
      sync()
     }finally{b.disabled=false}
    })
    b.dataset.alertFor=game.id;b.dataset.pair=title
    paintAlert(b,alerts.read()[game.id])
    row.append(b)
   }
   const watch=button('편성 알림',()=>{
    const ok=tv.toggleWatch(game)
    syncWatch()
    msg.textContent=!ok?'이 브라우저에 저장할 수 없어요.':watch.getAttribute('aria-pressed')==='true'?
     '이 화면을 열어 두면 편성 소식과 시청 링크를 알려드려요.':'편성 알림을 껐어요.'
   })
   watch.dataset.watchFor=game.id;watch.dataset.pair=title
   if(game.info.ids)watch.dataset.watchIds=game.info.ids.join(' ')
   paintWatch(watch);row.append(watch)
  }
  const send=button('공유',()=>share(game,send))
  send.setAttribute('aria-label',title+' 공유')
  row.append(send,msg)
  return row
 }
 // Once the countdown ends, keep watching and sharing in one action row.
 function compact(row){
  if(!row||row.querySelector('[data-count-to]'))return
  row.querySelector('.sleep-btn107')?.remove()
  const go=row.parentElement?.querySelector('.broadcast-go,.tv-go')
  if(go&&go.parentElement!==row)row.prepend(go)
  row.classList.add('broadcast-started')
 }
 function tick(){
  if(document.hidden)return
  for(const el of document.querySelectorAll('[data-count-to]')){
   const val=tv.countdown(+el.dataset.countTo,Date.now())
   if(!val){
    const row=el.parentElement
    row.querySelector('[data-alert-for]')?.remove()
    row.querySelector('[data-watch-for]')?.remove()
    row.querySelector('select')?.remove()
    row.querySelector('.broadcast-msg').textContent=''
    el.remove()
    compact(row)
   }else if(el.textContent!==val)el.firstChild.nodeValue=val
  }
 }
 function panel(hero,game,failed,retry,phase){
  const prev=document.getElementById('broadcast-panel')
  const done=phase==='post'
  const date=hero.dataset.kick?.slice(0,10)
  for(const fallback of document.querySelectorAll('#detail33 .record-tv'))fallback.hidden=!done
  if(done||(!game&&!failed&&!tv.valid(date))||
    (game&&phase!=='in'&&game.time<Date.now()-3*3600000&&!game.warning)){prev?.remove();return}
  // A fixture outside the guide can still identify the league's rights holder.
  const league=!game&&document.querySelector('#detail33 .record-tv[data-league]')?.textContent
  const sig=JSON.stringify([game,failed,date,league])
  if(prev?.dataset.sig===sig)return
  const box=node('section',null,'broadcast-panel')
  box.id='broadcast-panel';box.dataset.sig=sig
  box.setAttribute('aria-label','국내 중계와 경기 일정')
  const note=s=>box.append(node('small',s))
  if(failed||game?.saved||game?.partial){
   note(failed&&!game?'중계 정보를 불러오지 못했어요.':game?.partial?'일부 편성 정보를 불러오지 못했어요.':'저장된 편성이에요. 최신 정보는 플랫폼에서 확인하세요.')
   box.append(button('다시 확인',retry))
  }
  if(!game){
   if(league){
    box.append(node('strong',league))
    note('이 경기의 중계 편성은 아직 확인되지 않았어요.')
   }else if(!failed)box.append(node('strong','중계 미확인'))
   if(tv.valid(date))box.append(link('이날의 중계 →','/watch/?date='+date))
  }else{
   const {info,t,warning}=game
   const legacy=document.getElementById('alarm34')
   if(legacy)legacy.hidden=!!warning
   if(warning)document.querySelector('.broadcast-share')?.close?.()
   const top=node('div',null,'broadcast-row')
   const held=game.state&&hero.dataset.held165
   if(!held)top.append(node('strong',warning||tv.description(info)))
   if(!warning&&info.target){
    const go=link(tv.actionLabel(info),info.target)
    go.className='broadcast-go'
    go.dataset.target=info.direct?'fixture':info.channel?'channel':'provider'
    go.setAttribute('aria-label',tv.title(game.title)+' · '+info.name+' · '+tv.actionLabel(info).replace(' ↗',''))
    top.append(go)
   }
   if(top.childElementCount)box.append(top)
   if(!warning&&info.notice)note(info.notice)
   if(!warning&&info.type==='official'&&!info.access)note('요금 미확인')
   if(!warning&&info.channel)note('실시간 채널에서는 중계 시작 전까지 다른 프로그램이 나올 수 있어요.')
   if(!warning&&info.airtime&&info.airtime!==t)note('방송 시작 '+info.airtime.slice(5).replace('T',' '))
   const refs=node('div',null,'broadcast-row')
   if(!warning&&info.source&&(info.bulletin||info.source!==info.target))refs.append(link(tv.proof(info)+' ↗',info.bulletin||info.source))
   if(!game.state)refs.append(link('이날의 중계 →','/watch/?date='+t.slice(0,10)+(warning?'':'#tv-event-'+encodeURIComponent(game.id))))
   if(game.history?.length&&window.ccDates165){
    const log=node('details')
    log.className='schedule165'
    log.open=!!prev?.querySelector('details.schedule165[open]')
    log.append(node('summary','일정 변경 이력'))
    for(const [,before,from,after,to] of game.history.slice().reverse()){
     log.append(node('small',window.ccDates165.stamp(before,from)+' → '+window.ccDates165.stamp(after,to)))
    }
    box.append(log)
   }
   if(!warning){
    if(info.type==='league')note('대회 중계사로, 이 경기의 편성은 아직 확인되지 않았어요.')
    if(info.type==='guide')note('외부 편성 안내 기준입니다. 플랫폼에서 최종 일정을 확인하세요.')
    const controls=actions(game,true)
    box.append(controls)
    compact(controls)
   }
   if(refs.childElementCount){refs.classList.add('broadcast-refs');box.append(refs)}
   if(held&&!game.history?.length&&!box.textContent){prev?.remove();return}
  }
  if(prev)prev.replaceWith(box)
  else hero.after(box)
 }
 window.ccMatchTV={panel,actions,compact}
 setInterval(tick,1000)
 addEventListener('storage',e=>{if(!e.key||e.key==='cc.matchAlerts.v1')sync()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();sync()}})
})()
