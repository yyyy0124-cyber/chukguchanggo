const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const filters=require('../news-filters.js')
function setup(){
 const window={},ctx={window,document:{hidden:false},AbortSignal,setTimeout:fn=>queueMicrotask(fn)}
 vm.runInNewContext(fs.readFileSync('data55.js','utf8'),ctx)
 return {api:window.ccData55,ctx}
}
test('Early rows are usable before the slowest feed resolves, only the failure is retried',async()=>{
 const {api}=setup()
 let slow,first=0,second=0
 const partial=[]
 const fast=()=>{first++;return ['first']}
 const waiting=new Promise(resolve=>slow=resolve)
 const job=api.collect('test',[api.retry(fast),api.retry(()=>{if(!second++)throw Error();return waiting})],Boolean,rows=>partial.push([...rows]))
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(partial,[['first']])
 slow(['late'])
 const result=await job
 assert.deepEqual([...result.rows],['first','late'])
 assert.equal(first,1);assert.equal(second,2)
})
test('Shared snapshot preserves prior data, records late feeds, and quarantines repeated missing links',async()=>{
 const {api,ctx}=setup()
 const now=Date.now()
 const wire={version:1,at:now,sources:{world:{ok:true},league:{ok:false}},rows:[['intl',new Date(now).toISOString(),'해외축구','https://news.google.com/rss/articles/valid','신문','world',now,{miss:1}]],direct:{'https://www.yna.co.kr/story':{miss:2}}}
 let requests=0
 ctx.fetch=async()=>{requests++;return {ok:true,json:async()=>wire}}
 await Promise.all([api.wire(),api.wire()])
 assert.equal(requests,1)
 ctx.fetch=async()=>{throw Error('offline')}
 assert.equal((await api.wire()).at,now)
 assert.ok(api.current(wire,'world'))
 assert.ok(!api.current(wire,'league'))
 assert.ok(!api.current({...wire,at:now-2*3600000},'world'))
 assert.deepEqual([...api.unavailable(wire)],['https://www.yna.co.kr/story'])
})
test('Use the deployed copy when raw fails without replacing a newer cache',async()=>{
 const {api,ctx}=setup(),w={version:1,at:Date.now(),sources:{},rows:[]}
 ctx.fetch=async url=>url==='/news/wire.json'?{ok:true,json:async()=>({...w})}:{ok:false}
 const first=await api.wire()
 assert.equal(first.at,w.at)
 w.at-=3600000
 assert.equal((await api.wire()).at,first.at)
})
test('A transfer refresh cannot hide a 30-minute gap in general news',()=>{
 const {api,ctx}=setup(),now=Date.now(),lastOK=now-1800000
 ctx.Date=class extends Date{static now(){return now}}
 const w={at:now,sources:{world:{ok:true,lastOK},market:{ok:true,lastOK:now}}}
 assert.equal(api.current(w,'world'),false)
 assert.equal(api.current(w,'market'),true)
 assert.equal(api.newsStatus(w),'일반 뉴스 수집 '+api.clock(lastOK)+' · 1개 출처 지연')
 w.sources.world.lastOK++
 assert.equal(api.current(w,'world'),true)
 assert.ok(!api.newsStatus(w).includes('지연'))
 assert.match(api.newsStatus(null),/미확인/)
})
test('News URLs and disguised non-football sports are filtered without suppressing football scores',()=>{
 for(const value of ['javascript:foo','http://example.org/abc','https://bad@news.google.com/rss/articles/ok','https://news.google.com/rss/search?q=football','https://www.yna.co.kr/','/news/../test'])assert.equal(filters.validLink(value),false,value)
 assert.ok(filters.validLink('https://news.google.com/rss/articles/AA_-123?oc=5'))
 for(const name of ['족·구','배​구','JOK.GU','KOVO컵','풋살','sepak·takraw','V·olleyball'])assert.equal(filters.football({title:'손흥민 축구',summary:name+' 결승전'}),false,name)
 assert.ok(filters.football({title:'손흥민 LAFC 후반 결승골로 2-1 승리'}))
})
