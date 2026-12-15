(()=>{
 'use strict'
 const main=document.querySelector('main[data-team]'),clubs=window.ccClubs30,follow=window.ccFollowing
 if(!main||!clubs||!follow)return
 const node=(tag,cls='',text)=>{
  const n=document.createElement(tag);n.className=cls
  if(text!=null)n.textContent=text
  return n
 }
 const link=(href,label,cls='')=>{
  const a=node('a',cls,label);a.href=href
  if(a.origin!==location.origin){a.target='_blank';a.rel='noopener noreferrer'}
  return a
 }
 const mark=name=>{
  const wrap=node('span','shield30')
  if(window.ccMark)wrap.innerHTML=(ccMark.match||ccMark)(name)
  return wrap
 }
 const id=main.dataset.team,hero=main.querySelector('.intro')
 if(id==='directory'){
  const cards=[...main.querySelectorAll('a[data-terms]')]
  for(const card of cards){
   const key=card.pathname.split('/')[2],c=clubs[key]
   if(!c)continue
   if(c.day)card.querySelector('span').textContent=c.rank[0]+'위 · '+c.rank[2]+'점'
   const wrap=node('div','club-tile30')
   card.before(wrap);wrap.append(card,follow.star(key,true));card.querySelector('b')?.prepend(mark(c.name))
  }
  const list=node('div','saved30')
  const render=()=>{
   list.replaceChildren();const saved=follow.chosen()
   list.hidden=!saved.length
   if(!list.hidden)list.append(node('strong','','관심 구단'),...saved.map(i=>link('/teams/'+i+'/',clubs[i].name)))
  }
  document.addEventListener('cc-clubs',render)
  hero.after(list);follow.update();return
 }
 const c=clubs[id]
 if(!c||!hero)return
 const moves={"schalke-04":"샬케 04","psg":"PSG","atletico":"아틀레티코 마드리드","besiktas":"베식타시","tottenham":"토트넘","juventus":"유벤투스","lafc":"LAFC","midtjylland":"미트윌란","bologna":"볼로냐","bayern-munich":"바이에른 뮌헨","leverkusen":"레버쿠젠"}
 if(Object.hasOwn(moves,id)){
  const panel=main.querySelector('.season33 .near33')||main.querySelector('.links')
  panel?.append(link('/transfer/?club='+encodeURIComponent(moves[id]),'영입 · 방출 →'))
 }
 const sign=mark(c.name)
 hero.querySelector('h1')?.prepend(sign)
 const line=node('div','club-head30'),record=node('div','club-record30')
 hero.append(record,line)
 const source=link(c.source,'','club-source30')
 line.append(follow.star(id),source);follow.update()
 function drawRank(values,day){
  const [rank,games,points,diff]=values
  const group=id==='lafc'?'MLS 서부':c.league
  source.textContent=group+' · '+day.replaceAll('-','.')+' 기준 ↗'
  record.replaceChildren()
  for(const [title,val] of [['순위',rank+'위'],['경기',games],['승점',points],['득실',diff>0?'+'+diff:diff]]){
   const stat=node('span','',title);stat.append(node('b','',val));record.append(stat)
  }
 }
 drawRank(c.rank,c.day||'2026-12-15')
 window.ccPulse?.club(main,id)
 // Accept a newer table only when it belongs to the same regular season and identifies the same club.
 if(c.uid&&id!=='lafc'&&!c.code.startsWith('kor.')){
  fetch('https://site.api.espn.com/apis/v2/sports/soccer/'+c.code+'/standings',{signal:AbortSignal.timeout(6000),credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.ok?r.json():null).then(d=>{
   if(d?.season?.year!==2026||d.children?.length!==1)return
   const row=d.children[0].standings.entries.find(x=>String(x.team.id)===c.uid)
   const v=['rank','gamesPlayed','points','pointDifferential'].map(k=>row?.stats.find(s=>s.name===k)?.value)
   if(!v.every(Number.isInteger)||v[0]<1||v[1]<=c.rank[1]||v[1]>50||v[2]>v[1]*3)return
   drawRank(v,new Date(Date.now()+32400000).toISOString().slice(0,10))
  }).catch(()=>{})
 }
 const board=main.querySelector('.board'),members=node('div','members30'),news=node('section','box club-news30')
 board.before(members);board.after(news);news.hidden=true
 let roster=window.ccTeamPlayers||[],photos
 function fill(){
  const players=roster.filter(p=>p.club===c.name&&/^[a-z-]+$/.test(p.id))
  members.replaceChildren()
  for(const p of players){
   const a=link('/players/'+p.id+'/','','profile30')
   const portrait=photos?.portrait(p.id)||node('span','pos30',p.pos)
   const stats=node('div')
   stats.append(node('b','',p.name),node('small','',p.season+' 정규리그 · '+(p.starts+p.subs)+'경기 '+p.goals+'골 '+p.assists+'도움'))
   a.append(portrait,stats,node('span','','↗'));members.append(a)
  }
  const seen=new Set(),stories=follow.stories(c,players)
  news.replaceChildren(node('h2','','관련 기사'))
  for(const n of stories){
   if(seen.has(n.url))continue
   seen.add(n.url)
   const a=link(n.url,'','club-story30')
   a.append(node('small','',n.date.replaceAll('-','.')+' · '+n.source),node('strong','',n.title+' ↗'))
   news.append(a)
   if(seen.size===4)break
  }
  news.hidden=!seen.size
 }
 document.addEventListener('cc-home-photos',e=>{photos=e.detail;fill()})
 document.addEventListener('cc-club-players',e=>{roster=e.detail;fill()})
 fill()
 for(const side of main.querySelectorAll('[data-side]')){
  const other=clubs[side.dataset.side]
  if(other)side.prepend(mark(other.name))
 }
 if(c.form&&board.querySelector('.convert')){
  const wrap=node('details','club-time30')
  board.before(wrap);wrap.append(node('summary','','공식 일정과 한국시간 변환'),board)
 }
 if(c.recent){
  const fixtures=node('section','box club-games30'),results=node('section','box club-games30')
  const base='https://www.theguardian.com/football/'+c.path+'/'
  const render=()=>{
   fixtures.replaceChildren(node('h2','','다음 리그 경기 · 한국시간'))
   for(const [when,against,venue] of follow.next(c,[])){
    const r=node('div','next30')
    r.append(node('time','',when.slice(0,10).replaceAll('-','.')),node('b','',when.slice(11,16)),node('strong','',against),node('small','',venue))
    fixtures.append(r)
   }
   if(fixtures.childElementCount===1)fixtures.append(node('p','','다음 경기는 리그 일정에서 확인해 주세요.'))
   fixtures.append(link(base+'fixtures','일정 출처 ↗'))
  }
  render();window.addEventListener('pageshow',render);document.addEventListener('visibilitychange',render)
  results.append(node('h2','','최근 리그 5경기'),node('small','','현지 날짜 · '+c.name+' 점수 먼저'))
  for(const [date,opp,score] of c.recent){
   const [a,b]=score.split('–').map(Number),result=a>b?'승':a<b?'패':'무'
   const r=node('div','score')
   r.append(node('time','',date.slice(5).replace('-','.')),node('div','',opp),node('b','',score),node('em',a>b?'win':a<b?'loss':'draw',result))
   results.append(r)
  }
  results.append(link(base+'results','2026.12.15 기준 · 결과 출처 ↗'))
  const group=node('div','pair30');group.append(fixtures,results);board.before(group)
  const detail=node('details','club-time30');board.before(detail)
  detail.append(node('summary','','공식 일정과 한국시간 변환'),board)
 }
})()
