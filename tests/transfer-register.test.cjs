const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const {validate,currentReports}=require('../transfer/market33.js')
const current=require('../transfer/records.json'),feed=require('../transfer-news.js')
const now=Date.parse('2026-12-16T13:00:00+09:00')
const move={name:'홍길동',src:'토트넘',to:'아스널',type:'임대',url:'https://www.tottenhamhotspur.com/news/fixture',day:'2026-12-15',fee:'금액 미확인',details:'시즌 임대'}
const story={name:'홍길동',src:'토트넘',to:'아스널',day:'2026-12-14',stage:'협상 보도',url:'https://www.skysports.com/news/test',site:'스카이스포츠',details:'협상 중'}
const example={version:1,checked:'2026-12-16T12:00+09:00',deals:[move],reports:[story]}
test('Live register has valid unique deals, sources and existing club and player pages',()=>{
 assert.ok(validate(current))
 for(const x of current.deals){
  for(const key of [x.srcId,x.toId])if(key)assert.ok(fs.existsSync('teams/'+key+'/index.html'),key)
  if(x.player)assert.ok(fs.existsSync('players/'+x.player+'/index.html'),x.player)
 }
})
test('Do not promote a news link, accept mismatched renewals or trust invalid dates and paths',()=>{
 assert.ok(validate(example,now))
 for(const change of [{url:story.url},{type:'협상 보도'},{type:'재계약'},{day:'2026-02-30'},{day:'2026-12-17'},{url:'javascript:bad'},{player:'../foo'}]){
  assert.equal(validate({...example,deals:[{...move,...change}]},now),false)
 }
 assert.equal(validate({...example,deals:[move,move]},now),false)
 assert.equal(validate({...example,deals:[{...move,type:'재계약',src:move.to}]},now),true)
})
test('A deal closes the associated report and rumours expire at the seventh Korean midnight',()=>{
 assert.deepEqual(currentReports(example,now),[])
 const open={...example,deals:[]}
 assert.equal(currentReports(open,Date.parse('2026-12-20T23:59:59+09:00')).length,1)
 assert.equal(currentReports(open,Date.parse('2026-12-21T00:00:00+09:00')).length,0)
})
test('New market headlines supersede duplicates, retain reports and exclude removed, stale or unrelated links',()=>{
 const item=(i,t,d=now)=>['transfer','',t,'https://example.org/story/'+i,'매체','market',d]
 const {wire,deny}=feed.extract({rows:[item(1,'토트넘 이강인 영입설',now-1234),item(2,'토트넘 이강인 영입설'),[...item(3,'황희찬 임대 이적'),{miss:2}],item(4,'프로배구 선수 영입 확정'),item(5,'레알 마드리드 선수 영입 확정',now-8*86400000)]})
 assert.ok(deny.has('https://example.org/story/3'))
 assert.deepEqual(feed.select(wire,now).map(x=>x.l),['https://example.org/story/2'])
})
const {won,topFees,priorSteps,leagueOf}=require('../transfer/market33.js')
test('Convert monetary units but rank only disclosed base fees, using one dated ECB snapshot',()=>{
 const fx={date:'2026-12-15',KRW:1400,GBP:0.8}
 assert.equal(won('1,400만 유로',fx),19600000000)
 assert.equal(won('임대료 50만 파운드',fx),875000000)
 assert.equal(won('1.2억 파운드',fx),210000000000)
 for(const s of ['금액 미확인','옵션 100만 유로','최대 1억 유로','1,2만 유로'])assert.equal(won(s,fx),null)
 assert.equal(won('200만 유로'),null)
 const sale={...move,type:'완전 이적',fee:'500만 유로'}
 const rows=[move,sale,{...move,fee:'임대료 1억 유로'},{...sale,fee:'계약 해지금 1억 유로'},{...sale,fee:'450만 파운드'}]
 assert.deepEqual(topFees(rows,fx).map(r=>r.x.fee),['450만 파운드','500만 유로'])
 assert.equal(topFees(Array(15).fill(sale),fx).length,10)
 assert.ok(validate({...example,rates:fx},now))
 for(const x of [{date:'2026-12-17'},{KRW:0},{GBP:-1}])assert.equal(validate({...example,rates:{...fx,...x}},now),false)
})
test('Keep historical steps attached to one transfer, separate from live reports',()=>{
 const step={...story,stage:'협상',announced:move.day}
 const data={...example,history:[step]}
 assert.ok(validate(data,now))
 assert.deepEqual(priorSteps(data,move),[step])
 assert.deepEqual(currentReports(data,now),[])
 for(const change of [{day:'2026-12-16'},{stage:'공식 발표'},{url:'javascript:bad'},{src:'첼시'},{announced:'2026-12-14'}]){
  assert.equal(validate({...data,history:[{...step,...change}]},now),false)
  if(change.src||change.announced)assert.deepEqual(priorSteps(data,{...move,src:change.src||move.src,day:change.announced||move.day}),[])
 }
 assert.equal(validate({...data,history:[step,step]},now),false)
 assert.deepEqual(['kor.2','kor.1','eng.1','eng.2',undefined].map(leagueOf),['kor','kor','eng.1','other','other'])
})
const {budgets,period}=require('../transfer/market33.js')
test('Transfer periods span the year boundary and distinguish roundups from dated moves',()=>{
 assert.equal(period({day:'2026-12-16'}),'2026/27 겨울')
 assert.equal(period({day:'2027-01-01'}),'2026/27 겨울')
 assert.equal(period({season:'2026 겨울'}),'2025/26 겨울')
 assert.equal(period({season:'2026 여름'}),'2026/27 여름')
 assert.equal(period({day:'2026-07-15'}),'2026/27 여름')
})
test('Club sums are balanced across the register and exclude loans, conditions and unknown amounts',()=>{
 const fx={KRW:1400,GBP:0.8}
 const buy={...move,type:'완전 이적',fee:'100만 유로',details:'추가 옵션 150만 유로'}
 const sell={...buy,src:buy.to,to:'리버풀',fee:'40만 파운드'}
 const rows=[buy,sell,move,{...move,fee:'임대료 1억 유로'},{...buy,fee:'금액 미확인'},{...buy,fee:'계약 해지금 200만 유로'}]
 assert.deepEqual(budgets(rows,fx,(x,side)=>x[side]===buy.to),[{club:buy.to,spent:1400000000,received:700000000,net:700000000,count:2}])
 assert.equal(budgets(rows,fx).reduce((sum,r)=>sum+r.net,0),0)
 assert.deepEqual(budgets(rows,null),[])
})
test('Recent news uses publication timestamps only, and a source label never verifies a transfer',()=>{
 assert.equal(feed.recent({d:now-86400000},now),false)
 assert.equal(feed.recent({d:now-86399999},now),true)
 assert.equal(feed.recent({d:now+1},now),false)
 assert.equal(feed.recent({day:'2026-12-16',d:now-1},now),false)
 assert.equal(feed.pressTier('Sky Sports'),'주요 매체')
 assert.equal(feed.pressTier('BBC 팬 커뮤니티'),'일반 보도')
 assert.equal(feed.pressTier('구단 공식 발표'),'일반 보도')
})

