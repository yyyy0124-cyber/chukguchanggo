const test=require('node:test')
const assert=require('node:assert/strict')
const {catalog,articles,fixture,related,followups,recommend}=require('../insights/videos103.js')
const channel='UCrnWcWwlBUSvYra46zPqK_w'
const when='2026-12-17T05:00'
const meta={players:{'lee-kang-in':'이강인'},clubs:{atletico:['아틀레티코 마드리드','아틀레티코']},
 teams:{9906:'atletico'},articles:[
 ['/news/preview/','국왕컵 프리뷰',['9906'],'2026-12-16','1000025096',['lee-kang-in'],when,'preview'],
 ['/news/review/','국왕컵 리뷰',['atletico'],'2026-12-17','1000025096',['lee-kang-in'],when,'review'],
 ['/news/wrong/','다른 날의 경기',['atletico'],'2026-12-18','1000025096',[],'2026-12-20T05:00','review'],
 ['/news/season/','이강인의 시즌',['atletico'],'2026-12-19','202',['lee-kang-in'],'2026-12-18T05:00','review']
 ]}
test('Follow-up order uses the kickoff and roster, excluding earlier or unrelated reports',()=>{
 const rows=articles(meta)
 assert.ok(rows[0].ids.has('atletico'))
 assert.deepEqual(followups(rows[0],rows).map(x=>x.url),['/news/review/','/news/season/'])
 assert.deepEqual(followups(rows[1],rows).map(x=>x.url),['/news/season/'])
})
test('Archived fixture survives live rotation without mistaking a different kickoff for the same game',()=>{
 const clip={id:'w9iC4xkQZuI',title:'전반과 후반, 두 도움'}
 const items=catalog({channel,shorts:[clip]},meta)
 const context=fixture(meta,'1000025096',[when,'아로사 vs 아틀레티코','국왕컵',['lee-kang-in']],{},null)
 assert.equal(related(items,context).length,1)
 assert.equal(items[0].articles[0].url,'/news/preview/')
 assert.equal(related(items,{...context,time:'2026-12-18T05:00'}).length,0)
})
test('A story is shown once even with different formats, spacing and channel labels',()=>{
 const clip={id:'abcdefghijk',title:'이강인, 국왕컵 두 도움'}
 const list=catalog({channel,videos:[clip],shorts:[{id:'abcde123456',title:'이강인 국왕컵 두도움 #쇼츠'}]},meta)
 const blog={title:'축구창고 | 이강인 국왕컵 두 도움',url:'https://blog.naver.com/48975_/12345',published:'2026-12-17'}
 const out=recommend(list,[blog],meta,'lee-kang-in',Date.parse('2026-12-20'))
 assert.equal(out.videos.length,1)
 assert.equal(out.posts.length,0)
})
