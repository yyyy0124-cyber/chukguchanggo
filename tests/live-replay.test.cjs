const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')

test('Bayern: use the verified XI only for the same player, kickoff and side',()=>{
 const game={kickoff:'2026-12-19T04:30:00+09:00',opponent:'베르더 브레멘',venue:'홈',source:'https://example.org/'}
 const player={id:'kim-min-jae',name:'김민재',club:'바이에른 뮌헨',fixtures:[game]}
 const row={t:'2026-12-19T04:30',source:'FotMob',u:'/matches/werder-bremen-vs-bayern-munchen/2u459n#5881262',
   kr:[[0,'828159',player.name,player.club,player.id,'선발']],state:'pre'}
 const box={window:{ccLineups:{records:()=>({5881262:row})}}}
 const src=fs.readFileSync('players/fixtures.js','utf8').split('(function initFixtures')[0]
 vm.runInNewContext(src+'window.testTools=fixtureTools()})()',box)
 const view=()=>box.window.testTools.individual(player,Date.parse(game.kickoff)-900000)
 assert.match(view(),/김민재<small>선발/)
 row.kr[0][0]=1
 assert.match(view(),/출전 미확정/)
 row.kr[0][0]=0
 row.t='2026-12-20T04:30'
 assert.match(view(),/출전 미확정/)
})

test('Dec 18: compare live feeds per match, keep the equalizer and protect HT transitions',async()=>{
 const at=hm=>'2026-12-18T'+hm+':00+09:00'
 const row=(checked,clock,score)=>({t:'2026-12-18T05:00',a:'1',b:'2',c:'x10216',names:['Home','Away'],
   state:'in',events:[],stats:[],out:[],kr:[],checked:at(checked),clock,score})
 const meta={form:{}}
 let raw={_meta:meta,6112407:row('06:15','HT',[0,0]),6112409:row('06:20','61′',[0,1])}
 let pages={_meta:meta,6112407:row('06:20','55′',[0,0]),6112409:row('06:25','66′',[1,1])}
 const noop=()=>{}
 let now='06:26'
 const box={window:{addEventListener:noop},document:{querySelector:()=>null,querySelectorAll:()=>[],
   addEventListener:noop,dispatchEvent:noop,getElementById:()=>null},setInterval:noop,Event,AbortSignal,
   Date:class extends Date{static now(){return Date.parse(at(now))}},
   fetch:async url=>({ok:true,headers:{has:()=>false},json:async()=>url.startsWith('/')?pages:raw})}
 const run=name=>vm.runInNewContext(fs.readFileSync('pulse/'+name+'.js','utf8'),box)
 run('health56')
 run('lineups')
 const api=box.window.ccLineups
 await api.ready
 assert.equal(api.records()[6112407].clock,'55′')
 assert.equal(api.records()[6112409].score.join('-'),'1-1')
 raw={...raw,6112407:row('06:25','65′',[0,0])}
 await api.refresh()
 assert.equal(api.records()[6112407].clock,'65′')
 assert.equal(api.records()[6112409].clock,'66′')
 now='06:27'
 pages={...pages,6112407:row('06:26','HT',[0,0])}
 await api.refresh()
 assert.equal(api.records()[6112407].clock,'65′')
 assert.equal(api.records()[6112407].clockDelayed,true)
 run('day')
 const status=box.window.ccDay.status
 assert.equal(status({...row('06:26','Pen',[2,2]),livePens:[1,1]}),'LIVE 승부차기 1 – 1')
 assert.equal(status({...row('06:26','',[2,2]),state:'post',decision:{shootout:true,pens:[5,3]}}),'종료 · 승부차기 5 – 3')
 assert.equal(status(row('06:20','55′',[0,0])),'갱신 대기')
 assert.equal(status(row('06:25','HT',[0,0])),'하프타임')
 assert.match(status(row('06:25','45+3′',[0,0])),/45\+3/)
 assert.equal(status(api.records()[6112407]),'경기 시간 재확인 중')
 raw=pages={...raw,6839081:{...row('05:46','47′',[1,0]),clockDelayed:true}}
 await api.refresh()
 assert.equal(api.records()[6839081].clock,'47′')
 raw=pages={...raw,6839081:{...row('06:26','HT',[1,0]),firstHalfEndMinute:47}}
 await api.refresh()
 assert.equal(status(api.records()[6839081]),'하프타임')
})

