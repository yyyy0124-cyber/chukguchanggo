const test=require('node:test'),assert=require('node:assert/strict')
const {winter,windowHeadline}=require('../transfer/market33.js')
const {clock,kst,cadence,nextDeadline,classify}=require('../transfer/winter11.js')
test('Winter deadlines use fixed offsets, roll to the next league and stop at the exact second',()=>{
 const [it,en,fr]=winter
 for(const [w,time] of [[fr,'03:59'],[it,'04:00'],[en,'08:00']]){
  const t=Date.parse(w.until)
  assert.equal(kst(t),'2027.02.02 '+time+':00')
  assert.equal(nextDeadline(t-1000),w)
  assert.equal(clock(w,t-1000).remaining,'00:00:01')
  assert.equal(clock(w,t).remaining,null)
  assert.equal(clock(w,t).state,'마감')
 }
 assert.equal(nextDeadline(Date.parse(en.until)),undefined)
 assert.match(windowHeadline(Date.parse(fr.until)),/세리에 A/)
})
test('Never invent time for media reports, uncertain dates, or holidays; poll only during the deadline interval',()=>{
 for(const w of winter.slice(3))assert.equal(clock(w,Date.parse('2027-02-01T10:00Z')).remaining,null)
 const t=Date.parse(winter[2].until)
 assert.equal(cadence(t-86400001),300000)
 assert.equal(cadence(t-86400000),60000)
 assert.equal(cadence(Date.parse(winter[1].until)+3600001),300000)
 assert.equal(clock(winter[0],Date.parse('2026-12-28T07:59:59+09:00')).state,'개장 D−1')
 assert.equal(clock(winter[0],Date.parse('2026-12-28T08:00:00+09:00')).state,'개장일')
})
test('Filter by receiving league, isolate seasons and keep reports distinct from official events',()=>{
 const x={name:'홍길동',src:'서울',to:'맨유',day:'2026-12-15',stage:'협상 보도'}
 const y={...x,name:'이순신',to:'한 팀',toId:'k',type:'재계약'}
 const dir={'man-utd':{name:'맨체스터 유나이티드',code:'eng.1'},k:{code:'kor.2'}}
 const rows=classify({reports:[x,{...x,to:'구단',stage:'이적설'}],deals:[y,{...y,day:'2026-08-01'}]},dir,Date.parse('2026-12-16T18:00+09:00'))
 assert.deepEqual(rows.official,[{x:y,league:'kor'}])
 assert.equal(rows.talks[0].league,'eng.1')
 assert.equal(rows.rumors[0].league,'other')
})
