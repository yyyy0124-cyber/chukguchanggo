// Read only verified game and career rows. A missing value never counts as zero.
;(()=>{
 'use strict'
 const validScore=s=>Array.isArray(s)&&s.length===2&&s.every(v=>Number.isInteger(v)&&v>=0)
 const tally=results=>['승','무','패'].map((label,i)=>results.filter(x=>x==='WDL'[i]).length+label).join(' ')
 const kickoff=g=>Date.parse(g.t+'+09:00')
 const shortTime=t=>t.slice(5,10).replace('-','.')+' '+t.slice(11,16)
 const compact=results=>tally(results).split(' ').filter(s=>!s.startsWith('0')).join(' ')
 const labels={'Casa Pia AC':'카사 피아','Greuther Fürth':'그로이터 퓌르트','Dynamo Dresden':'디나모 드레스덴','VfB Stuttgart II':'슈투트가르트 2군','Preston North End':'프레스턴 노스 엔드','Championship':'EFL 챔피언십','Liga Portugal':'포르투갈 프리메이라리가','2. Bundesliga':'독일 2부','3. Liga':'독일 3부','Süper Lig':'튀르키예 쉬페르리그','Conference League':'콘퍼런스리그','Hajduk Split':'하이두크 스플리트','Trabzonspor':'트라브존스포르','Taça de Portugal':'포르투갈컵','União de Leiria':'우니앙 레이리아','Galatasaray':'갈라타사라이','West Ham United':'웨스트햄','Burnley':'번리','Crystal Palace U21':'크리스털 팰리스 U21'}
 const ko=s=>Object.hasOwn(labels,s)?labels[s]:globalThis.ccKo44?.(s)||s
 function report(g,now=Date.now()){
  if(!g||g.source!=='FotMob'||g.names?.length!==2||!g.names.every(Boolean)||!Number.isFinite(kickoff(g)))return
  const [a,b]=g.names.map(ko), lines=[], kr=g.kr||[]
  if(g.state==='pre'&&kickoff(g)>now){
   const pairs=(g.h2h||[]).filter(validScore).slice(0,5)
   const form=g.form?.map(s=>[...s].filter(c=>'WDL'.includes(c)).slice(-5))
   if(pairs.length){
    const results=pairs.map(([x,y])=>x===y?'D':x>y?'W':'L')
    const wins=results.filter(x=>x==='W').length,loss=results.filter(x=>x==='L').length
    const leader=wins>loss?a:b
    const record=compact(wins>loss?results:results.map(v=>({W:'L',L:'W',D:'D'})[v]))
    lines.push(wins===loss?
     '최근 맞대결 '+pairs.length+'경기에서 '+(wins===0?'모두 비겼다.':'두 팀이 '+wins+'승씩 나눠 가졌다.'):
     '최근 맞대결 '+pairs.length+'경기에서 '+leader+' 우세 ('+record+').')
   }
   if(form?.length===2&&form.every(s=>s.length)){
    for(const [i,name] of [a,b].entries())lines.push(name+' 최근 '+form[i].length+'경기　'+compact(form[i]))
   }
   const names=kr.map(p=>p[2]+'('+p[3]+')')
   if(names.length)lines.push('한국 선수  '+names.join(', '))
   if(!lines.length)lines.push('한국시간 '+shortTime(g.t)+' 킥오프. 선발 명단은 발표 후 경기 상세에서 확인할 수 있어요.')
   return {kind:'프리뷰',lines}
  }
  if(g.state!=='post'||kickoff(g)>now||!validScore(g.score))return
  const [x,y]=g.score
  lines.push(x===y?(x?'두 팀은 '+x+'골씩 주고받았다.':'두 팀 모두 골문을 열지 못했다.'):
   (x>y?a:b)+'의 '+Math.max(x,y)+'–'+Math.min(x,y)+' 승리.')
  const pens=g.decision?.pens
  if(validScore(pens)&&pens[0]!==pens[1])lines.push('승부차기 '+pens.join('–')+' · '+(pens[0]>pens[1]?a:b)+' 승리')
  const goals=(g.events||[]).filter(e=>['득점','PK 득점','자책골'].includes(e[3])).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  if(g.complete&&!g.fastSource&&goals.length&&goals.every(e=>[0,1].includes(e[2])&&Number.isInteger(e[0])&&e[0]>=0&&Number.isInteger(e[1]??0)&&(e[1]??0)>=0)&&goals.length===x+y&&goals.filter(e=>e[2]===0).length===x){
   const first=goals[0],last=goals.at(-1)
   const moment=e=>e[0]+(e[1]?'+'+e[1]:'')+'분 '+ko(g.names[e[2]])
   if(x===y)lines.push(moment(first)+' 선제골, '+moment(last)+' 동점골.')
   else{
    const winSide=Number(y>x)
    let margin=0,winner,trailed=false
    for(const e of goals){
     margin+=e[2]===winSide?1:-1
     if(margin<0)trailed=true
     if(margin===1&&e[2]===winSide)winner=e
    }
    const lead=winner===last?'결승골':trailed?'역전골':'다시 앞선 골'
    lines.push(first===winner?moment(first)+(last===first?' 선제 결승골.':' 선제골.'):
     moment(first)+' 선제골, '+moment(winner)+' '+lead+'.')
   }
  }
  for(const [side,pid,name,,,role] of kr){
   const stats=['선발','교체 출전','출전'].includes(role)&&g.stats?.find(p=>p[0]===side&&p[1]===pid)
   const values=[role==='명단 대기'?'':role,stats?.[4]>0?stats[4]+'분':'',stats?.[8]>0?stats[8]+'골':'',stats?.[9]>0?stats[9]+'도움':'',stats?.[3]>0?'평점 '+stats[3]:''].filter(Boolean)
   if(values.length)lines.push(name+'  '+values.join(' · '))
  }
  return {kind:'리뷰',lines}
 }
 function seasons(rows){
  const ledger=new Map()
  for(const [label,club,...stats] of rows){
   const entry=ledger.get(label)||{clubs:[],values:[0,0,0]}
   entry.clubs.push(club)
   entry.values=entry.values.map((v,i)=>v!==null&&Number.isInteger(stats[i])&&stats[i]>=0?v+stats[i]:null)
   ledger.set(label,entry)
  }
  return ledger
 }
 function duels(club,opponent,games,archive){
  const byDay=new Map()
  for(const [id,[t,a,b,s]] of Object.entries(games)){
   if(!(club===a&&opponent===b||club===b&&opponent===a))continue
   const home=club===a
   for(const [day,first,x,y] of archive[id]?.h||[]){
    if(day>=t.slice(0,10)||byDay.has(day)||!validScore([x,y]))continue
    const atHome=first===home
    byDay.set(day,{day,atHome,score:atHome?[x,y]:[y,x]})
   }
   const day=t.slice(0,10)
   if(validScore(s))byDay.set(day,{day,id,atHome:home,score:home?s:s.slice().reverse()})
  }
  return [...byDay.values()].sort((a,b)=>b.day.localeCompare(a.day)).slice(0,5)
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={report,seasons,duels};return}

 const $=s=>document.querySelector(s)
 function node(tag,text,cls){
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(text)n.textContent=text
  return n
 }
 function link(title,url,cls){
  const a=node('a',title,cls)
  a.href=url
  if(a.origin!==location.origin){a.rel='noopener noreferrer';a.target='_blank'}
  return a
 }
 function panel(id,title){
  const section=node('section',null,'feature94')
  section.id=id
  section.append(node('h2',title))
  return section
 }
 function picker(title,choices,draw){
  const select=node('select')
  select.setAttribute('aria-label',title)
  for(const [key,name] of choices)select.add(new Option(name,key))
  select.onchange=()=>draw(select.value)
  return select
 }
 function switcher(title,items,draw,selected){
  const group=node('div',null,'switch94')
  group.setAttribute('role','group');group.setAttribute('aria-label',title)
  for(const [key,label] of items){
   const button=node('button',label)
   button.type='button'
   button.onclick=()=>{
    for(const b of group.children)b.setAttribute('aria-pressed',String(button===b))
    draw(key)
   }
   group.append(button)
  }
  const index=items.findIndex(([key])=>key===selected)
  group.children[Math.max(0,index)].click()
  return group
 }
 async function load(url){
  try{
   const r=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(8500)})
   if(r.ok)return await r.json()
  }catch{}
 }
 const matchUrl=id=>'/match/?day='+id
 function gameCard(id,g,r,full){
  const a=full?node('div'):link('',matchUrl(id),'nr-story')
  a.classList.add('notes94')
  const header=node('div',null,'by94')
  header.append(node('small',r.kind+'  /  '+ko(g.league||'축구')),node('time',shortTime(g.t)))
  const score=node('div',null,'pair94')
  score.append(node('strong',ko(g.names[0])),node('b',r.kind==='리뷰'?g.score.join(' – '):'VS'),node('strong',ko(g.names[1])))
  a.append(header)
  if(!full){a.append(score);a.dataset.published=g.t+'+09:00'}
  for(const line of r.lines)a.append(node('p',line))
  a.append(node('small','FotMob 경기 기록으로 자동 작성'+(full?'':'　경기 상세 보기 →')))
  return a
 }
 async function news(feed){
  const section=panel('match94','경기 수첩'),area=node('div',null,'games94')
  feed.after(section)
  const box=node('div')
  section.append(box,area)
  let selected='pre',all={},byState={}
  function draw(state){
   selected=state
   const list=byState[state]
   area.replaceChildren()
   if(!list.length){area.append(node('p','이 시간대에 확인된 경기가 없어요.'));return}
   const display=id=>{
    const game=all[id],r=report(game)
    if(r)card.replaceChildren(gameCard(id,game,r,false))
    else card.replaceChildren(link('경기 진행 상황 보기',matchUrl(id)))
   }
   const card=node('div')
   const select=picker('경기 선택',list.map(([id,g])=>[id,shortTime(g.t)+'　'+g.names.map(ko).join(' vs ')]),display)
   area.append(select,card);display(select.value)
  }
  function refresh(){
   const now=Date.now(),valid=Object.entries(all).filter(([id,g])=>/^\d+$/.test(id)&&g?.u?.endsWith('#'+id)&&Math.abs(kickoff(g)-now)<=3*86400000&&report(g,now))
   const options=[]
   for(const [state,label,dir] of [['pre','프리뷰',1],['post','리뷰',-1]]){
    byState[state]=valid.filter(([,g])=>g.state===state).sort(([,a],[,b])=>Number(!!b.kr?.length)-Number(!!a.kr?.length)||dir*(kickoff(a)-kickoff(b)))
    if(byState[state].length)options.push([state,label])
   }
   if(!options.length){section.hidden=true;return}
   section.hidden=false
   const prev=area.querySelector('select')?.value
   const chosen=selected
   box.replaceChildren(switcher('경기 수첩',options,draw,chosen))
   const select=area.querySelector('select')
   if(byState[selected].some(([id])=>id===prev)){select.value=prev;select.onchange()}
  }
  async function update(){
   const data=await load('/pulse/lineups.json')
   if(data)all=data
   refresh()
  }
  section.hidden=true
  await update()
  setInterval(()=>{if(!document.hidden&&!section.contains(document.activeElement))update()},300000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()})
 }
 function detail(){
  const hero=$('#detail33 .hero33'),id=hero?.dataset.matchId
  if(!id)return
  const game=window.ccDay?.record(id)
  const r=report(game)
  const old=$('#report94')
  if(!r||hero.dataset.kick!==game.t||hero.dataset.phase==='post'&&game.state==='pre'){old?.remove();return}
  const part=gameCard(id,game,r,true)
  if(old?.textContent===part.textContent)return
  part.id='report94'
  if(old)old.replaceWith(part)
  else hero.after(part)
 }
 function profilePath(id){return '/players/'+(/^\d+$/.test(id)?'atlas/':'')+id+'/'}
 const profileKey=host=>host.dataset.player||host.dataset.id
 const playerName=(index,key)=>index.find(x=>x.url===profilePath(key))?.title.split(' 경기 ')[0]
 async function media(host){
  const player=host.id!=='feed34'
  // Player video and blog links live in the shared media panel only.
  const [youtube,blog,{index,briefs}]=await Promise.all([player?null:load('/news/youtube.json'),player?null:load('/news/blog.json'),window.ccStories.published()])
  const key=player&&profileKey(host),name=player&&playerName(index,key)
  if(player&&!name)return
  const pid=player&&index.find(x=>x.url===profilePath(key))?.playerId
  const relevant=x=>!player||x.title.includes(name)||x.playerIds?.includes(String(pid||key))
  const groups=[]
  if(player){
   const articles=[...briefs,...index.filter(x=>x.kind==='mag')].filter(x=>relevant(x)||x.desc?.includes(name))
   groups.push(['해설',articles.map(x=>[x.url,x.title,x.date?.replaceAll('-','.')||'매거진'])])
  }
  for(const [type,label] of [['videos','롱폼'],['shorts','쇼츠']]){
   const items=(youtube?.channel==='UCrnWcWwlBUSvYra46zPqK_w'?youtube[type]||[]:[]).filter(x=>/^[\w-]{11}$/.test(x.id)&&relevant(x))
   groups.push([label,items.map(x=>['https://www.youtube.com/'+(type==='shorts'?'shorts/':'watch?v=')+x.id,x.title,x.duration||'쇼츠'])])
  }
  groups.push(['블로그',(blog||[]).filter(x=>/^https:\/\/blog\.naver\.com\/48975_\/\d+$/.test(x.url)&&Date.parse(x.published)<=Date.now()&&relevant(x))
   .map(x=>[x.url,x.title,x.published.slice(0,10).replaceAll('-','.')])])
  const ids=new Set(),titles=new Set()
  const available=groups.map(([label,items])=>[label,items.filter(([url,title])=>{
   const id=url.replace(/^https:\/\/www\.youtube\.com\/(shorts\/|watch\?v=)/,'')
   const key=title.normalize('NFKC').toLowerCase().replace(/축구창고|#(?:shorts|쇼츠)|[\s\p{P}\p{S}]/gu,'')
   if(!key||ids.has(id)||titles.has(key))return false
   ids.add(id);titles.add(key);return true
  })]).filter(([,items])=>items.length)
  if(!available.length)return
  const section=panel('media94',player?name+' 모아보기':'축구창고 채널'),list=node('div',null,'stories94')
  function draw(label){
   const items=available.find(g=>g[0]===label)[1]
   list.replaceChildren()
   let count=0
   const more=node('button','더 보기','more94')
   more.type='button'
   function append(){
    more.remove()
    for(const [url,title,meta] of items.slice(count,count+4)){
     const a=link('',url,'nr-story')
     a.append(node('strong',title),node('small',meta+(a.target?' ↗':'')))
     list.append(a)
    }
    count+=4
    if(count<items.length)list.append(more)
   }
   more.onclick=()=>{const i=list.children.length-1;append();list.children[i]?.focus()}
   append()
  }
  const tabs=switcher('콘텐츠 종류',available.map(([label])=>[label,label]),draw)
  if(available.length>1)section.append(tabs)
  else section.firstChild.textContent+=' · '+available[0][0]
  section.append(list)
  if(player){
   const anchor=host.id==='atlas34'?$('#career36'):host
   if(!anchor)return
   anchor.after(section)
   for(const a of host.closest('main').querySelectorAll('a.story64')){
    if(groups[0][1].some(([url])=>a.pathname===url))a.remove()
   }
  }else $('#match94').after(section)
 }
 const seasonLabel=s=>s.replace(/\/\d\d(\d\d)$/,'/$1')
 function graph(names,ledgers,column,limit){
  const wrap=node('div',null,'graph94')
  const labels=[...new Set(ledgers.flatMap(m=>[...m.keys()]))].sort().reverse().slice(0,limit)
  const max=Math.max(1,...ledgers.flatMap(m=>labels.map(label=>m.get(label)?.values[column]??0)))
  const legend=node('div',null,'legend94')
  for(const name of names)legend.append(node('span',name))
  wrap.append(legend)
  for(const label of labels){
   const row=node('div',null,'season94'),bars=node('div')
   row.append(node('b',seasonLabel(label)),bars)
   ledgers.forEach((ledger,i)=>{
    const entry=ledger.get(label),value=entry?.values[column]
    const line=node('div'),track=node('div'),bar=node('i')
    bar.style.width=((value||0)/max*100)+'%'
    track.append(bar)
    line.append(track,node('strong',value==null?'–':String(value)))
    const text=names[i]+' '+(entry?entry.clubs.map(ko).join(' · ')+' ':'')+(value??'기록 없음')
    line.setAttribute('aria-label',text);line.title=text
    bars.append(line)
   })
   wrap.append(row)
  }
  return wrap
 }
 async function career(host){
  const block=$('#career47'),key=profileKey(host)
  if(!block?.careers||$('#chart94'))return
  const data=block.careers,person=data[key]
  if(!person)return
  const {index}=await window.ccStories.published()
  const names=new Map(Object.keys(data).map(k=>[k,playerName(index,k)]).filter(([,name])=>name).sort((a,b)=>a[1].localeCompare(b[1],'ko')))
  if(!names.has(key)||$('#chart94'))return
  const section=panel('chart94','시즌별 기록'),area=node('div'),tools=node('div',null,'tools94')
  let column=0,other='',all=false
  const more=node('button','전 시즌 펼치기','more94')
  more.type='button';more.onclick=()=>{all=!all;draw()}
  const compare=link('최근 경기·90분당 기록 비교','/players/compare/?left='+key,'go94')
  const note=node('small',person.day.replaceAll('-','.')+' 기준 · 성인팀 대회 합산. 미제공 기록은 –로 표시해요.')
  function draw(){
   const keys=other?[key,other]:[key],ledgers=keys.map(k=>seasons(data[k].rows))
   area.replaceChildren(graph(keys.map(k=>names.get(k)),ledgers,column,all?Infinity:5))
   more.hidden=new Set(ledgers.flatMap(m=>[...m.keys()])).size<=5
   more.textContent=all?'최근 5시즌만 보기':'전 시즌 펼치기'
   more.setAttribute('aria-expanded',String(all))
   compare.href='/players/compare/?left='+key+(other?'&right='+other:'')
  }
  tools.append(switcher('기록 항목',[[0,'출전'],[1,'득점'],[2,'도움']],i=>{column=i;draw()}),
   picker('비교할 선수',[['','선수 비교'],...[...names].filter(([k])=>k!==key)],k=>{other=k;draw()}))
  section.append(tools,area,more,note,compare)
  block.before(section)
  block.querySelector('summary').textContent='시즌별 소속팀 기록 · 이적 이력'
  const history=node('details',null,'absence94')
  const summary=node('summary','부상·결장 이력')
  history.append(summary)
  section.append(history)
  const entries=await load('/pulse/history/absences94.json')
  if(!entries){history.append(node('p','결장 기록을 불러오지 못했어요.'));return}
  const rows=Object.entries(entries).filter(([mid,row])=>/^\d+$/.test(mid)&&row[person.id]).map(([mid,row])=>[mid,...row[person.id]]).sort((a,b)=>b[1].localeCompare(a[1]))
  for(const [mid,date,against,reason] of rows)history.append(link(date.replaceAll('-','.')+'  '+ko(against)+'전 · '+reason,matchUrl(mid)))
  history.append(node('p',rows.length?'FotMob 경기 명단에 사유가 표시된 경기만 모았어요.':'수집한 경기 명단에 부상이나 징계 등으로 결장했다고 표시된 기록이 없어요.'))
 }
 async function club(){
  const home=$('#club71-home .home71'),id=$('main[data-team]')?.dataset.team
  const games=window.ccPulse?.games,clubs=window.ccClubs30
  if(!home||!games||!clubs?.[id]||$('#duels94'))return
  const name=k=>ko(clubs[k].short||clubs[k].name)
  const rivals=new Set()
  const calendar=Object.values(games).filter(([,a,b])=>a===id||b===id).sort((a,b)=>a[0].localeCompare(b[0]))
  for(const [,a,b] of [...calendar.filter(g=>!g[3].length),...calendar.slice().reverse()]){
   const rival=a===id?b:a
   if(clubs[rival])rivals.add(rival)
  }
  if(!rivals.size)return
  const section=panel('duels94','상대 전적'),area=node('div')
  const code=clubs[id].code
  const archive=/^[a-z]{3}\.[12]$/.test(code)?await load('/match/'+code+'.json'):null
  if($('#duels94'))return
  const select=picker('상대 구단',[...rivals].map(k=>[k,name(k)]),draw)
  function draw(k){
   const list=duels(id,k,games,archive||{})
   area.replaceChildren()
   if(list.length){
    const results=list.map(({score:[a,b]})=>a>b?'W':a===b?'D':'L')
    const total=node('div',null,'total94')
    total.append(node('strong',name(id)+' 기준 '+tally(results)),node('small','최근 '+list.length+'경기'))
    area.append(total)
    const max=Math.max(1,...list.flatMap(g=>g.score))
    for(const {day,id:mid,score:[a,b],atHome} of list){
     const row=mid?link('', '/match/?game='+mid,'spResult'):node('div')
     row.classList.add('duel94')
     row.dataset.kick=day
     row.append(node('time',day.slice(2).replaceAll('-','.')),node('span',atHome?'홈':'원정'))
     const pair=node('b',a+' – '+b)
     for(const value of [a,b]){
      const bar=node('i')
      bar.style.setProperty('--portion',String(value/max))
      pair.append(bar)
     }
     row.append(pair,node('strong',a>b?'승':a===b?'무':'패'))
     area.append(row)
    }
    area.append(node('small','FotMob 경기 기록 · '+name(id)+' 득점을 왼쪽에 표시해요.'))
   }else area.append(node('p','두 팀의 지난 경기 기록이 없어요.'))
   area.append(link('시즌 기록 비교','/teams/?left='+id+'&right='+k+'#compare48','go94'))
  }
  section.append(select,area)
  home.after(section)
  draw(select.value)
 }
 const feed=$('#feed34'),player=$('#results[data-id]:not([data-id="korean"]),#atlas34[data-player]')
 if(feed)news(feed)
 if(player||feed)media(player||feed)
 if(player){
  document.addEventListener('cc-careers',()=>career(player),{once:true})
  career(player)
 }
 if($('#detail33')){
  for(const event of ['cc-day','cc-match-hero'])document.addEventListener(event,detail)
  window.ccLineups?.ready?.then(detail)
  setInterval(()=>{if(!document.hidden)detail()},30000)
  detail()
 }
 if($('main[data-team]')){
  document.addEventListener('cc-club-home',club,{once:true})
  club()
 }
})()
