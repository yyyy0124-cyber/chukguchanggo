(() => {
'use strict'
function minutesReport(players) {
  const safe = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const records = []
  const seen = new Set()
  const date = s=>/^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s))
  for (const p of players) {
    const games = p?.form?.games
    if (!p?.name || !p.club || !/^(?:[a-z-]+|[0-9]+)$/.test(p.id) || seen.has(p.id) || !date(p.checked) ||
        !/^https:\/\/(www\.)?fotmob\.com\/(?:[a-zA-Z-]+\/)?players\//.test(p.form?.source) ||
        !Array.isArray(games) || games.length!==5 || !games.every((g,i)=>
          date(g?.date) && g.date<=p.checked && (!i||games[i-1].date>g.date) && g.opponent &&
          ['선발','교체','벤치','명단 제외','미출전','결장'].includes(g.status) &&
          Number.isInteger(g.minutes) && g.minutes>=0 && g.minutes<=150 &&
          (['교체','선발'].includes(g.status) || g.minutes===0))) continue
    if (p.latest && (p.latest.date!==games[0].date || p.latest.opponent!==games[0].opponent)) continue
    seen.add(p.id)
    const sum = list=>list.reduce((s,g)=>s+g.minutes,0)
    const starts = games.filter(g=>g.status==='선발').length
    const subs = games.filter(g=>g.status==='교체').length
    const total = sum(games), before = sum(games.slice(2))/3, after = sum(games.slice(0,2))/2
    records.push({p,games,starts,subs,total,before,after,delta:after-before})
  }
  const avg = n=>Number(n.toFixed(1)).toString()
  const signed = n=>(n>0?'+':n<0?'−':'')+avg(Math.abs(n))
  function row(r) {
    const {p,games,starts,subs,total,before,after,delta}=r
    const seq = games.slice().reverse()
    const bars = seq.map(g=>'<span class="cell '+(g.status==='선발'?'start':g.status==='교체'?'sub':'absent')+'"><i style="width:'+Math.min(100,g.minutes/90*100).toFixed(2)+'%"></i><b>'+g.minutes+'</b></span>').join('')
    const lines = seq.map(g=>'<li><time>'+safe(g.date.replaceAll('-','.'))+'</time><span>'+safe(g.opponent)+'<small>'+safe(g.competition)+'</small></span><strong>'+safe(g.status)+' · '+g.minutes+'분</strong></li>').join('')
    return '<details data-id="'+p.id+'"><summary><span class="who"><b>'+safe(p.name)+'</b><small>'+safe(p.club)+'</small></span><span class="minutes"><b>'+total+'분</b><small>선발 '+starts+' · 교체 '+subs+'</small></span><span class="bars" aria-label="경기별 출전 시간, 분">'+bars+'</span><span class="delta '+(delta>0?'up':'')+'"><b>'+signed(delta)+'분</b><small>'+avg(before)+' → '+avg(after)+'</small></span><span class="expand" aria-hidden="true">＋</span></summary>'+
      '<div class="body"><p>앞 3경기 평균 '+avg(before)+'분에서 최근 2경기 평균 '+avg(after)+'분으로 '+(delta===0?'같았습니다.':avg(Math.abs(delta))+'분 '+(delta>0?'늘었습니다.':'줄었습니다.'))+'</p><ol>'+lines+'</ol>'+
      '<div class="links"><a href="/players/'+(/^\d+$/.test(p.id)?'atlas/':'')+p.id+'/">'+safe(p.name)+' 기록 →</a><a href="/players/reviews/?player='+p.id+'">경기 리뷰 →</a><a href="'+safe(p.form.source)+'" target="_blank" rel="noopener noreferrer">풋몹 원자료 ↗</a></div><small>기록 확인 '+safe(p.checked)+'</small></div></details>'
  }
  const order = (a,b)=>b.total-a.total || a.p.name.localeCompare(b.p.name,'ko')
  const sorted = records.slice().sort(order)
  const allFive = records.filter(x=>x.starts===5).length
  const played = records.filter(x=>x.starts+x.subs===5).length
  const dates = records.map(x=>x.p.checked).sort()
  const range = dates[0]===dates.at(-1)?dates[0]:dates[0]+' ~ '+dates.at(-1)
  return {
    records,row,order,
    summary:'<div><span>분석 대상</span><b>'+records.length+'명</b></div><div><span>5경기 모두 출전</span><b>'+played+'명</b></div><div><span>5경기 모두 선발</span><b>'+allFive+'명</b></div>',
    checked:'자료 확인 '+range+' · 선수별 최근 소속팀 5경기',
    rows:sorted.map(row).join('')
  }
}
const $ = id=>document.getElementById(id)
let report
function draw(){
 if(!report)return
 const mode=$('sort').value, q=$('find').value.trim().replace(/\s/g,'').toLowerCase()
 const open=new Set([...document.querySelectorAll('#list details[open]')].map(d=>d.dataset.id))
 const rows=report.records.filter(({p})=>(p.name+p.club).toLowerCase().replace(/\s/g,'').includes(q))
 rows.sort((a,b)=>b[mode]-a[mode]||report.order(a,b))
 $('list').innerHTML=rows.map(report.row).join('')
 for(const d of $('list').children) d.open=open.has(d.dataset.id)
 $('status').textContent=rows.length ? rows.length+'명 · '+$('sort').selectedOptions[0].text : '일치하는 선수가 없습니다. 선수 이름이나 소속팀을 확인하세요.'
}
function update(players){
 const next=minutesReport(players)
 if(!next.records.length)throw Error()
 report=next
 $('figures').innerHTML=report.summary
 $('checked').textContent=report.checked
 $('note').textContent=report.records.length===players.length?'':'최근 5경기를 확인할 수 있는 선수만 집계했습니다.'
 draw()
}
const initial=JSON.parse($('snapshot').textContent)
update(initial)
$('filter').hidden=false
$('sort').addEventListener('change',draw)
$('find').addEventListener('input',draw)
$('clear').onclick=()=>{$('find').value='';$('sort').value='total';draw();$('find').focus()}
let last=0
async function refresh(){
 if(Date.now()-last<900000)return
 last=Date.now()
 try{
   const res=await fetch('/players/overseas.json',{cache:'no-cache',signal:AbortSignal.timeout(10000)})
   if(!res.ok)throw Error()
   update((await res.json()).players.concat(await window.ccExtraPlayers40()))
 }catch{$('note').textContent='최신 자료 연결이 지연돼 마지막으로 확인한 기록을 표시합니다.'}
}
refresh()
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
setInterval(()=>{if(!document.hidden)refresh()},900000)
})()
