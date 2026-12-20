const {test}=require('node:test')
const assert=require('node:assert/strict')
const {digest}=require('../insights/brief103.js')
const {remaining,difficulty,scenarios}=require('../insights/competitions103.js')
const {catalog}=require('../insights/videos103.js')
const now=Date.parse('2026-12-20T08:00:00+09:00')
const fixtures={
  11:{state:'post',t:'2026-12-19T23:00',finishedAt:'2026-12-20T01:02+09:00',names:['서울','원정'],c:'kor.1',score:[1,0],complete:true,
      kr:[[0,'1','선수','서울','atlas/123','선발']],stats:[[0,'1','선수',7.2,90,0,0,0,1,0]]},
  12:{state:'pre',t:'2026-12-20T21:00',names:['아스널','맨유'],a:'arsenal',b:'man-utd',c:'eng.1'},
  13:{state:'pre',t:'2026-12-21T03:30',names:['아스널','맨유'],a:'arsenal',b:'man-utd',c:'eng.1'}
}
const prefs={players:['123'],clubs:['man-utd'],leagues:['47']}
const feed={events:{12:['2026-12-20T21:00','11','12','47','','아스널 vs 맨유','/match/?fixture=12'],14:['2026-12-20T19:00','11','12','47','postponed','연기','/match/?fixture=14']}}
const deal={name:'선수',srcId:'man-utd',to:'팀',src:'맨유',url:'https://example.org/item',day:'2026-12-19'}
const market={deals:[deal],reports:[{...deal,stage:'이적설'}]}
test('briefing uses KST, fetches a fixture once, respects the previous visit and separates announcements from reports',()=>{
 const a=digest(now,prefs,fixtures,feed,market,null,'am')
 assert.equal(a.next.length,1)
 assert.equal(a.past[0].night,true)
 assert.match(a.past[0].people[0],/90분 · 1골/)
 assert.deepEqual(a.changes,[])
 assert.equal(a.transfers.length,2)
 const b=digest(now,prefs,fixtures,feed,market,a.marks,'pm')
 assert.equal(b.next.length,2)
 assert.equal(b.changes.length,0)
 const corrected={...fixtures,11:{...fixtures[11],score:[2,0]}}
 assert.equal(digest(now,prefs,corrected,feed,market,b.marks,'am').changes.length,1)
})
test('missing finish time and unverified scores never become overnight results',()=>{
 const run=change=>digest(now,prefs,{11:{...fixtures[11],...change}},feed,null,null,'am').past
 assert.equal(run({finishedAt:undefined})[0].night,false)
 assert.equal(run({complete:false}).length,0)
 assert.equal(run({fastSource:'backup'}).length,0)
 assert.equal(run({score:[null,null]}).length,0)
})
test('count every group outcome and preserve ties without inventing a tie-break',()=>{
 assert.equal(scenarios(Array(6).fill(''),0).reduce((a,b)=>a+b),729)
 assert.deepEqual(scenarios(Array(6).fill('D'),0),[0,1,0])
 assert.deepEqual(scenarios(['H','','H','','H',''],0),[27,0,0])
 assert.deepEqual(scenarios(['A','','A','','A',''],0),[0,0,27])
})
test('schedule excludes completed, cancelled, tentative and elapsed matches; unknown PPG stays unknown',()=>{
 const t='2026-12-22T20:00'
 const data={interruptions:{4:['cancelled']},tentative:[5],games:[[t,1,2,'',1],[t,3,1,'',2],[t,1,3,'2-2',3],[t,1,3,'',4],[t,1,3,'',5],['2026-12-19T21:00',1,3,'',6]]}
 const rows=remaining(data,{2:{played:5,pts:10},3:{played:4,pts:4}},now)
 assert.equal(difficulty(rows[1]),1.5)
 assert.equal(difficulty(rows[3]),null)
 assert.deepEqual(rows[1].map(x=>x.venue),['홈','원정'])
})
test('video library verifies channel, unique ID, aliases, article and player routes',()=>{
 const meta={players:{'atlas/737066':'엘링 홀란'},clubs:{'man-utd':['맨체스터 유나이티드','맨유']},articles:[['/news/a/','구단 소식',['man-utd']]]}
 const v={id:'123456789ab',title:'맨유와 홀란드'}
 const feed={channel:'UCrnWcWwlBUSvYra46zPqK_w',videos:[v],shorts:[v,{id:'invalid',title:'맨유'}]}
 const result=catalog(feed,meta)
 assert.equal(result.length,1)
 assert.deepEqual(result[0].tags.map(t=>t.url),['/players/atlas/?player=737066','/teams/man-utd/'])
 assert.equal(result[0].articles[0].url,'/news/a/')
 assert.deepEqual(catalog({...feed,channel:'other'},meta),[])
})
