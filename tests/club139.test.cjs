const test=require('node:test'),assert=require('node:assert/strict')
const api=require('../teams/compare/stats139.js')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8')
const json=p=>JSON.parse(read(p+'.json'))
const at=Date.parse('2026-12-26T15:00:00+09:00')
const pair=[{id:'alpha',tid:'1',league:'테스트',code:'47'},{id:'bravo',tid:'2',league:'테스트',code:'47'}]
const kickoff=d=>'2026-12-'+String(d).padStart(2,'0')+'T13:00'
const calendar=(games,more={})=>({'47':{teams:{1:'구단 A',2:'구단 B',3:'제3 구단'},season:'2026/2027',day:'2026-12-26',games,...more}})
test('home, away and split filters retain the selected team perspective, including draws and clean sheets',()=>{
 const games=[[kickoff(1),1,2,'2-1',11],[kickoff(2),2,1,'0-0',12],[kickoff(3),3,2,'4-3',13]]
 const sample=api.matches({calendar:calendar([...games,games[0]])},pair,at)
 assert.equal(sample.meetings.length,2)
 const combined=api.compare(sample,'all')
 assert.deepEqual(combined.rows[0].stats,{n:2,w:1,d:1,l:0,gf:2,ga:1,gd:1,clean:1,rate:50,forAvg:1,againstAvg:0.5})
 assert.equal(combined.rows[1].stats.gf,4)
 assert.equal(combined.rows[1].stats.ga,6)
 assert.deepEqual(combined.duel,combined.rows[0].stats)
 assert.deepEqual(api.compare(sample,'home').rows.map(r=>r.stats.gf),[2,0])
 assert.deepEqual(api.compare(sample,'away').rows.map(r=>r.stats.gf),[0,4])
 assert.deepEqual(api.compare(sample,'split').rows.map(r=>r.stats.gf),[2,4])
 assert.equal(api.tally([]).rate,null)
})
test('withdrawn, moved, unconfirmed, tentative, invalid and future scores do not become results',()=>{
 const games=Array.from({length:9},(_,i)=>[kickoff(i+1),1,2,'2-1',11+i])
 games.push([kickoff(10),1,2,'1-?',20],[kickoff(27),1,2,'7-0',21],[kickoff(28),1,2,'',22])
 const pulse={}
 for(const [t,,,,id] of games.slice(2))pulse[id]={t,names:['A','B'],state:'post',complete:true,score:[1,0]}
 pulse[13].complete=false
 pulse[14].fastSource=true
 pulse[15].state='in'
 pulse[16].t=kickoff(26)
 pulse[17].names=[]
 pulse[18].score=[null,0]
 delete pulse[20];delete pulse[21];delete pulse[22]
 const data={calendar:calendar(games,{interruptions:{11:['cancelled']},tentative:[12]}),pulse}
 const model=api.compare(api.matches(data,pair,at),'all')
 assert.equal(model.duel.n,1)
 assert.equal(model.rows[0].stats.gf,1)
 assert.equal(model.next.href,'/match/?fixture=22')
 assert.equal(model.meetings[0].date,'2026-12-09')
})
test('merged head-to-head prioritises the current final score without adding cups or older years to the league split',()=>{
 const calendarData=calendar([[kickoff(2),1,2,'1-0',20]])
 calendarData['42']={...calendarData['47'],games:[[kickoff(5),2,1,'2-5',50]]}
 const history={'47':[{season:'2025/2026',games:[['2025-12-12T03:00',2,1,'1-2',12]]}]}
 const duels={'alpha--bravo':{'2026-12-02':['alpha',0,4],'2025-12-12':['bravo',1,2],'2024-01-10':['bravo',0,0]}}
 const data={calendar:calendarData,history,duels}
 const model=api.compare(api.matches(data,pair,at),'all')
 assert.equal(model.meetings.length,4)
 assert.equal(model.rows[0].stats.n,1)
 assert.equal(model.duel.w,3)
 assert.equal(model.duel.d,1)
 assert.equal(model.meetings[2].href,'https://www.fotmob.com/match/12')
 assert.equal(model.meetings[3].href,'/records/duels/alpha--bravo/')
 const reversed=api.compare(api.matches(data,pair.slice().reverse(),at),'all')
 assert.equal(reversed.duel.l,3)
 assert.equal(reversed.rows[0].stats.ga,1)
})
test('an overseas fallback uses only the same club and league, never combines old seasons or duplicate player rows',()=>{
 const game={id:'10',team:'1',home:false,opponentId:'2',opponent:'구단 B',date:'2026-12-10',score:'3–1',kickoff:kickoff(10)+':00+09:00',competition:'테스트',season:'2026/2027'}
 const extras={alpha:[game,game,{...game,id:'11',team:'2'},{...game,id:'12',competition:'FA컵'},
  {...game,id:'13',season:'2025/2026',date:'2025-12-10'},{...game,id:'14',home:null}]}
 const model=api.compare(api.matches({calendar:{},extras},pair.map(t=>({...t,code:undefined})),at),'away')
 assert.equal(model.rows[0].partial,true)
 assert.equal(model.rows[0].stats.n,1)
 assert.equal(model.rows[0].stats.gf,3)
 assert.equal(model.rows[0].stats.ga,1)
 assert.deepEqual(model.meetings[0].goals,[1,3])
 assert.equal(model.rows[1].stats.rate,null)
})
test('each published club resolves to a valid team and an accessible schedule; venue totals balance',()=>{
 const window={}
 vm.runInNewContext(read('teams/roster30.js'),{window})
 const meta=json('records/links103'),data={calendar:json('teams/data41/season47/calendar'),history:json('records/history139'),duels:json('records/duels104'),pulse:json('pulse/lineups'),extras:{}}
 const teams=api.teams(window.ccClubs30,meta)
 assert.equal(teams.size,Object.keys(meta.teams).length)
 for(const [player,slug] of Object.entries(meta.squads)){
  if(!teams.has(slug)||teams.get(slug).code)continue
  ;(data.extras[slug]??=[]).push(...json('records/players/'+player+'/games135').games)
 }
 const clubList=[...teams.values()]
 for(const [i,club] of clubList.entries()){
  assert.ok(read('records/schedule/'+club.id+'/index.html').includes('<h1>'),club.id)
  const model=api.matches(data,[club,clubList[(i+1)%clubList.length]])
  const [total,home,away]=['all','home','away'].map(k=>api.compare(model,k).rows[0].stats)
  for(const field of ['n','w','d','l','gf','ga','clean','gd'])assert.equal(total[field],home[field]+away[field],club.id)
  assert.equal(total.w+total.d+total.l,total.n)
 }
})
