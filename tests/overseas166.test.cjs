'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {schedule,members}=require('../teams/overseas166.js')
const now=Date.parse('2026-12-27T00:05+09:00')
const data={id:'10011',season:'2026/2027',recent:[{id:'8'}],upcoming:[
 {id:'9',other:'120',t:'2026-12-28T20:00',state:'',away:false,name:'B',competition:'리그'},
 {id:'10',t:'2026-12-29',state:'tbd'},
 {id:'20',t:'2026-12-26',state:'pending'}]}
const updated=['2026-12-28T22:00','10011','120','38','','A vs B','/match/?player=123&date=2026-12-28']
test('변경된 킥오프는 동일 상대의 일정 한 건만 갱신한다',()=>{
 const result=schedule(data,{events:{9:updated,8:updated,11:[updated[0],'12','120',...updated.slice(3)]}},now)
 assert.deepEqual(result.map(g=>[g.t,g.state]),[['2026-12-28T22:00',''],['2026-12-29','tbd']])
 assert.equal(result[0].link,updated[6])
 const wrong=[...updated];wrong[2]='9999'
 assert.equal(schedule(data,{events:{9:wrong}},now)[0].t,data.upcoming[0].t)
})
test('이전 구독 번호와 새 번호가 겹쳐도 연기된 경기는 한 번만 보인다',()=>{
 const held=[...updated];held[4]='postponed'
 const result=schedule(data,{events:{900:held},aliases:{9:'900'},players:{123:'10011'}},now)
 assert.equal(result.length,2)
 assert.equal(result[0].t,'2026-12-28')
 assert.equal(result[0].state,'postponed')
 assert.match(result[0].link,/view=changes/)
})
test('선수 등록 기간, 이적, 자유계약과 공식전 집계 범위를 구분한다',()=>{
 const p={id:'123',team:data.id,name:'A'},people={players:[p,{...p,id:'124',team:'99'}]}
 const seasons={players:{123:{scope163:{period:'10011@2026/2027',all:{numbers:[2,0,0]}}}}}
 const list=calendar=>members(data,people,seasons,calendar,now)
 assert.deepEqual(list({playerUntil:{123:'2026-12-27'}})[0].numbers,[2,0,0])
 assert.deepEqual(list({playerUntil:{123:'2026-12-26'}}),[])
 assert.deepEqual(list({playerSince:{123:'2026-12-28'}}),[])
 assert.deepEqual(list({players:{123:'99'}}),[])
 assert.deepEqual(list({players:{123:null}}),[])
 seasons.players[123].scope163.period='99@2026/2027'
 assert.equal(list()[0].numbers,null)
 for(const r of [{clubId:'99'},{status:'out_of_contract'},{status:'pending'}]){
  p.registration=r
  assert.deepEqual(list(),[])
 }
})
test('소속팀과 기록실, 순위, 리그 경기 수가 같은 구단을 참조한다',()=>{
 const teams=require('../teams/data41/overseas166.json')
 const links=require('../records/links103.json'),index=require('../records/analysis102/clubs.json')
 const pool=require('../players/atlas/pool.json').players.filter(p=>p.kr)
 for(const [slug,d] of Object.entries(teams)){
  assert.equal(links.teams[d.id],slug)
  assert.equal(index[d.id].slug,slug)
  assert.equal(d.line[1],d.id)
  assert.equal(d.leagueGames.length,d.line[3])
  assert.ok(d.nearby.some(r=>r[1]===d.id&&r[0]===d.line[0]))
  for(const p of pool.filter(p=>String(p.profile?.team)===d.id)){
   assert.equal(p.slug,slug)
   assert.equal(links.squads['atlas/'+p.id],slug)
  }
 }
})
