;(()=>{
 'use strict'
 const minute=60000
 const kst=ms=>new Date(ms+540*minute).toISOString().slice(0,16)
 const clock=t=>t.slice(5,10).replace('-','/')+' '+t.slice(11)
 const durations=Array.from({length:13},(_,i)=>240+30*i)
 const leads=[10,20,30,45,60]
 function plan(kick,sleep,lead){
  if(!Number.isFinite(kick)||!durations.includes(sleep)||!leads.includes(lead))return null
  const wake=kick-lead*minute
  return {bed:wake-sleep*minute,wake,kick}
 }
 const utc=t=>new Date(t).toISOString().slice(0,19).replace(/[-:]/g,'')+'Z'
 function calendar(id,times,now){
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Chukguchanggo//Rest//KO']
  for(const [key,label] of [['bed','취침'],['wake','기상']]){
   const time=times[key]
   if(time<=now)continue
   const msg='축구창고 '+label+' · '+clock(kst(times.kick))+' 경기'
   lines.push('BEGIN:VEVENT','UID:'+encodeURIComponent(id)+'-'+key+'@chukguchanggo.com',
    'DTSTAMP:'+utc(now),'DTSTART:'+utc(time),'DTEND:'+utc(time+5*minute),'SUMMARY:'+msg,
    'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:'+msg,'END:VALARM','END:VEVENT')
  }
  return lines.concat('END:VCALENDAR','').join('\r\n')
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={plan,calendar,kst};return}
 function make(tag,text){
  const n=document.createElement(tag)
  n.textContent=text
  return n
 }
 function open(game,kick){
  const dlg=document.createElement('dialog')
  dlg.className='sleep107'
  dlg.dataset.game=game.id
  dlg.dataset.time=game.t
  dlg.dataset.pair=game.title
  dlg.setAttribute('aria-labelledby','sleep-title')
  const h=make('h2','새벽 경기 수면 계산')
  h.id='sleep-title'
  const close=make('button','닫기')
  close.onclick=()=>dlg.close()
  const heading=make('header','')
  heading.append(h,close)
  dlg.append(heading,make('b',window.ccBroadcast.title(game.title)),make('p',clock(game.t)+' 킥오프 · 한국 시간'))
  const inputs=make('div','')
  let pref=[]
  try{pref=JSON.parse(localStorage.getItem('cc.sleep107'))||[]}catch{}
  function choice(text,values,format,current,fallback){
   const label=make('label',text),select=make('select','')
   for(const n of values)select.add(new Option(format(n),n))
   select.value=values.includes(current)?current:fallback
   label.append(select);inputs.append(label)
   return select
  }
  const duration=choice('수면 시간',durations,n=>Math.floor(n/60)+'시간'+(n%60?' 30분':''),pref[0],420)
  const prep=choice('기상 시점',leads,n=>'시작 '+n+'분 전',pref[1],30)
  const result=make('output',''),note=make('p',''),save=make('button','캘린더에 저장 (.ics)')
  save.className='save107'
  const calculate=()=>plan(kick,+duration.value,+prep.value)
  function draw(){
   const {bed,wake}=calculate(),now=Date.now()
   result.replaceChildren(...[['취침',bed],['기상',wake]].map(([label,t])=>{
    const box=make('span',label)
    box.append(make('strong',clock(kst(t))))
    return box
   }))
   note.textContent=now>=wake?'선택한 기상 시간이 지났어요.':now>=bed?'취침 시간이 지나 기상 일정만 저장됩니다.':'취침과 기상 일정을 함께 저장할 수 있어요.'
   save.disabled=now>=wake
  }
  inputs.onchange=()=>{
   try{localStorage.setItem('cc.sleep107',JSON.stringify([+duration.value,+prep.value]))}catch{}
   draw()
  }
  save.onclick=()=>{
   draw()
   if(save.disabled)return
   const file=new Blob([calendar(game.id,calculate(),Date.now())],{type:'text/calendar;charset=utf-8'})
   const a=make('a','')
   a.href=URL.createObjectURL(file);a.download='football-'+game.t.slice(0,10)+'.ics'
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  dlg.append(inputs,result,note,save,make('small','저장한 일정은 자동으로 바뀌지 않아요. 소리 알람은 휴대폰에서 따로 설정해 주세요.'))
  document.body.append(dlg)
  draw();dlg.showModal()
  const timer=setInterval(draw,30000)
  dlg.onclose=()=>{clearInterval(timer);dlg.remove()}
 }
 function button(game){
  const kick=window.ccBroadcast.kick(game.t)
  if(game.state||!(kick>Date.now())||Number(game.t.slice(11,13))>=10)return null
  const b=make('button','수면 계산')
  b.type='button';b.className='sleep-btn107'
  b.setAttribute('aria-label',game.title+' 수면 계산')
  b.onclick=()=>{if(kick>Date.now())open(game,kick)}
  return b
 }
 function check(data){
  const dlg=document.querySelector('dialog.sleep107[open]')
  if(!dlg)return
  const row=data.events[dlg.dataset.game]
  if(!row||row[4]||row[0]!==dlg.dataset.time||row[5]!==dlg.dataset.pair)dlg.close()
 }
 window.ccRest107={button,check}
})()
