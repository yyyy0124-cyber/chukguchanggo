const test=require('node:test'),assert=require('node:assert/strict')
const {prepare,summarize,rankBy}=require('../transfer/stats9.js')
const {mergeRegister,unpackSeasons,won}=require('../transfer/market33.js')
const fx={KRW:1500,GBP:0.75}
const directory={one:{name:'가',league:'가 리그'},two:{name:'나',league:'나 리그'}}
const base={type:'완전 이적',day:'2026-08-01',src:'나',srcId:'two',to:'가',toId:'one',fee:'100만 유로'}
const make=deals=>prepare({deals,rates:fx},directory)
test('Count official inbound base fees once and never impute missing amounts, options, loans or press estimates',()=>{
 const rows=make([base,{...base,fee:'금액 미확인',details:'옵션 50만 유로'},{...base,fee:'계약 해지금 70만 유로'},{...base,type:'임대'},{...base,type:'재계약'},{...base,type:'자유계약'}])
 const a=summarize(rows)
 assert.equal(a.count,1);assert.equal(a.all,3);assert.equal(a.total,1500000000);assert.equal(a.mean,a.total)
 assert.deepEqual(rankBy(rows,'league').map(x=>x.label),['가 리그'])
 assert.equal(summarize([]).total,null)
 assert.equal(summarize(rows.slice(1)).median,null)
})
test('Median, currency conversion, tie rank and mean ranking use unrounded won',()=>{
 const rows=make([base,{...base,fee:'75만 파운드'},{...base,to:'나',toId:'two',fee:'200만 유로'},{...base,to:'다',toId:null,fee:'1만 유로'}])
 assert.equal(summarize(rows).median,1500000000)
 assert.equal(summarize(rows.slice(1,3)).median,2250000000)
 assert.deepEqual(rankBy(rows,'league').map(r=>r.rank),[1,1,null])
 assert.equal(rankBy(rows,'league','mean')[0].label,'나 리그')
 assert.deepEqual(rankBy(rows,'club').map(r=>r.rank),[1,1,3])
 assert.equal(rows[0].season,'2026/27 여름')
 assert.equal(rows[3].league,'')
})
test('League and club totals reconcile with all eligible live and archived fees, including unclassified clubs',()=>{
 const data=mergeRegister(mergeRegister(require('../transfer/records.json'),require('../transfer/archive.json')),unpackSeasons(require('../transfer/seasons.json')))
 const dir=Object.values(data.deals).reduce((m,r)=>{if(r.toId)m[r.toId]={name:r.to,league:r.toId};return m},{})
 const rows=prepare(data,dir)
 const total=data.deals.reduce((s,x)=>s+(x.type==='완전 이적'&&/^\d/.test(x.fee)?won(x.fee,data.rates)||0:0),0)
 for(const key of ['league','club','season'])assert.equal(rankBy(rows,key).reduce((s,r)=>s+(r.total||0),0),total)
 assert.equal(summarize(prepare({...data,rates:null},dir)).total,null)
})
