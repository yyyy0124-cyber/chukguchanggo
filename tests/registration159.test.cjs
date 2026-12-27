'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const vm=require('node:vm')
const {update}=require('../_editorial/profile133.cjs')
const {render}=require('../players/overseas.js')
const read=path=>readFileSync(join(__dirname,'..',path),'utf8')
const blocked={status:'out_of_contract',label:'계약 만료 · 재계약 협의 중'}
const fixture={key:123456,kickoff:'2027-02-21T12:00:00+09:00',opponent:'LA 갤럭시',competition:'MLS',venue:'원정',source:'https://example.com/'}
const sample={id:'1109166',name:'정상빈',club:'세인트루이스 시티',fixtures:[fixture]}

test('Both profile formats preserve records but drop former club schedule links, including before hydration',()=>{
 const player=require('../players/atlas/pool.json').players.find(p=>p.kr&&p.form?.games?.length)
 const html=read('players/atlas/'+player.id+'/index.html')
 const page=registration=>update(html,{...player,registration},[]).split('id="career36"')[1].split('</section>')[0]
 assert.match(page(blocked),/계약 만료 · 재계약 협의 중/)
 assert.match(page(blocked),/직전 소속팀/)
 assert.ok(page(blocked).includes(player.form.games[0].score))
 assert.doesNotMatch(page(blocked),/일정·중계|등번호/)
 assert.match(page({status:'active'}),/일정·중계/)
 const primary=require('../players/overseas.json').players.find(p=>p.latest)
 const regular=registration=>render([{...primary,registration}],primary.id,'ga','all','all',{})
 assert.doesNotMatch(regular(blocked),/다음 경기|경기 일정·중계/)
 assert.match(regular(blocked),/직전 소속팀/)
 assert.ok(regular(blocked).includes(primary.latest.score))
 assert.match(regular({status:'active'}),/경기 일정·중계/)
})

test('A newer registration cannot reattach an old club via the alternate next-match field',async()=>{
 const src=read('site-frame.js').split('window.ccExtraPlayers40=')[1].split('\n}')[0]
 const active={status:'active',clubId:'20'}
 const p={...sample,kr:true,profile:{team:20,next:['2027-02-21T12:00',fixture.opponent,sample.club,fixture.key]},checked:'2027-01-01'}
 const coverage={...sample,team:20,fixtures:[]}
 const window={ccPlayers44:async key=>key==='coverage'?[coverage]:[p]}
 const clock=class extends Date{static now(){return Date.parse('2027-01-01T12:00:00+09:00')}}
 vm.runInNewContext('window.extra='+src+'\n}',{window,Date:clock})
 const player=async()=> (await window.extra(true))[0]
 p.registration=active
 coverage.registration=blocked
 assert.equal((await player()).fixtures.length,0)
 coverage.registration=active
 assert.equal((await player()).fixtures.length,1)
 coverage.fixtures=[fixture]
 p.registration=blocked
 assert.equal((await player()).fixtures.length,0)
 p.registration=active
 coverage.team=10
 assert.equal((await player()).fixtures.length,0)
 assert.equal((await player()).registration.status,'pending')
 coverage.team=20
 assert.equal((await player()).fixtures.length,1)
})

function tools(data){
 const src=read('players/fixtures.js').split('(function initFixtures')[0]
 const box={window:{tv:data&&{data}}}
 vm.runInNewContext(src+'scheduleTV=window.tv;window.api=fixtureTools()})()',box)
 return box.window.api
}

test('Inactive players have no personal upcoming event even when the raw fixture has not been purged',()=>{
 const api=tools()
 for(const registration of [blocked,{status:'pending'}]){
  const p={...sample,registration}
  assert.equal(api.games([p]).length,0)
  assert.doesNotMatch(api.individual(p,0),/다음 경기|캘린더|LA 갤럭시/)
  assert.match(api.catalogue([p],0,p.id,'all'),/최근 기록 보기/)
 }
})

test('Shared match uses one event and subscription UID across both players. Unrelated games stay separate.',()=>{
 const api=tools({players:{[sample.id]:'10'},events:{p123:['2027-02-21T12:00','40','10','MLS','','LA 갤럭시 vs 세인트루이스 시티']}})
 const other={id:'100',name:'다른 선수',club:'LA 갤럭시',fixtures:[{...fixture,opponent:'세인트루이스',venue:'홈'}]}
 const unrelated={...sample,id:'101',club:'시애틀',fixtures:[{...fixture,opponent:'포틀랜드',key:123457}]}
 const games=api.combine(api.games([sample,sample,other,unrelated]))
 assert.equal(games.length,2)
 assert.equal(games[0].members.length,2)
 const ics=api.calendar(games[0],0).replaceAll('\r\n ','')
 assert.match(ics,/UID:match-p123@chukguchanggo.com/)
 assert.match(ics,/LA 갤럭시 vs 세인트루이스 시티/)
 assert.equal(ics.match(/BEGIN:VEVENT/g).length,1)
 assert.equal(ics.match(/BEGIN:VALARM/g).length,1)
 assert.match(api.calendar(games[1],0),/UID:match-123457@chukguchanggo.com/)
})

test('An omitted FC suffix still resolves a confirmed subscription, but a different opponent does not',()=>{
 const api=tools({players:{[sample.id]:'10'},events:{p123:['2027-02-21T12:00','40','10','MLS','','샌디에이고 vs 세인트루이스 시티']}})
 const exportGame=opponent=>{
  const [g]=api.games([{...sample,fixtures:[{...fixture,key:null,opponent}]}])
  return api.calendar(g,0)
 }
 assert.match(exportGame('샌디에이고 FC'),/UID:match-p123@/)
 assert.doesNotMatch(exportGame('LA 갤럭시'),/UID:match-p123@/)
})
