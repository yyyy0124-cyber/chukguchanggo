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
 raw=pages={...raw,8100011:{...row('05:46','47′',[1,0]),clockDelayed:true}}
 await api.refresh()
 assert.equal(api.records()[8100011].clock,'47′')
 raw=pages={...raw,8100011:{...row('06:26','HT',[1,0]),firstHalfEndMinute:47}}
 await api.refresh()
 assert.equal(status(api.records()[8100011]),'하프타임')
})

test('Cup kickoff: compare Pages when pre-match raw data misses the latest XI',async()=>{
 const noop=()=>{}
 const row={t:'2026-12-19T02:00',a:'1',b:'2',c:'x133',names:['Home','Away'],
  state:'pre',events:[],stats:[],out:[],kr:[],score:[],clock:'',checked:'2026-12-19T01:51+09:00'}
 const side=n=>['4-4-2',Array.from({length:11},(_,i)=>[String(i+1),n+i])]
 const fresh={...row,checked:'2026-12-19T01:56+09:00',l:[side('A'),side('B')]}
 const box={window:{addEventListener:noop},document:{querySelector:()=>null,querySelectorAll:()=>[],
  addEventListener:noop,dispatchEvent:noop,getElementById:()=>null},setInterval:noop,Event,AbortSignal,
  Date:class extends Date{static now(){return Date.parse('2026-12-19T01:58:34+09:00')}},
  fetch:async url=>({ok:true,headers:{has:()=>false},json:async()=>({_meta:{form:{}},8100011:url.startsWith('/')?fresh:row})})}
 for(const name of ['health56','lineups'])vm.runInNewContext(fs.readFileSync('pulse/'+name+'.js','utf8'),box)
 await box.window.ccLineups.ready
 assert.equal(box.window.ccLineups.records()[8100011].l?.length,2)
})

test('Live cup game: compare main after two delayed minutes even if Pages is not five minutes old',async()=>{
 const noop=()=>{}, at=hm=>'2026-12-19T'+hm+':00+09:00'
 const row={t:'2026-12-19T02:00',a:'1',b:'2',c:'x133',names:['Home','Away'],
  state:'in',events:[],stats:[],out:[],kr:[],score:[0,0],clock:'4′',checked:at('02:04')}
 const store=new Map(), storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
 let visits=0, now='02:07'
 const box={window:{addEventListener:noop,ccPulse:{games:{8100012:[row.t,row.a,row.b,[],row.c]}}},
  document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,dispatchEvent:noop,
  getElementById:()=>null},setInterval:noop,Event,AbortSignal,sessionStorage:storage,localStorage:storage,
  Date:class extends Date{static now(){return Date.parse(at(now))}},
  fetch:async url=>{
   const api=url.startsWith('https://api.github.com/')
   if(api)visits++
   const match=api?{...row,clock:'7′',score:[0,1],checked:at('02:06')}:row
   return {ok:true,headers:{has:()=>false},json:async()=>({_meta:{form:{}},8100012:match})}
  }}
 for(const name of ['health56','lineups'])vm.runInNewContext(fs.readFileSync('pulse/'+name+'.js','utf8'),box)
 const api=box.window.ccLineups
 await api.ready
 assert.equal(api.records()[8100012].score.join('-'),'0-1')
 now='02:08'
 await api.refresh()
 assert.equal(visits,1)
 assert.equal(api.records()[8100012].score.join('-'),'0-1')
})

test('Cup match: share the newer mirror with existing and newly opened tabs during cooldown',async()=>{
 const noop=()=>{},at=hm=>'2026-12-19T'+hm+':00+09:00'
 const row={t:'2026-12-19T02:00',a:'1',b:'2',c:'x133',names:['Home','Away'],
  state:'in',events:[],stats:[],out:[],kr:[],score:[1,0],clock:'HT',checked:at('03:01')}
 const latest={...row,clock:'47′',period:2,checked:at('03:04')}
 const store=new Map(),listeners=[]
 let now='03:02',visits=0
 async function openTab(){
  const box={window:{ccPulse:{games:{8100011:[row.t,row.a,row.b,[],row.c]}},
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
    return {ok:true,headers:{has:()=>false},json:async()=>({_meta:{form:{}},8100011:api?latest:row})}
   }}
  for(const name of ['health56','lineups'])vm.runInNewContext(fs.readFileSync('pulse/'+name+'.js','utf8'),box)
  await box.window.ccLineups.ready
  return ()=>box.window.ccLineups.records()[8100011].clock
 }
 const home=await openTab()
 assert.equal(home(),'HT')
 now='03:05'
 const cup=await openTab(),detail=await openTab()
 assert.deepEqual([home(),cup(),detail()],['47′','47′','47′'])
 assert.equal(visits,1)
})