test('Nice vs Toulouse: compare Pages when pre-match raw data misses the latest XI',async()=>{
 const noop=()=>{}
 const row={t:'2026-12-19T02:00',a:'9831',b:'9941',c:'x134',names:['Nice','Toulouse'],
  state:'pre',events:[],stats:[],out:[],kr:[],score:[],clock:'',checked:'2026-12-19T01:51+09:00'}
 const side=n=>['4-4-2',Array.from({length:11},(_,i)=>[String(i+1),n+i])]
 const fresh={...row,checked:'2026-12-19T01:56+09:00',l:[side('A'),side('B')]}
 const box={window:{addEventListener:noop},document:{querySelector:()=>null,querySelectorAll:()=>[],
  addEventListener:noop,dispatchEvent:noop,getElementById:()=>null},setInterval:noop,Event,AbortSignal,
  Date:class extends Date{static now(){return Date.parse('2026-12-19T01:58:34+09:00')}},
  fetch:async url=>({ok:true,headers:{has:()=>false},json:async()=>({_meta:{form:{}},6839081:url.startsWith('/')?fresh:row})})}
 for(const name of ['health56','lineups'])vm.runInNewContext(fs.readFileSync('pulse/'+name+'.js','utf8'),box)
 await box.window.ccLineups.ready
 assert.equal(box.window.ccLineups.records()[6839081].l?.length,2)
})

test('Reims: compare main after two delayed minutes even if Pages is not five minutes old',async()=>{
 const noop=()=>{}, at=hm=>'2026-12-19T'+hm+':00+09:00'
 const row={t:'2026-12-19T02:00',a:'1',b:'2',c:'x134',names:['Reims','Rouen'],
  state:'in',events:[],stats:[],out:[],kr:[],score:[0,0],clock:'4′',checked:at('02:04')}
 const store=new Map(), storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
 let visits=0, now='02:07'
 const box={window:{addEventListener:noop,ccPulse:{games:{6839099:[row.t,row.a,row.b,[],row.c]}}},
  document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,dispatchEvent:noop,
  getElementById:()=>null},setInterval:noop,Event,AbortSignal,sessionStorage:storage,localStorage:storage,
  Date:class extends Date{static now(){return Date.parse(at(now))}},
  fetch:async url=>{
   const api=url.startsWith('https://api.github.com/')
   if(api)visits++
   const match=api?{...row,clock:'7′',score:[0,1],checked:at('02:06')}:row
   return {ok:true,headers:{has:()=>false},json:async()=>({_meta:{form:{}},6839099:match})}
  }}
 for(const name of ['health56','lineups'])vm.runInNewContext(fs.readFileSync('pulse/'+name+'.js','utf8'),box)
 const api=box.window.ccLineups
 await api.ready
 assert.equal(api.records()[6839099].score.join('-'),'0-1')
 now='02:08'
 await api.refresh()
 assert.equal(visits,1)
 assert.equal(api.records()[6839099].score.join('-'),'0-1')
})

test('Nice: share the newer mirror with existing and newly opened tabs during cooldown',async()=>{
 const noop=()=>{},at=hm=>'2026-12-19T'+hm+':00+09:00'
 const row={t:'2026-12-19T02:00',a:'9831',b:'9941',c:'x134',names:['Nice','Toulouse'],
  state:'in',events:[],stats:[],out:[],kr:[],score:[1,0],clock:'HT',checked:at('03:01')}
 const latest={...row,clock:'47′',period:2,checked:at('03:04')}
 const store=new Map(),listeners=[]
 let now='03:02',visits=0
 async function openTab(){
  const box={window:{ccPulse:{games:{6839081:[row.t,row.a,row.b,[],row.c]}},
    addEventListener:(key,f)=>{if(key==='storage')listeners.push(f)}},
   document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,dispatchEvent:noop,
    getElementById:()=>null},setInterval:noop,Event,AbortSignal,
   localStorage:{getItem:k=>store.get(k),setItem:(key,newValue)=>{
    store.set(key,newValue);for(const f of listeners)f({key,newValue})
   }},
   Date:class extends Date{static now(){return Date.parse(at(now))}},
   fetch:async url=>{
    const api=url.startsWith('https://api.github.com/')
    if(api)visits++
    return {ok:true,headers:{has:()=>false},json:async()=>({_meta:{form:{}},6839081:api?latest:row})}
   }}
  for(const name of ['health56','lineups'])vm.runInNewContext(fs.readFileSync('pulse/'+name+'.js','utf8'),box)
  await box.window.ccLineups.ready
  return ()=>box.window.ccLineups.records()[6839081].clock
 }
 const home=await openTab()
 assert.equal(home(),'HT')
 now='03:05'
 const cup=await openTab(),detail=await openTab()
 assert.deepEqual([home(),cup(),detail()],['47′','47′','47′'])
 assert.equal(visits,1)
})
