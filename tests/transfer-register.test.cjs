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
