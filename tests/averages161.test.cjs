const {test}=require('node:test')
const assert=require('node:assert/strict')
const {profile,align,common}=require('../players/compare/averages161.js')
const season='2026/2027'
const game=(n,stats={},extra={})=>({
 id:String(n),team:'10',season,date:'2026-12-'+String(n).padStart(2,'0'),status:'선발',stats,...extra
})
const row=(report,k)=>report.rows.find(r=>r.key===k)
test('5/10/season averages use the selected club, season and appearances, with no lookahead',()=>{
 const games=Array.from({length:12},(_,i)=>game(i+1,{minutes:i+1,rating:7,shots:i+1}))
 games.push(game(13,{shots:30},{status:'벤치'}),game(14,{shots:32},{team:'20'}),game(15,{shots:44},{season:'2025/2026'}))
 const view=profile(games,'FW','10',season)
 assert.deepEqual(view.size,[5,10,12])
 assert.deepEqual(row(view,'shots').cells.map(c=>c.value),[10,7.5,6.5])
 assert.equal(row(view,'tackles'),undefined)
 const archived=profile(games,'FW','10',season,games[7])
 assert.deepEqual(archived.size,[5,8,8])
 assert.equal(row(archived,'shots').cells[0].value,6)
 assert.equal(profile(games,'FW','missing',season),null)
})
test('a missing stat does not count as zero or shift the window backward; pass rates are weighted',()=>{
 const games=[game(6,{tackles:0,completed:0,passes:1}),game(5,{tackles:null,completed:8,passes:9}),
  game(4,{completed:0,passes:0}),game(3,{completed:2,passes:1}),game(2,{}),game(1,{tackles:8})]
 const view=profile(games,'DF','10',season)
 assert.deepEqual(row(view,'tackles').cells[0],{n:1,value:0})
 assert.deepEqual(row(view,'tackles').cells[2],{n:2,value:4})
 assert.deepEqual(row(view,'interceptions').cells[0],{n:0,value:null})
 assert.deepEqual(row(view,'passPct').cells[0],{n:2,value:80})
 assert.ok(row(profile(games,'MF','10',season),'chances'))
})
test('different source scopes align by appearances and by the shortest available window',()=>{
 const a=[game(5,{}, {status:'명단 제외'}),game(4),game(3),game(2),game(1)]
 const b=[game(4),game(3),game(2)]
 const plan=align([{}, {appearancesOnly:true}],[a,b],5)
 assert.equal(plan.only,true)
 assert.equal(plan.n,3)
 assert.deepEqual(plan.games.map(s=>s.map(g=>g.id)),[['4','3','2'],['4','3','2']])
 assert.equal(align([{},{}],[a,b],5).games[0][0].status,'명단 제외')
})
test('recent comparisons use equal measured samples and their own minute totals',()=>{
 const side=[{pos:'DF'},{pos:'DF'}]
 const logs=[{games:[game(3,{tackles:1,minutes:30}),game(2,{tackles:0,minutes:60}),game(1,{tackles:5,minutes:90})]},
  {games:[game(3,{tackles:2,minutes:0}),game(2,{tackles:2,minutes:45}),game(1,{tackles:0,minutes:15})]}]
 const recent=common(side,logs,{rate:true,count:5})
 assert.equal(recent.length,1)
 assert.equal(recent[0].key,'tackles')
 assert.deepEqual(recent[0].cells,[{n:2,value:1},{n:2,value:3}])
 const full=common(side,logs,{rate:true,count:0})
 assert.deepEqual(full[0].cells,[{n:3,value:3},{n:2,value:3}])
 assert.deepEqual(common(side,[logs[0],{games:[]}],{rate:false,count:5}),[])
})