const {mergeRegister,timeline,estimate,searchIndex,normalize,windowStatus,winter}=require('../transfer/market33.js')
const archive=require('../transfer/archive.json')
const combined=mergeRegister(current,archive)
test('The official archive augments the current register without double counting or leaking estimates',()=>{
 assert.ok(validate(archive)&&validate(combined))
 assert.ok(combined.deals.length>=500)
 for(const x of archive.deals){
  for(const key of [x.srcId,x.toId])if(key)assert.ok(fs.existsSync('teams/'+key+'/index.html'),key)
  if(x.player)assert.ok(fs.existsSync('players/'+x.player+'/index.html'),x.player)
 }
 const updated={...archive.deals[0],details:'갱신'}
 const folded=mergeRegister({...current,deals:[updated]},archive)
 assert.equal(folded.deals.length,archive.deals.length)
 assert.equal(folded.deals[0],updated)
 const row=combined.deals.find(x=>estimate(combined,x))
 assert.ok(row)
 assert.deepEqual(budgets([row],current.rates),[])
 assert.ok(!estimate(combined,{...row,fee:'100만 유로'}))
 assert.equal(validate({...archive,estimates:[{...archive.estimates[0],url:'javascript:alert(1)'}]}),false)
})
test('Player paths use profile IDs and searches include accents, initials and popular abbreviations',()=>{
 const son=combined.deals.find(x=>x.player==='son-heung-min')
 const rows=timeline([...combined.deals,{...son,player:'other'}],son)
 assert.deepEqual(rows.slice(0,3).map(x=>x.toId),['leverkusen','tottenham','lafc'])
 const idx=searchIndex({...son,toId:'man-utd',latin:'Jesús'}, {})
 for(const term of ['ㅅㅎㅁ','손 흥민','Son','맨유','jesus'])assert.ok(idx.includes(normalize(term)),term)
})
test('Countdown uses the local day and exact deadline when published',()=>{
 const e=winter.find(w=>w.code==='eng.1')
 assert.equal(windowStatus(e,Date.parse('2027-01-01T08:59+09:00')),'개장 D−1')
 assert.equal(windowStatus(e,Date.parse('2027-01-01T09:00+09:00')),'개장일')
 assert.equal(windowStatus(e,Date.parse('2027-02-02T07:59+09:00')),'오늘 마감')
 assert.equal(windowStatus(e,Date.parse('2027-02-02T08:00+09:00')),'마감')
 assert.equal(windowStatus({}),'일정 확인 중')
})
const {unpackSeasons,level}=require('../transfer/market33.js')
const seasonFile=require('../transfer/seasons.json')
const seasons=unpackSeasons(seasonFile)
test('Seasonal source references resolve to reviewed official pages and merge only once',()=>{
 assert.ok(validate(seasons))
 const merged=mergeRegister(combined,seasons)
 assert.ok(validate(merged)&&merged.deals.length>=1000)
 assert.equal(mergeRegister(merged,seasons).deals.length,merged.deals.length)
 assert.deepEqual(merged.estimates,archive.estimates)
 for(const x of seasons.deals){
  assert.match(new URL(x.url).hostname,/^www\.(bundesliga|laliga|liverpoolfc)\.com$/)
  assert.match(x.name,/[가-힣]/)
  for(const key of [x.srcId,x.toId])if(key)assert.ok(fs.existsSync('teams/'+key+'/index.html'),key)
  if(x.player)assert.ok(fs.existsSync('players/'+x.player+'/index.html'))
 }
 assert.throws(()=>unpackSeasons({...seasonFile,sources:[]}))
})
test('Only confirmed progress steps carry an agreement marker and reports stay separate',()=>{
 const wirtz=current.deals.find(x=>x.name==='플로리안 비르츠')
 assert.deepEqual(priorSteps(current,wirtz).map(x=>x.stage),['관심','협상','합의'])
 const agreement={...story,agreement:true}
 assert.equal(level(agreement),'합의')
 assert.ok(!validate({...example,reports:[{...agreement,stage:'이적설'}]},now))
 assert.ok(!validate({...example,deals:[{...move,agreement:true}]},now))
 assert.equal(feed.headlineStage('아스널, 공격수 영입 이적료 합의 완료'),'합의 보도')
 for(const title of ['첼시 이적 합의설','첼시 이적료 합의 임박','이적료 합의 불발','토트넘 영입 개인 합의'])assert.notEqual(feed.headlineStage(title),'합의 보도')
})
test('Priority affects fresh followed headlines only and keeps both groups chronological',()=>{
 const headlines=[{t:'서울',d:now-1},{t:'포항',d:now-2},{t:'포항',d:now-86400000}]
 assert.deepEqual(feed.prioritize(headlines,t=>t==='포항',now),[headlines[1],headlines[0],headlines[2]])
 assert.equal(feed.prioritize(headlines,null,now),headlines)
})

