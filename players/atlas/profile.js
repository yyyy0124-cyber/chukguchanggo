(async()=>{
 const host=document.querySelector('#career36'),key=host.parentNode.dataset.player
 const text=x=>String(x??'–').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const digits=x=>/^\d+$/.test(String(x))
 try{
  const d=await (await fetch('/players/atlas/pool.json',{cache:'no-cache'})).json(),p=d.players.find(i=>i.id===key)
  const f=p.profile,[apps,g,a,m]=p.stats
  const club=p.clubKo||p.club,link=p.slug?'/teams/'+encodeURIComponent(p.slug)+'/':'https://www.fotmob.com/teams/'+Number(f.team)+'/overview'
  const metrics=[['출전',apps],['선발',f.starts],...(f.pos==='GK'?[['무실점',f.shut],['실점',f.conceded]]:[['골',g],['도움',a]])]
  const bio=[{GK:'골키퍼',DF:'수비수',MF:'미드필더',FW:'공격수'}[f.pos],f.no?'등번호 '+f.no:'',f.height?f.height+'cm':'',({left:'왼발',right:'오른발',both:'양발'})[f.foot]].filter(Boolean)
  const next=!p.kr&&f.next&&Date.parse(f.next[0]+':00+09:00')>Date.now()&&digits(f.next[3])?'<h2>다음 경기</h2><a class="next36" href="https://www.fotmob.com/match/'+f.next[3]+'"><b>'+text(f.next[1])+' vs '+text(f.next[2])+'</b><small>'+text(f.next[0].replace('T',' '))+' 한국시간 · 경기 정보 ↗</small></a>':''
  const recent=p.recent.map(([date,r,score,min,goals,assists,id])=>{
   const [x,y]=score,rate=Number(f.ratings[id])
   return '<div class="appearance36"><b data-result="'+(x>y?'W':x===y?'D':'L')+'">'+(x>y?'승':x===y?'무':'패')+'</b><span><strong>'+text(r)+'</strong><small>'+text(date.slice(5).replace('-','.'))+' · '+text(min)+'분'+(goals?' · '+text(goals)+'골':'')+(assists?' · '+text(assists)+'도움':'')+'</small></span><b>'+score.map(text).join(' – ')+'</b><strong>'+(rate>0?rate.toFixed(1):'–')+'</strong></div>'
  }).join('')
  host.innerHTML='<h2><a href="'+link+'">'+text(club)+' '+(p.slug?'→':'↗')+'</a></h2><p>'+bio.map(text).join(' · ')+'</p><h2>시즌 기록</h2><small>'+(p.season?text(p.season.replace('2026/2027','2026/27'))+' · '+text(p.league)+' · '+text(m)+'분':'이번 시즌 기록 확인 중')+'</small><div class="metrics36">'+metrics.map(([l,v])=>'<span>'+l+'<b>'+text(v)+'</b></span>').join('')+'</div>'+next+(recent?'<h2>최근 출전</h2><small>소속팀 점수 먼저 · 오른쪽은 풋몹 평점</small>'+recent:'')+'<p>'+text(p.checked)+' 기준　<a href="https://www.fotmob.com/players/'+key+'">풋몹 기록 ↗</a></p>'
  if(p.kr){
   const more=(await window.ccExtraPlayers40()).find(a=>a.id===key)
   if(more){
    const section=document.createElement('section')
    const add=(label,href,body)=>{
     const n=document.createElement(href?'a':'h2')
     n.textContent=label
     if(href){n.href=href;n.className='next36';n.style.cssText='display:block;line-height:1.6;margin-bottom:8px;overflow-wrap:anywhere'
      const small=document.createElement('small');small.textContent=body;small.style.display='block';n.append(small)}
     section.append(n)
    }
    add('다음 경기 · 한국시간')
    if(!more.fixtures.length)add('확정 일정 대기','/players/schedule/?player='+key,'선수별 일정 보기 →')
    for(const f of more.fixtures){
     const name=f.broadcast?.name
     add(f.kickoff.slice(5,16).replace('T',' ')+' · '+f.opponent,'/players/schedule/?player='+key,f.competition+' · '+f.venue+' · '+(name?({official:'국내 중계',league:'리그 중계사',guide:'예상 중계'}[f.broadcast.type]||'중계 정보')+' '+name:'국내 중계 미확인'))
    }
    if(more.news.length)add('최근 소식')
    for(const n of more.news)add(n.title,n.url,n.date+' · '+n.source+' ↗')
    host.querySelector('.metrics36').after(section)
   }
   const nav=document.createElement('p'),a=document.createElement('a')
   a.href='/players/schedule/?player='+key
   a.textContent='경기 일정과 중계 →'
   const review=document.createElement('a')
   review.href='/players/reviews/?player='+key;review.textContent='최근 경기 리뷰 →'
   nav.append(a,document.createElement('br'),review);host.prepend(nav)
   const first=host.querySelector('.appearance36')
   if(first)first.id='last-game'
   const anchor=document.createElement('span');anchor.id='form';if(first)first.before(anchor);else host.append(anchor)
   document.dispatchEvent(new CustomEvent('cc-profile40',{detail:{name:p.name,club,season:p.season,apps,goals:g,assists:p.stats[2],minutes:m,checked:p.checked}}))
  }
 }catch{host.querySelector('p').textContent='선수 기록을 불러오지 못했습니다.'}
})()
