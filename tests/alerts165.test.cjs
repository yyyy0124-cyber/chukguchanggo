'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const alerts=require('../pulse/alerts93.js')
const reminder=require('../pulse/remind.js')
const tv=require('../pulse/broadcast.js')
const id='5868201',slug='lee-kang-in'
const names=['아틀레티코 마드리드','레알 소시에다드'],title=names.join(' vs ')
const t='2027-01-17T22:00',kick=alerts.clock(t),later='2027-01-21T03:00',start=alerts.clock(later)
const prefs={lead:30,quiet:false,kinds:['start','lineup','player']}
const now=kick-15*60000
const book=(when=t,state='')=>({aliases:{p123:id},players:{[slug]:'9906'},events:{
 [id]:[when,'9906','8560','87',state,title,'/match/?fixture='+id]
}})
const record=when=>({names,t:when,state:'pre',a:'9906',b:'8560',l:true,
 checked:new Date(alerts.clock(when)-15*60000).toISOString(),kr:[[0,'940976','이강인',names[0],slug,'선발']]})
test('paused and date-only games silence all three local alert sources and keep the same subscription',()=>{
 for(const state of ['pending','tbd','cancelled','postponed','']){
  const calendar=book(state?t:t.slice(0,10),state)
  const g={t,names},r=record(t)
  const o={players:[slug],prefs,playerSince:now-3600000}
  const saved={p123:{title,kick,lead:30,os:false}}
  const one=reminder.align(reminder.compact(saved,reminder.groups(calendar,saved,tv)),calendar)
  assert.deepEqual(Object.keys(one),[id])
  assert.equal(reminder.due(one[id],now),false)
  assert.equal(alerts.reschedule(g,id,r,calendar),false)
  assert.deepEqual(alerts.step(g,r,prefs,now),[])
  assert.deepEqual(alerts.playerAlerts(o,[[id,r]],now,undefined,calendar,tv),[])
  // A page without a full calendar cannot silently reactivate a paused game.
  assert.equal(alerts.reschedule(g,id,r,null),false)
  assert.equal(alerts.reschedule(g,id,r,{...book(),saved:true}),false)
  assert.equal(alerts.reschedule(g,id,r,book()),true)
  assert.equal(alerts.step(g,r,prefs,now).filter(e=>e.kind==='start').length,1)
  assert.deepEqual(alerts.step(g,r,prefs,now),[])
  assert.equal(reminder.due(reminder.align(one,book())[id],now),true)
 }
})
test('a confirmed move overrides the stale lineup, keeps the selected lead, and rearms exactly once',()=>{
 const calendar=book(later)
 const o={players:[slug],prefs,playerSince:now-3600000}
 const g={names,t,seen:['start','xi'],sample145:now,goals96:[[]],url:'/live/?date=2027-01-17'}
 const old=record(t),next=record(later),due=start-15*60000
 const stored={[id]:{kick,title,lead:30,sent:kick,lineup:true,start:true,done:true,os:false}}
 const one=reminder.align(stored,calendar)
 assert.deepEqual(Object.keys(one),[id])
 assert.deepEqual(one[id],{title,lead:30,os:false,kick:start,url:'/match/?fixture='+id})
 assert.equal(reminder.due(one[id],now),false)
 assert.equal(reminder.due(one[id],due),true)
 one[id].sent=start
 assert.equal(reminder.due(reminder.align(one,calendar)[id],due),false)
 assert.ok(alerts.reschedule(g,id,old,calendar))
 assert.equal(g.t,later)
 assert.equal(g.url,'/match/?fixture='+id)
 assert.equal(g.sample145,undefined)
 assert.deepEqual(alerts.step(g,old,prefs,now),[])
 assert.deepEqual(alerts.playerAlerts(o,[[id,old]],now,undefined,calendar,tv),[])
 assert.equal(alerts.playerAlerts(o,[[id,next]],due,undefined,calendar,tv).length,1)
 assert.equal(alerts.step(g,next,prefs,due).filter(e=>e.kind==='start').length,1)
 assert.ok(alerts.reschedule(g,id,old,calendar))
 assert.deepEqual(alerts.step(g,next,prefs,due),[])
})
test('a lineup hold without a calendar row cannot fire a stale notification or erase a sent flag',()=>{
 const holds={[id]:'pending'},g={names,t,seen:['start']},r=record(t)
 const saved={[id]:{title,kick,lead:30}}
 const o={players:[slug],prefs,playerSince:now-3600000}
 assert.equal(alerts.reschedule(g,id,r,{events:{}},holds),false)
 assert.equal(reminder.due(reminder.align(saved,null,holds)[id],now),false)
 assert.deepEqual(alerts.playerAlerts(o,[[id,r]],now,undefined,null,tv,holds),[])
 assert.ok(alerts.reschedule(g,id,r,book()))
 assert.equal(alerts.step(g,r,prefs,now).some(e=>e.kind==='start'),false)
})
test('a delayed first calendar read blocks the old kickoff, then an older match feed cannot reset it',async()=>{
 const source=require('node:fs').readFileSync(require.resolve('../pulse/notify93.js'),'utf8')
 const current={now},listeners={},notices=[]
 const store=new Map([['cc.events93',JSON.stringify({games:{[id]:{names,t}},prefs})]])
 const localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
 const document={readyState:'complete',querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null,
  addEventListener:(name,fn)=>{listeners[name]=fn},body:{append(){}},createElement:()=>({
   setAttribute(){},append(node){notices.push(node.textContent)}
  })}
 let release
 const schedule=new Promise(resolve=>{release=resolve})
 const window={ccAlerts93:alerts,ccDay:{snapshot:()=>new Map([[id,record(t)]])},
  ccBroadcast:{json:()=>schedule},ccMatchPicks:{},addEventListener(){}}
 require('node:vm').runInNewContext(source,{window,document,localStorage,navigator:{},
  Date:{now:()=>current.now},setInterval(){},setTimeout(){}})
 const settings=()=>window.ccNotify93.settings().games
 assert.equal(notices.length,0)
 release(book(t,'postponed'))
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(settings()[id].suspended,true)
 assert.equal(notices.length,0)
 current.now=start-15*60000
 window.ccMatchPicks.schedule=book(later)
 listeners['cc-match-picks']()
 listeners['cc-day']()
 assert.deepEqual(Object.keys(settings()),[id])
 assert.equal(settings()[id].t,later)
 assert.equal(notices.length,1)
 assert.match(notices[0],/경기 시작 15분 전/)
 assert.doesNotMatch(notices[0],/선발/)
})
