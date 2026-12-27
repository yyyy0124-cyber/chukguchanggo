(()=>{
 'use strict'
 const leagues=[['47','프리미어리그'],['87','라리가'],['54','분데스리가'],['55','세리에 A'],['53','리그 1'],['42','챔피언스리그'],['73','유로파리그'],['130','MLS'],['9080','K리그 1'],['9116','K리그 2'],['223','J1리그']]
 const domestic=[['132','잉글랜드 FA컵'],['133','잉글랜드 리그컵'],['138','스페인 국왕컵'],['209','독일 DFB 포칼'],['141','코파 이탈리아'],['9551','코리아컵']]
 const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
 const offset=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
 const el=(tag,value,cls='')=>{
   const e=document.createElement(tag);e.className=cls
   if(value!=null)e.textContent=value
   return e
 }
 const ko=name=>({'Nicolas Jackson':'니콜라 잭슨','Thierno Barry':'티에르노 바리','Alysson Edward':'알리송 에드워드','Erling Haaland':'엘링 홀란','Patrik Schick':'파트리크 시크','Donyell Malen':'도니얼 말런','Estéban Lepaul':'에스테반 르폴','Yago Cariello':'야고','Ménder García':'멘데르 가르시아','Bryan Linssen':'브리안 린선','Léo Ceará':'레오 세아라'}[name]||window.ccKo44?.(name)||name)
 const mark=name=>{
   const icon=el('span',null,'mark47')
   if(window.ccMark?.match)icon.innerHTML=ccMark.match(name)
   icon.setAttribute('aria-hidden','true')
   return icon
 }
 const btn=(label,click,active)=>{
   const b=el('button',label);b.type='button';b.onclick=click
   if(active!=null)b.setAttribute('aria-pressed',active)
   return b
 }
 const cache={}
 const tasks=new Map()
 function load(file){
   if(!tasks.has(file))tasks.set(file,read(file).finally(()=>tasks.delete(file)))
   return tasks.get(file)
 }
 async function read(file){
   if(file==='teams/data41/domestic'&&window.ccCupBook)return cache[file]=await ccCupBook.load()
   if(file==='pulse/cups'&&window.ccCups48)return cache[file]=await window.ccCups48()
   if(cache[file])return cache[file]
   if(file==='teams/data41/season47/calendar'&&window.ccFan51?.calendar)return cache[file]=await window.ccFan51.calendar()
   const res=await fetch('/'+file+'.json',{cache:'no-cache',signal:AbortSignal.timeout(9000)})
   if(!res.ok)throw Error()
   return cache[file]=await res.json()
 }
 const hub=el('section');hub.id='hub47'
 let day=today(),league='',rank='47',metric=0,mode='',round=0
 function select(choice,action,all=false){
   const select=el('select');select.setAttribute('aria-label','대회 선택')
   if(all)select.add(new Option('전체 대회',''))
   for(const [v,name] of all?leagues.concat(domestic):leagues)select.add(new Option(name,v))
   select.value=choice;select.onchange=()=>action(select.value)
   return select
 }
 function calendar(data){
   const move=value=>{day=value;draw()}
   const picker=el('div',null,'picker47'),input=el('input')
   input.type='date';input.value=day;input.setAttribute('aria-label','경기 날짜')
   input.onchange=()=>{if(/^\d{4}-\d{2}-\d{2}$/.test(input.value)&&input.validity.valid)move(input.value)}
   const prev=btn('‹',()=>move(offset(day,-1))),next=btn('›',()=>move(offset(day,1)))
   prev.setAttribute('aria-label','이전 날짜');next.setAttribute('aria-label','다음 날짜')
   picker.append(prev,input,next)
   const bar=el('div',null,'bar47')
   for(const [i,text] of ['어제','오늘','내일'].entries())bar.append(btn(text,()=>move(offset(today(),i-1)),day===offset(today(),i-1)))
   bar.append(select(league,v=>{league=v;draw()},true))
   const content=el('div'),kst=el('small')
   kst.setAttribute('role','status')
   hub.replaceChildren(picker,bar,kst,content)
   const recent=window.ccDay?.shortlist(),updated=new Map(recent?[...recent.on,...recent.recent,...recent.next,...recent.waiting]:[])
   const shown=new Set()
   let count=0,upcoming=''
   for(const [id,title] of leagues){
     if(!data[id]||league&&league!==id)continue
     const {games,teams}=data[id],group=el('div')
     const cupRecords=new Map((cache['pulse/cups']?.[id]?.games||[]).map(g=>[g[5].split('#').pop(),g]))
     for(const [t,a,b,score,key] of games){
       const mid=String(key),pulse=window.ccPulse?.games?.[mid],r=updated.get(mid)
       const cup=cupRecords.get(mid)
       const start=r?.t||pulse?.[0]||cup?.[0]||t,date=start.slice(0,10)
       if(date>day&&(!upcoming||date<upcoming))upcoming=date
       if(day!==date||shown.has(mid))continue
       shown.add(mid)
       const row=el('a',null,'match47'),live=r&&window.ccDay.live(r)
       const final=pulse?.[3]?.length?pulse[3].join('–'):(cup?.[3]||score).replace(/\s*-\s*/,'–')
       const result=r?.state==='post'?r.score.join('–'):final||(live?r.score.join('–'):'')
       if(r&&pulse)row.href=ccDay.href(mid,r)
       else if(pulse||cup)row.href='/match/?game='+mid+(cup?'&cup='+id:'')
       else if(r)row.href='/match/?day='+mid
       else row.href='/match/?fixture='+mid
       const when=el('small',start.slice(11,16)+(row.target?' ↗':''))
       const center=el('b',result||'VS')
       row.dataset.kick=start;row.dataset.phase=live&&!final?'in':result?'post':'pre'
       if(live&&!final){when.textContent='진행 중';center.className='hot47'}
       else if(!result&&Date.parse(start+':00+09:00')<=Date.now())center.textContent='확인 중'
       const home=el('span',ko(teams[a])),away=el('span',ko(teams[b]))
       home.append(mark(teams[a]));away.prepend(mark(teams[b]))
       row.append(when,home,center,away);group.append(row);count++
     }
     if(group.childElementCount)content.append(el('h3',title+' · '+group.childElementCount),group)
   }
   for(const [id,title] of domestic){
     if(league&&league!==id)continue
     const d=cache['teams/data41/domestic']?.[id]
     if(!d)continue
     const group=el('div')
     for(const [t,a,b,score,mid] of d.games){
       const date=t.slice(0,10)
       if(date>day&&(!upcoming||date<upcoming))upcoming=date
       if(date!==day||shown.has(mid))continue
       shown.add(mid)
       const row=el('a',null,'match47'),home=el('span',ko(d.teams[a][0])),away=el('span',ko(d.teams[b][0]))
       row.href='/live/?cup='+id+'&match='+mid
       row.dataset.kick=t
       home.append(mark(d.teams[a][0]));away.prepend(mark(d.teams[b][0]))
       row.append(el('small',t.slice(11)||'미정'),home,el('b',score.replace('-','–')||'VS'),away)
       group.append(row);count++
     }
     if(group.childElementCount)content.append(el('h3',title+' · '+group.childElementCount),group)
   }
   kst.textContent=Number(day.slice(5,7))+'월 '+Number(day.slice(8))+'일 '+'일월화수목금토'[new Date(day).getUTCDay()]+'요일 · 한국시간 · '+count+'경기'
   if(!count){
     content.append(el('p','이 날짜에 등록된 경기가 없어요.'))
     if(upcoming)content.append(btn('다음 경기일 '+upcoming.slice(5).replace('-','.')+' →',()=>move(upcoming)))
   }
 }
 function leaders(data){
   const labels=['득점','도움','공격포인트','평점','무실점']
   const line=el('div',null,'bar47')
   labels.forEach((v,i)=>line.append(btn(v,()=>{metric=i;draw()},metric===i)))
   hub.replaceChildren(select(rank,v=>{rank=v;draw()}),line)
   if(!data[rank])return hub.append(el('p','해당 대회는 집계 중입니다.'))
   const {day,season,boards}=data[rank]
    if(rank==='130'&&!boards[metric]?.length){
     const more=el('a','MLS 일정 보기 →','full52')
     more.href='/competitions/130/'
     hub.append(el('p',season+' MLS '+labels[metric]+' 기록은 아직 없어요.'),more)
     return
    }
   hub.append(el('small',season+' · '+day+' 기준 · 공동 순위 포함 20위까지'))
   const full=el('a','리그별 통계센터 →','full52')
   full.href='/stats/?league='+rank+'&metric='+metric
   hub.append(full)
   if(!boards[metric])return hub.append(el('p','해당 기록은 집계 중입니다.'))
   const table=el('ol');table.setAttribute('aria-label',labels[metric]+' 순위')
   for(const [place,value,id,name,club] of boards[metric]){
     const row=el('li'),a=el('a'),who=el('span')
     a.href='https://www.fotmob.com/players/'+id;a.target='_blank';a.rel='noopener noreferrer'
     who.append(el('strong',window.ccPlayerName?.(name)||ko(name)),el('small',ko(club)))
     a.append(el('span',place),mark(club),who,el('b',(metric===3?Number(value).toFixed(2):value)+['골','도움','P','점','경기'][metric]))
     row.append(a);table.append(row)
   }
   hub.append(table)
 }
 async function draw(){
   const token=++round
   if(hub.hidden)return
   const file='teams/data41/season47/'+mode
   if(!cache[file])hub.replaceChildren(el('p','기록을 불러오는 중…'))
   try{
     const data=await load(file)
     if(token!==round)return
     if(mode==='calendar')calendar(data)
     else leaders(data)
   }catch{
     if(token===round)hub.replaceChildren(el('p','기록을 불러오지 못했어요.'),btn('다시 시도',draw))
   }
 }
 window.ccSeason47=key=>{
   if(!hub.isConnected)document.getElementById('games42').after(hub)
   mode=key;hub.hidden=!['calendar','leaders'].includes(key)
   if(key==='calendar'&&!cache['teams/data41/domestic'])load('teams/data41/domestic').then(()=>{if(mode==='calendar')draw()}).catch(()=>{})
   if(key==='calendar'&&!cache['pulse/cups'])load('pulse/cups').then(()=>{if(mode==='calendar')draw()}).catch(()=>{})
   draw()
 }
 let scores=''
 function sync(){
   if(mode!=='calendar'||document.hidden||!cache['teams/data41/season47/calendar'])return
   const data=window.ccDay?.shortlist()
   if(!data)return
   const id=JSON.stringify([...data.on,...data.recent,...data.waiting,...data.next].map(([k,r])=>[k,r.t,window.ccDay.status(r),r.score]))
   if(scores!==id&&!hub.contains(document.activeElement)){scores=id;draw()}
 }
 for(const event of ['cc-day','cc-live-tick'])document.addEventListener(event,sync)
 window.ccLineups?.ready?.then(()=>{if(mode==='calendar')draw()}).catch(()=>{})
})()