test('Transfer alerts only announce new reports after the initial load',()=>{
 const item=(id,t,d=now)=>({l:'https://example.org/'+id,t,d})
 const old=item('a','첼시 영입 협상 시작',now-120000)
 const next=item('b','리버풀 미드필더 이적 협상 중')
 const rows=[next,old,item('c','첼시 영입 협상 시작'),item('a?utm_medium=news','첼시 공격수 영입 협상 시작'),item('d','맨유 이적설',now-180000),item('e','아스널 영입설',now+1000)]
 assert.deepEqual(feed.arrivals(null,rows,now),[])
 assert.deepEqual(feed.arrivals([old],rows,now),[next])
 assert.deepEqual(feed.arrivals([old,next],rows,now),[])
 assert.deepEqual(feed.arrivals([old],[{...next,day:'2026-12-16'}],now),[])
 assert.deepEqual(feed.arrivals([old],[next],now+86400000),[])
 assert.deepEqual(feed.arrivals([old],[{...next,d:old.d}],now).map(x=>x.l),[next.l])
})
test('Relative time respects timestamp precision and Korea time',()=>{
 assert.equal(feed.age({d:now},now),'방금')
 assert.equal(feed.age({d:now-3599999},now),'59분 전')
 assert.equal(feed.age({d:now-3600000},now),'1시간 전')
 assert.equal(feed.age({d:now-86400000},now),'12.15 13:00')
 assert.equal(feed.age({d:now,day:'2026-12-16'},now),'2026.12.16')
})

