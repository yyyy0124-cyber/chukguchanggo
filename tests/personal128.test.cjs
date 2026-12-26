const {test}=require('node:test')
const assert=require('node:assert/strict')
const {headlines,transfers}=require('../my/players128.js')
const {interests}=require('../news/reader.js')
const now=Date.parse('2026-12-26T17:00:00+09:00')
const stars=interests(['kim-min-jae','433677'],[],{})
test('news uses both favourite stores, suppresses unrelated mentions, hidden outlets and broken URLs',()=>{
 const row=(id,title,outlet='매체')=>['korean','2026-12-26',title,'https://example.com/'+id,outlet,'wire',now-id]
 const rows=[row(1,'김민재, 컵대회 선발 출전'),row(2,'황의조의 슈팅'),row(3,'이강인 출전'),row(4,'김민재의 옛 동료 이적'),row(5,'황의조 경기','숨김'),row(6,'김민재, 컵대회 선발 출전'),row(7,'황의조 도움'),row(8,'김민재 득점'),row(9,'김민재 출전')]
 rows[6][3]='javascript:void(0)'
 rows[7][6]=now-8*86400000
 rows[8][7]={miss:2}
 assert.deepEqual(headlines({rows},stars,['숨김'],now).map(x=>x.name),['김민재','황의조'])
})
test('an official transfer supersedes the same rumour without matching namesakes',()=>{
 const people=[{id:'kim-min-jae',name:'김민재',club:'바이에른 뮌헨'}]
 const x={day:'2026-12-25',name:'김민재',src:'바이에른 뮌헨',to:'A',url:'https://example.com/1',stage:'이적설',site:'매체'}
 const reports=[x,{...x,src:'다른 구단',url:'https://example.com/2',to:'B'},{...x,player:'other',url:'https://example.com/3',to:'C'}]
 assert.equal(transfers({reports,deals:[]},people,[],now).length,1)
 const deals=[{...x,day:'2026-12-26',type:'완전 이적',url:'https://example.com/4'}]
 assert.deepEqual(transfers({reports,deals},people,[],now).map(x=>x.label),['공식 · 완전 이적'])
 assert.deepEqual(transfers({reports,deals},people,['매체'],now),[])
})

test('match analysis links only include published player and fixture pairs',()=>{
 const players=require('../records/reports127.json').players
 const index=require('../records/report-links127.json')
 for(const p of players)assert.equal(interests([p.id],[],{})[0]?.label,p.name)
 assert.deepEqual(index,Object.fromEntries(players.map(p=>[p.id,p.games.map(g=>g.id).filter(id=>/^\d+$/.test(id))])))
})
