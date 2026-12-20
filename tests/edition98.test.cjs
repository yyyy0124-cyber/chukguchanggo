const test=require('node:test')
const assert=require('node:assert/strict')
const {games,weekly,scene,media}=require('../insights/edition98.js')
const date='2026-12-20',prev='2026-12-19',next='2026-12-21'
const r={c:'ger.1',names:['홈','원정'],state:'post',complete:true,score:[2,1],events:[
 [1,0,0,'득점','선제'],[45,2,1,'득점','동점'],[90,3,0,'PK 득점','결승']
]}
const kr=[[0,'123','선수','구단','korean','선발']]
test('Overnight window uses Seoul kickoff and excludes unconfirmed scores, domestic fixtures and duplicate feeds',()=>{
 const at=t=>({...r,t})
 const line={1:at(prev+'T18:00'),2:at(date+'T09:59'),3:at(date+'T10:00'),4:at(prev+'T17:59'),
  5:{...at(date+'T01:00'),c:'kor.2'},6:{...at(date+'T03:00'),complete:false},7:at(date+'T09:59')}
 assert.deepEqual(games(line,prev,date,next).night.map(g=>g.id),['1','2'])
})
test('Upcoming matches never include an expired or postponed fixture and retain a same-day pick',()=>{
 const at=(t,people=kr)=>({...r,t,kr:people,state:'pre'})
 const line={1:at(date+'T14:00'),2:at(date+'T21:00',[]),3:at(next+'T01:00'),4:at(next+'T02:00'),
  5:at(next+'T03:00'),6:at(next+'T10:00'),7:{...at(date+'T18:00'),postponed:true}}
 const now=Date.parse(date+'T15:00:00+09:00')
 assert.deepEqual(games(line,prev,date,next,now).picks.map(g=>g.id),['2','3','4'])
 const calendar={47:{teams:['a','b'],games:[[date+'T18:00',0,1,'',7],[date+'T20:00',0,1,'',8]]}}
 assert.deepEqual(games({7:line[7]},prev,date,next,now,calendar).picks.map(g=>g.id),['8'])
})
test('Only a permanent lead or final equaliser is highlighted, with added time and shootouts kept separate',()=>{
 assert.match(scene(r),/90\+3분 결승골.*결승 \(PK\)/)
 assert.match(scene({...r,score:[1,1],events:r.events.slice(0,2)}),/45\+2분 마지막 동점골/)
 for(const patch of [{score:[3,1]},{state:'in'},{complete:false},{fastSource:true},{score:[1,2]}])assert.equal(scene({...r,...patch}),'')
 assert.match(scene({...r,score:[1,1],decision:{shootout:true,pens:[2,4]}}),/2–4 · 원정 승리/)
})
test('Weekly selection uses one best appearance, excludes nonparticipants, ranks tied ratings by minutes and caps at 11',()=>{
 const form=(rating,minutes=30,status='선발')=>({date,rating,minutes,status})
 const player=(id,...list)=>({id,pos:'MF',form:{games:list}})
 const players=[player('korean',form(7)),player('other',form(9,60),form(9,90)),player('out',form(10,0,'벤치')),
  player('old',{...form(10),date:'2026-12-01'}),player('none',form(null))]
 const line={1:{...r,kr,t:prev+'T21:00',stats:[[0,'123','선수',9,80]]}}
 const team=weekly(line,players,prev,date)
 assert.deepEqual(team.map(p=>p.id),['other','korean'])
 assert.equal(team[1].key,'1')
 assert.equal(weekly(line,players.concat(Array.from({length:15},(_,i)=>player(i,form(8)))),prev,date).length,11)
})
test('Related links keep long video, Shorts and blog separate and reject unrelated or foreign URLs',()=>{
 const yt={videos:[{id:'bad',title:'김민재'},{id:'abcdefghijk',title:'김민재 분석'}],shorts:[{id:'12345678901',title:'김민재의 패스'}]}
 const blog=[{url:'https://example.org/',title:'김민재'},{url:'https://blog.naver.com/48975_/123',title:'김민재'}]
 const links=media(yt,blog,['김민재'])
 assert.deepEqual(links.map(x=>x.kind),['롱폼','쇼츠','블로그'])
 assert.match(links[0].url,/watch\?v=/)
 assert.match(links[1].url,/shorts\//)
 assert.equal(links[2].url,blog[1].url)
 assert.deepEqual(media(yt,blog,['손흥민']),[])
})