const {marketLookup}=require('../transfer/market33.js')
test('Shared market search resolves player and club aliases without broadening a club filter',()=>{
 const rows=[
  {...move,player:'kim-min-jae',name:'김민재',src:'나폴리',to:'바이에른 뮌헨',toId:'bayern-munich'},
  {...story,reporter:'김기자',src:'맨체스터 유나이티드',srcId:'man-utd',to:'레알 마드리드',toId:'real-madrid'},
  {...move,src:'아스널',srcId:'arsenal',to:'토트넘',toId:'tottenham'}
 ]
 const lookup=marketLookup(rows)
 for(const q of ['김 민재','ㄱㅁㅈ','Kim Min-jae','Min Jae Kim','뮌헨','Bayern Munich']){
  const find=lookup.query(q)
  assert.ok(find.record(searchIndex(rows[0],{})),q)
  assert.ok(find.headline('뮌헨, 김민재와 재계약 협상'),q)
  assert.ok(!find.headline('토트넘과 임대 협상'))
 }
 for(const q of ['맨유','Man Utd','Manchester United','MUFC','맨체스터 유나이티드']){
  const find=lookup.query(q)
  assert.ok(find.headline('맨유의 영입'),q)
  assert.ok(find.record(searchIndex(rows[1],{})))
  assert.ok(!find.headline('맨체스터 시티의 영입'))
 }
 const team=lookup.query('김민재','바이에른 뮌헨')
 assert.ok(team.headline('김민재, 뮌헨 이적'))
 assert.ok(!team.headline('김민재의 이적설'))
 assert.ok(!team.headline('뮌헨, 이적 협상'))
 assert.ok(!lookup.query('','레알 마드리드').headline('레알 소시에다드의 영입 발표'))
 assert.ok(lookup.query('아스날').headline('아스널 영입 확정'))
 assert.ok(lookup.query('연합뉴스').headline('여름 이적시장','연합뉴스'))
 assert.deepEqual(lookup.suggest('ㄱㅁㅈ'),[{label:'김민재',kind:'선수'}])
 assert.equal(lookup.suggest('기자')[0].kind,'기자')
 assert.deepEqual(lookup.suggest(''),[])
})

const {liveRoutes,playerHref,targetsHref,playerView,clubBoard}=require('../transfer/market33.js')
const query8=href=>Object.fromEntries(new URL(href,'https://chukguchanggo.com').searchParams)
test('Player links recover their own record across live reports and all archive seasons',()=>{
 const data=mergeRegister(combined,seasons),at=Date.parse(current.checked)
 for(const row of [...data.deals,...liveRoutes(data,at)]){
  const detail=playerView(data,query8(playerHref(row)),at)
  assert.ok(detail?.records?.concat(detail.reports).includes(row),row.name+' '+row.src)
 }
 for(const path of ['player/index.html','targets/index.html','detail8.js','detail8.css'])assert.ok(fs.existsSync('transfer/'+path))
})
test('Different players with the same name require selection without a shared club or identifier',()=>{
 const other={...move,src:'첼시',to:'리버풀'}
 const data={...example,deals:[move,other],reports:[]}
 assert.equal(playerView(data,{name:move.name},now).choices.length,2)
 assert.deepEqual(playerView(data,query8(playerHref(other)),now).records,[other])
 assert.equal(playerView(data,{id:'missing'},now),null)
 const known={...move,player:'foo'}
 assert.deepEqual(playerView({...data,deals:[known,other]},query8(playerHref(known)),now).records,[known])
})
test('Club board counts multiple destinations only once per player, retains latest stage and excludes closed routes',()=>{
 const next={...story,to:'첼시',stage:'이적설'},old={...story,stage:'이적설'},renew={...story,to:story.src}
 const data={...example,reports:[old,story,next,renew]}
 assert.deepEqual(liveRoutes(data,now),[next])
 const open={...data,deals:[]},routes=liveRoutes(open,now)
 assert.deepEqual(routes,[story,next])
 assert.equal(clubBoard(routes).people,1)
 assert.equal(clubBoard(routes).entries.length,2)
 assert.deepEqual(clubBoard(routes,query8(targetsHref(next.to)).club,'관심').filtered,[next])
 assert.deepEqual(clubBoard(routes,'첼시','협상').filtered,[])
 assert.deepEqual(playerView(open,query8(playerHref(story)),now).reports,routes)
 assert.deepEqual(liveRoutes(open,Date.parse('2026-12-21T00:00:00+09:00')),[])
})
