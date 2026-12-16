const test=require('node:test'),assert=require('node:assert/strict')
const {article,articles,collect,select,group,evidence,identity}=require('../transfer/sources10.js')
const {sourceHref}=require('../transfer/market33.js')
const x={name:'홍길동',src:'서울',to:'부산',stage:'이적설',day:'2026-12-15',reporter:'기자 가',site:'매체 A',via:'기자 나',url:'https://example.com/a?idxno=123'}
const y={...x,to:'대구',url:x.url+'#one'}
const stamp=Date.parse('2026-12-16T12:00+09:00')
test('Report authors, publishers and cited sources remain distinct when filtering and saving',()=>{
 const rows=[x,y]
 assert.equal(select(rows,{source:identity('reporter',x.via)}).length,0)
 assert.equal(select(rows,{source:identity('via',x.via)}).length,2)
 assert.equal(select(rows,{q:'기자가',watch:true,stars:new Set([identity('reporter',x.reporter)])}).length,2)
 assert.equal(select(rows,{q:'서울',watch:true,stars:new Set()}).length,0)
 assert.equal(evidence(x),'인용 출처 명시')
 const link=new URL(sourceHref(x),'https://example.org')
 assert.equal(link.searchParams.get('reporter'),x.reporter)
 assert.equal(new URL(sourceHref({...x,reporter:null}),'https://example.org').searchParams.get('site'),x.site)
})
test('Count links separately from routes and keep distinct article identifiers',()=>{
 assert.equal(group([x,y]).length,2)
 assert.equal(articles([x,y,{...x,url:x.url+'&utm_source=site'}]),1)
 assert.notEqual(article(x.url),article(x.url+'4'))
 assert.equal(article('https://www.skysports.com/football/news/13623854/name'),article('https://www.skysports.com/transfer/news/13623854/name'))
 assert.equal(group([x,{...x,stage:'협상 보도'}]).length,1)
})
test('Only matched official cases are paired, expired reports do not become failed predictions',()=>{
 const deal={...x,type:'완전 이적',day:'2026-12-16'}
 const prior={...x,announced:deal.day}
 const raw={deals:[deal],reports:[x,y,{...y,day:'2026-12-09'}],history:[prior,{...prior,to:'다른 팀'},{...prior,announced:'2026-12-15'}]}
 const result=collect(raw,stamp)
 assert.deepEqual(result.items,[y])
 assert.deepEqual(result.history,[{...prior,deal}])
 assert.equal(collect(raw,Date.parse('2026-12-22T00:00+09:00')).items.length,0)
})
