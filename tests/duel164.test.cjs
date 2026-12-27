'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const alerts=require('../pulse/alerts93.js')
const tv=require('../pulse/broadcast.js')
const priority=require('../pulse/priority129.js')
const planner=require('../pulse/planner.js')
const reminder=require('../pulse/remind.js')
const id='5887722',a='hwang-in-beom',b='song-min-kyu',names=['FC 포르투','CD 나시오날']
const t='2026-12-29T05:45',kick=tv.kick(t),pair=names.join(' vs ')
const book={teams:{9773:[names[0],'porto'],10214:[names[1],'nacional']},leagues:{},
 players:{[a]:'9773',[b]:'10214'},aliases:{p164a:id,p164b:id},
 events:{[id]:[t,'9773','10214','61','',pair,'/match/?day='+id]}}
const prefs={kinds:alerts.kinds,lead:30,quiet:false,broadcast:true}
const lineup=[[0,'623698','황인범',names[0],a,'선발'],[1,'927102','송민규',names[1],b,'선발']]
const match={t,names,c:'x61',a:'9773',b:'10214',kr:lineup,state:'pre',l:true,checked:new Date(kick-600000).toISOString()}
test('two followed players produce one home item, calendar event and kickoff reminder',()=>{
 const duel={id:a,ids:[a,b],t,phase:'next',favorite:true}
 const later={id:b,phase:'next',favorite:true,t:'2027-01-02T03:00'}
 assert.deepEqual(priority.select([later,duel],'2026-12-27','2026-12-28'),[duel])
 const {rows}=planner.collect(book,{players:[a,b],clubs:[],comps:[]})
 assert.equal(rows.length,1)
 const stored=Object.fromEntries([id,'p164a','p164b'].map(key=>[key,{title:pair,kick,lead:30}]))
 const folded=reminder.compact(stored,reminder.groups(book,stored,tv,{[id]:match}))
 assert.deepEqual(Object.keys(folded),[id])
})
test('a single notification includes both players; explicit match subscription owns the event',()=>{
 const o={players:[b,a],prefs,playerSince:kick-7200000,games:{}}
 const now=kick-600000
 const poll=()=>alerts.playerAlerts(o,[[id,match]],now,()=>true,book,tv)
 const notices=poll()
 assert.equal(notices.length,1)
 assert.equal(notices[0].lines.filter(line=>line.includes('경기 시작')).length,1)
 assert.equal(notices[0].lines.filter(line=>line.includes('선발 명단')).length,1)
 for(const p of lineup)assert.ok(notices[0].lines.includes(p[2]+' 선발'))
 assert.deepEqual(poll(),[])
 delete o.playerGames
 o.games[id]={t,names}
 assert.deepEqual(poll(),[])
 const events=alerts.step(o.games[id],match,prefs,now)
 assert.equal(events.filter(e=>e.kind==='player').length,2)
 assert.equal(events.filter(e=>e.kind==='start').length,1)
 assert.deepEqual(alerts.step(o.games[id],match,prefs,now),[])
})
test('both players, the match and its viewing notice do not multiply broadcast changes',()=>{
 const o={players:[a,b],prefs,playerSince:kick-7200000,games:{[id]:{t,names}}}
 const history={},now=kick-3600000
 const poll=matches=>alerts.broadcastAlerts(o,book,tv.compile(book,{matches},[]),tv,history,{},now)
 const official={[id]:[t,'official','spotv','https://www.spotvnow.co.kr/football/schedule','2026-12-29T04:44',pair,'paid']}
 assert.deepEqual(poll({}),[])
 assert.equal(poll(official).length,1)
 assert.deepEqual(poll(official),[])
})
