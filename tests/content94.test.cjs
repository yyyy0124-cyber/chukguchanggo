const {test}=require('node:test')
const assert=require('node:assert/strict')
const {report,seasons,duels}=require('../features94.js')
const {group,signature,evidence}=require('../news/reader.js')
const ms=Date.parse('2026-12-19T20:00+09:00')
const pre={state:'pre',source:'FotMob',t:'2026-12-19T20:00',names:['서울','제주'],h2h:[[1,0],[0,2]],form:['LWD','DLW']}
const post={...pre,state:'post',score:[1,1],kr:[[0,'7','김민재','서울','kim-min-jae','선발']],stats:[[0,'7','Kim',8.5,90]],complete:true,
 events:[[66,0,1,'득점'],[45,2,0,'득점']]}

test('Cut off previews at kickoff and suppress partial or premature reviews',()=>{
 assert.equal(report(pre,ms-1).kind,'프리뷰')
 assert.equal(report(pre,ms),undefined)
 assert.equal(report(post,ms-1),undefined)
 for(const change of [{score:[0]},{state:'in'},{score:[null,null]},{source:'unverified'}])assert.equal(report({...post,...change},ms),undefined)
 const lines=report(post,ms+9000000).lines.join(' ')
 assert.match(lines,/45\+2분 서울 선제골.*66분 제주 동점골/)
 assert.match(lines,/김민재.*90분.*평점 8.5/)
 assert.doesNotMatch(report({...post,score:[2,1]},ms).lines.join(' '),/선제골|결승골/)
 assert.match(report({...post,decision:{pens:[2,4]}},ms).lines.join(' '),/승부차기 2–4 · 제주 승리/)
})
test('One season with two clubs sums covered fields only and separates calendar years',()=>{
 const x=seasons([['2026','A',10,3,null],['2026','B',12,0,2],['2026/2027','B',4,1,0]])
 assert.deepEqual(x.get('2026').values,[22,3,null])
 assert.deepEqual(x.get('2026/2027').values,[4,1,0])
})
test('Duel graph reverses away scores and counts a game once across archives',()=>{
 const games={1:['2026-03-03','a','b',[2,0]],2:['2026-08-08','b','a',[]],3:['2026-08-07','c','a',[1,0]]}
 const archive={2:{h:[['2026-03-03',false,2,0],['2025-12-30',true,1,3]]}}
 const x=duels('a','b',games,archive)
 assert.equal(x.length,2)
 assert.deepEqual(x.map(g=>g.score),[[2,0],[3,1]])
 assert.equal(x[1].atHome,false)
 assert.deepEqual(duels('b','a',games,archive)[0].score,[0,2])
})
test('One outlet keeps its direct article while distinct outlets and scores survive',()=>{
 const title='토트넘 리버풀에 2-1 승리'
 const rows=[{ms,title,url:'https://news.google.com/rss/articles/abc',from:'신문'},
 {ms,title,url:'https://example.com/1',from:'신문'},
 {ms,title:'토트넘, 리버풀 꺾고 2–1 승리',url:'https://example.org/2',from:'방송'},
 {ms,title:'토트넘 리버풀에 3-1 승리',url:'https://example.org/3',from:'방송'}]
 const list=group(rows)
 assert.equal(list.length,2)
 assert.equal(list[0].lead.url,rows[1].url)
 assert.deepEqual(list[0].related,[rows[2]])
})
test('Separate a transfer rumour from a confirmed deal and a denial',()=>{
 const items=['맨유 공격수 영입설','맨유 공격수 영입 확정','맨유 공격수 영입 무산'].map(title=>({ms,title}))
 assert.equal(group(items).length,3)
})
test('Require a single matching transfer source, club, transaction and publication period',()=>{
 const deal={day:'2026-12-18',type:'재계약',name:'주민규',to:'대전하나',url:'https://example.org/renewal'}
 const article=title=>({title,ms,sig:signature(title)})
 const confirmed=article('주민규 대전하나시티즌 재계약 확정')
 assert.equal(evidence(confirmed,[deal]),deal)
 assert.equal(evidence(confirmed,[deal,deal]),undefined)
 assert.equal(evidence(confirmed,[{...deal,day:'2026-11-30'}]),undefined)
 assert.equal(evidence(confirmed,[{...deal,to:'전북'}]),undefined)
 assert.equal(evidence(article('주민규 대전하나 재계약 협상 중'),[deal]),undefined)
 const related=article('[공식] 대전하나시티즌, 주장 주민규와 재계약 체결')
 const second={...deal,name:'이창근'}
 const list=group([confirmed,related,article('이창근 대전하나 재계약 확정')],[deal,second])
 assert.equal(list.length,2)
 assert.deepEqual(list[0].related,[related])
 assert.equal(list[1].deal.name,'이창근')
})
