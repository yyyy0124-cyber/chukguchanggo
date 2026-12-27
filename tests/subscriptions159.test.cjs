'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const tv=require('../pulse/broadcast.js')
const plan=require('../pulse/planner.js')
const reminders=require('../pulse/remind.js')
const alerts=require('../pulse/alerts93.js')
const home='pf170e796cbcf50e6ce',away='pdc2cc3f967b3e8cdf6',id='5887722'
const t='2026-12-29T05:45',pair='FC 포르투 vs CD 나시오날'
const at=tv.kick(t),now=at-10*60000
const a='hwang-in-beom',b='song-min-kyu',former='1109166'
const people=[{id:a,name:'황인범'},{id:b,name:'송민규'},{id:former,name:'정상빈'}]
function calendar(){
 return {teams:{9773:['FC 포르투','porto'],10214:['CD 나시오날','nacional'],1:['다른 홈','other']},
  leagues:{},players:{[a]:'9773',[b]:'10214',[former]:null},
  aliases:{[away]:id,[home]:id},
  events:{
   [id]:[t,'9773','10214','a','',pair,'/match/?player='+a+'&date=2026-12-29'],
   1234:[t,'1','2','a','','다른 홈 vs 다른 원정','/match/?fixture=1234']
  }}
}
const selection=players=>({players,clubs:[],comps:[]})
const options=players=>({players,playerSince:now-60000,games:{},prefs:{kinds:['start'],quiet:false,lead:30,broadcast:true}})
const record={t,a:'9773',b:'10214',state:'pre',names:pair.split(' vs '),checked:new Date(now).toISOString(),
 kr:[[0,'11','황인범','FC 포르투',a],[1,'22','송민규','CD 나시오날',b],[0,'33','정상빈','세인트루이스','atlas/'+former]]}
test('Old calendar choices, kickoff flags and TV confirmations survive a move to a numeric ID',()=>{
 const data=calendar(),ids=tv.savedIds(data,id)
 assert.equal(tv.resolve(data,away),id)
 assert.deepEqual(tv.fixtureIds(data,home),[id])
 assert.deepEqual(new Set(ids),new Set([id,home,away]))
 const picks={has:(keys,followed)=>keys.includes(away)||followed}
 const {rows}=plan.collect(data,{...selection([]),picks})
 assert.deepEqual(rows.map(x=>x.id),[id])
 const stored={[home]:{title:pair,kick:at,lead:30,os:true},[away]:{title:pair,kick:at,lead:10,sent:at},1234:{title:'다른 홈 vs 다른 원정',kick:at}}
 const saved=reminders.compact(stored,reminders.groups(data,stored,tv))
 assert.deepEqual(new Set(Object.keys(saved)),new Set([id,'1234']))
 assert.equal(reminders.due(saved[id],now),false)
 assert.equal(reminders.due(saved['1234'],now),true)
 const listing=[t,'official','spotv','https://www.spotvnow.co.kr/football/schedule','2026-12-28T18:10',pair,'paid']
 const guide=tv.compile(data,{matches:{[away]:listing}},people)
 assert.equal(guide.get(id).access,'paid')
 assert.equal(guide.get(id).matchup,'황인범 vs 송민규')
 assert.equal(guide.size,2)
 const original={pair,t,value:tv.observed({type:'unknown'})}
 const watches={[home]:{...original},[away]:{...original}}
 assert.equal(tv.changesFor(data,guide,watches,now).length,1)
 assert.deepEqual(Object.keys(watches),[id])
 assert.equal(tv.changesFor(data,guide,watches,now).length,0)
 data.events[id][0]='2026-12-30T19:00'
 assert.equal(tv.compile(data,{matches:{[away]:listing}},people).get(id).type,'unknown')
})
test('Two saved players share a single fixture and notification, without swallowing another simultaneous kickoff',()=>{
 const data=calendar(),players=[a,b],settings=options(players)
 assert.equal(plan.collect(data,selection(players)).rows.length,1)
 assert.equal(plan.collect(data,{...selection(players),clubs:['other']}).rows.length,2)
 const guide=tv.compile(data,{},people)
 assert.equal(tv.select(data,guide,{players,mine:true,view:'week'},now).length,1)
 assert.deepEqual(alerts.playerAlerts(settings,[[id,record]],now,undefined,data,tv).map(x=>x.id),[id])
 assert.deepEqual(alerts.playerAlerts(settings,[[id,record]],now,undefined,data,tv),[])
})
test('No inherited club events or alerts after departure. Registration dates are inclusive, explicit club selections remain active',()=>{
 const data=calendar(),prefs=options([former])
 assert.equal(plan.collect(data,selection([former])).rows.length,0)
 assert.deepEqual(alerts.playerAlerts(prefs,[[id,record]],now,undefined,data,tv),[])
 assert.deepEqual(prefs.players,[former])
 data.playerUntil={[a]:'2026-12-28'}
 data.playerSince={[b]:'2026-12-30'}
 const players=[a,b],guide=tv.compile(data,{},people),settings=options(players)
 assert.deepEqual(guide.get(id).names,[])
 assert.equal(plan.collect(data,selection(players)).rows.length,0)
 assert.equal(plan.collect(data,{...selection(players),clubs:['porto']}).rows.length,1)
 assert.equal(tv.select(data,guide,{players,mine:true,view:'week'},now).length,0)
 assert.equal(tv.select(data,guide,{player:a,view:'week'},now).length,0)
 assert.deepEqual(alerts.playerAlerts(settings,[[id,record]],now,undefined,data,tv),[])
 const history={}
 alerts.broadcastAlerts(settings,data,guide,tv,history,{},now)
 assert.deepEqual(history,{})
 data.playerUntil[a]=data.playerSince[b]='2026-12-29'
 assert.equal(plan.collect(data,selection(players)).rows.length,1)
 assert.equal(alerts.playerAlerts(settings,[[id,record]],now,undefined,data,tv).length,1)
 assert.equal(tv.compile(data,{},people).get(id).matchup,'황인범 vs 송민규')
})
