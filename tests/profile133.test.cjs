const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const {paths,update}=require('../_editorial/profile133.cjs')
const core=require('../players/overseas.json').players
const {regular}=require('../players/league163.js')
const records=require('../records/season135.json').players
const atlas=require('../players/atlas/pool.json').players.filter(p=>p.kr).map(p=>regular(p,records))
const roster=[...core,...atlas.map(p=>({id:p.id,goals:p.stats[1],assists:p.stats[2]}))]
const files=paths(core,atlas)
const html=p=>readFileSync(join(__dirname,'..',files.get(p.id)),'utf8').replaceAll('\r\n','\n')

test('Each published overseas profile carries the same league figures, match dates and form as its latest source',()=>{
 assert.equal(files.size,core.length+atlas.length)
 for(const p of [...core,...atlas]){
  const page=html(p),fresh=update(page,p,roster)
  assert.equal(fresh===page,true,'Outdated profile '+p.id+'; run node _editorial/profile133.cjs')
  assert.ok(page.includes('data-checked="'+p.checked+'"'))
  assert.equal(page.split('/players/season/?player='+p.id+'"').length,2)
  const last=p.form?.games?.[0]?.date||''
  assert.ok(page.includes('data-latest="'+last+'"'))
  if(p.kr){
   assert.ok(page.includes('출전<b>'+(p.stats[0]??'–')+'</b>'))
   assert.ok(page.includes('선발<b>'+(p.profile.starts??'–')+'</b>'))
  }else{
   assert.ok(page.includes('출전<strong>'+(p.starts+p.subs)+'</strong>'))
   assert.ok(page.includes('골<strong>'+p.goals+'</strong>'))
   assert.ok(page.includes('도움<strong>'+p.assists+'</strong>'))
   if(last)assert.ok(page.includes('data-row="'+last+'"'))
  }
 }
})
test('MLS playoff totals cannot replace a missing or mismatched regular season',()=>{
 const player={id:'7',kr:true,profile:{team:42,starts:20},season:'2026',league:'Major League Soccer',checked:'2026-12-27',stats:[29,4,2,1381]}
 const line={numbers:[25,3,2],minutes:1239,starts:null,source:'games',name:'MLS'}
 const get=opts=>regular(player,{7:{scope163:{period:'42@2026',day:player.checked,league:line,...opts}}})
 assert.deepEqual(get().stats,[25,3,2,1239])
 assert.equal(get().profile.starts,null)
 for(const bad of [{period:'43@2026'},{period:'42@2025'},{day:'2026-12-26'},{league:null}]){
  assert.deepEqual(get(bad).stats,[null,null,null,null])
 }
 const other={...player,kr:false}
 assert.equal(regular(other,{}),other)
})
test('Rendering is idempotent and leaves titles, footer and surrounding markup intact',()=>{
 const player=core.find(p=>p.id==='hwang-hee-chan')
 const before=html(player)
 const updated={...player,goals:player.goals+1,news:[{...player.news[0],title:'<b>공식</b> & 보도',url:'javascript:void(0)'}]}
 const players=roster.map(p=>p.id===updated.id?updated:p)
 const after=update(before,updated,players)
 assert.ok(after.includes('골<strong>'+updated.goals+'</strong>'))
 assert.ok(after.includes('&lt;b&gt;공식&lt;/b&gt; &amp; 보도'))
 assert.ok(!after.includes('javascript:void'))
 assert.ok(after===update(after,updated,players))
 assert.ok(before.split('<div id="results"')[0]===after.split('<div id="results"')[0])
 assert.ok(before.split('<details class="pf-roster">')[1]===after.split('<details class="pf-roster">')[1])
})
test('Bad input cannot redirect a write, overwrite unrelated HTML, or replace newer confirmed results',()=>{
 const p=core[0],page=html(p)
 assert.throws(()=>paths([{...p,id:'../index'}],atlas),/identifier/)
 assert.throws(()=>paths([p,p],atlas),/identifier/)
 assert.throws(()=>update(page.replace('id="results"','id="wrong"'),p,roster),/template/)
 assert.throws(()=>update(page,{...p,checked:'1999-12-31'},roster),/stale/)
 assert.throws(()=>update(page,{...p,goals:-1},roster),/Unverified/)
})