test('late same-minute mirror corrections win, including when the scoreboard still shows a revoked goal',async()=>{
 const noop=()=>{},start=Date.parse('2030-04-03T10:00:00Z')
 const iso=second=>new Date(start+second*1000).toISOString()
 const now=start+360000+50000
 const game=['2030-04-03T19:00','a','b',[],'test']
 const primary={t:game[0],a:'a',b:'b',c:'test',names:['Home','Away'],source:'FotMob',u:'/matches/demo#123',
  checked:iso(360),collectedAt:iso(370),state:'in',clock:'6′',out:[],kr:[],score:[1,0],complete:true,
  stats:[[0,'2','<TBD>']],events:[[5,0,0,'득점','<TBD>','&lt;TBD&gt;']]}
 const fast={state:'in',score:'1 – 0',time:'6′',stamp:now,log:[['5′','득점','<TBD>',0]],names:primary.names,league:'Test'}
 let storage
 const box={window:{ccPulse:{games:{123:game}},ccLive:{games:{123:game},active:new Map([['123',fast]])},
    addEventListener:(key,f)=>{if(key==='storage')storage=f},
    ccPlayerName:v=>v==='<TBD>'?'<트브드>':v},
  document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,dispatchEvent:noop,
    getElementById:()=>null},setInterval:noop,Event,AbortSignal,
  Date:class extends Date{static now(){return now}},
  fetch:async()=>({ok:true,headers:{has:()=>false},json:async()=>({_meta:{form:{}},123:primary})})}
 for(const name of ['lineups','day'])vm.runInNewContext(fs.readFileSync('pulse/'+name+'.js','utf8'),box)
 const {ccLineups:api,ccDay:day}=box.window
 await api.ready
 const get=()=>day.snapshot().get('123')
 assert.equal(get().events[0][4],'')
 assert.equal(get().events[0][5],'')
 assert.equal(get().fastEvents[0][4],'')
 assert.equal(get().eventChecked,primary.checked)
 const sync=row=>storage({key:'cc.mirrorMatches',newValue:JSON.stringify({at:now,rows:{123:row}})})
 sync({...primary,collectedAt:iso(385),events:[[5,0,0,'득점','선수 A','']]})
 assert.equal(get().fastEvents[0][4],'선수 A')
 const cancel={...primary,collectedAt:iso(395),observations:[[iso(395),'득점 취소','5′','선수 A',1]],score:[0,0],events:[]}
 sync(cancel)
 assert.equal(get().score.join('-'),'0-0')
 assert.equal(day.preferFast(cancel,{...fast,state:'post'}),false)
 sync(primary)
 await api.refresh()
 assert.equal(get().score.join('-'),'0-0')
 assert.equal(get().events.length,0)
 assert.equal(day.preferFast(cancel,{...fast,stamp:start+500000,time:'8′'}),true)
})

test('one live request per ten seconds even after a slow response, none while hidden',async()=>{
 const noop=()=>{},start=Date.parse('2030-04-03T10:05:00Z')
 const game=['2030-04-03T19:00','a','b',[],'test']
 const row={t:game[0],a:'a',b:'b',c:'test',names:['Home','Away'],source:'FotMob',u:'/matches/demo#123',
  checked:new Date(start).toISOString(),collectedAt:new Date(start).toISOString(),state:'in',
  clock:'5′',out:[],kr:[],score:[0,0],complete:true,stats:[],events:[]}
 let now=start,interval
 const requests=[]
 const box={window:{ccPulse:{games:{123:game}},addEventListener:noop},
  document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,dispatchEvent:noop,getElementById:()=>null},
  setInterval:(callback,ms)=>{interval=ms},Event,AbortSignal,Date:class extends Date{static now(){return now}},
  fetch:async url=>{
   requests.push(url);now+=2100
   const meta=url.includes('/live146/')?{live146:1,publishedAt:new Date(now).toISOString()}:{form:{}}
   return {ok:true,headers:{has:()=>false},json:async()=>({_meta:meta,123:row})}
  }}
 vm.runInNewContext(fs.readFileSync('pulse/lineups.js','utf8'),box)
 const api=box.window.ccLineups
 await api.ready
 assert.equal(interval,10000)
 now=start+5000;await api.tick()
 assert.equal(requests.length,2) // Complete base + live overlay only at startup.
 assert.equal(requests.filter(url=>url.includes('/lineups.json?')).length,1)
 const slots=()=>requests.filter(url=>url.includes('/live146/'))
 assert.equal(slots().length,1)
 now=start+10000;await api.tick()
 assert.equal(requests.length,3)
 assert.equal(new Set(slots()).size,2)
 box.document.hidden=true;now=start+20000;await api.tick()
 assert.equal(requests.length,3)
 box.document.hidden=false;await api.tick()
 assert.equal(requests.length,4)
 assert.equal(new Set(slots()).size,3)
 now=start+70000;await api.tick()
 const mirrors=()=>requests.filter(u=>u.startsWith('https://api.github.com/')).length
 assert.equal(mirrors(),1)
 now=start+90000;await api.tick()
 assert.equal(mirrors(),1)
})
