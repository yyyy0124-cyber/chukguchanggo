const test = require('node:test')
const assert = require('node:assert/strict')
const { collect, overlaps, move, span, dateOf } = require('../pulse/planner.js')
const { due, offset, kst } = require('../pulse/remind.js')

test('Calendar weeks cross years and month movement clamps to the last valid day', () => {
  assert.deepEqual(span('2027-01-01', 'week'), ['2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02'])
  assert.equal(move('2028-01-31', 'month', 1), '2028-02-29')
  assert.equal(move('2027-03-31', 'month', -1), '2027-02-28')
  assert.equal(move('2026-12-31', 'day', 1), '2027-01-01')
  assert.equal(span('2027-05-15', 'month').length, 42)
  assert.deepEqual(span('2026-12-16', 'day'), ['2026-12-16'])
})
test('Two players, both club selections and a competition still produce a single match', () => {
  const data = { teams: {1:['A','a'],2:['B','b']}, players:{p:'1',q:'1'}, leagues:{c:'컵'},
    events:{m:['2026-12-16T21:00','1','2','c','','A vs B','/'],s:['2026-12-15T23:00','1','4','d','','A vs D','/'],x:['2026-12-16T21:00','3','4','d','','C vs D','/']} }
  for(const clubs of [[],['a','b']]){
    const {rows}=collect(data,{clubs,players:['p','q'],comps:['c']})
    assert.deepEqual(rows.map(g=>g.id), ['s','m'])
    assert.equal(rows[1].league, '컵')
  }
})
test('Korean midnight and conflicts respect two hours, cancellations and unknown times', () => {
  const a=kst('2026-12-16T23:00')
  assert.equal(dateOf(a+3600000),'2026-12-17')
  assert.equal(a,Date.parse('2026-12-16T14:00Z'))
  const rows=[{id:'a',ms:a},{id:'b',ms:a+7199999},{id:'c',ms:a+14399999},{id:'d',ms:a+7200000,state:'cancelled'},{id:'e',ms:NaN}]
  assert.deepEqual([...overlaps(rows)],['a','b'])
})
test('Only eligible unsent alerts are shown inside the requested window', () => {
  assert.equal(offset(20),60)
  for(const lead of [10,30,60]){
    const kick=lead*60000
    assert.equal(due({lead,kick},0),true)
    assert.equal(due({lead,kick},-1),false)
    assert.equal(due({lead,kick},kick),false)
    for(const block of [{sent:kick},{suspended:true},{start:true},{done:true}])assert.equal(due({lead,kick,...block},0),false)
    assert.equal(due({lead,kick,sent:kick-3600000},0),true)
  }
})
