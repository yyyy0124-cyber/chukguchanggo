const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const source=fs.readFileSync('site-frame.js','utf8')
const supported=['132','133','138','209','141','9551']
const start=source.lastIndexOf(';(()=>',source.indexOf('window.ccKo44=value'))
const end=source.indexOf('})()',source.indexOf('window.ccPlayerName=value'))+4
const window={},document={documentElement:{lang:'ko'}}
vm.runInNewContext(source.slice(start,end),{window,document})
test('Korean names keep the Latin source for English mode',()=>{
 const examples=[['Erling Haaland','엘링 홀란'],['Lee Kang-In','이강인'],['Heung-Min Son','손흥민'],['Kim Min-Jae','김민재'],['Bukayo Saka','부카요 사카'],['손흥민','손흥민']]
 for(const [name,ko] of examples)assert.equal(window.ccPlayerName(name),ko)
 document.documentElement.lang='en'
 for(const [name] of examples)assert.equal(window.ccPlayerName(name),name)
 document.documentElement.lang='ko'
})
test('Squad, transfer and leaderboard player fields render in Hangul',()=>{
 const names=new Set()
 for(const file of fs.readdirSync('teams/data41').filter(f=>/^(?:other|\w+\.\d)\.json$/.test(f))){
  for(const team of Object.values(JSON.parse(fs.readFileSync('teams/data41/'+file)))){
   for(const row of [...team.roster,...team.moves])names.add(row[2])
  }
 }
 for(const league of Object.values(require('../teams/data41/season47/leaders.json'))){
  for(const board of league.boards)for(const row of board)names.add(row[3])
 }
 assert.ok(names.size>1000)
 for(const name of names){
  if(!/[a-z]/i.test(name))continue
  const ko=window.ccPlayerName(name)
  assert.match(ko,/[가-힣]/,name)
  assert.doesNotMatch(ko,/[a-z]/i,name)
 }
})
test('Cup model keeps scores separate, resolves club IDs and uses internal detail links',async()=>{
 const begin=source.indexOf('// Domestic cup fixtures share')
 const mocked=async url=>({ok:true,json:async()=>{
  const data=JSON.parse(fs.readFileSync('.'+url))
  if(url.endsWith('domestic.json')){
   assert.deepEqual(Object.keys(data).sort(),[...supported].sort())
   data['99999']={teams:{},games:[]}
  }
  return data
 }})
 vm.runInNewContext(source.slice(begin,source.indexOf('})()',begin)+4),{window,fetch:mocked,AbortSignal})
 const book=window.ccCupBook
 const data=await book.load()
 const games=book.fixtures(data)
 assert.deepEqual([...book.ids],supported)
 assert.deepEqual(Object.keys(data).sort(),[...supported].sort())
 assert.deepEqual(Object.keys(book.titles).sort(),[...supported].sort())
 assert.ok(games.length>0)
 assert.ok(games.every(g=>g.href==='/live/?cup='+g.id+'&match='+g.mid))
 const example={score:'1-1',names:['가','나'],decision:{extra:true,pens:[3,4]}}
 assert.equal(book.matchText(example),'가  1 – 1  나 · 승부차기 3–4')
 assert.equal(book.stage('3','133'),'32강')
 assert.equal(book.stage('2','209'),'32강')
 assert.equal(book.stage('8','9551'),'16강')
 const rows=book.fixtures(data,teams=>teams.some(t=>t[1]==='arsenal'))
 assert.ok(rows.every(g=>g.names.includes('아스널')))
 assert.equal(window.ccPlayerName('Matthijs de Ligt'),'마테이스 더 리흐트')
})
test('Honours cover supported cups, use final years and retain joint leaders',()=>{
 const h=require('../pulse/cup-honours.json')
 assert.deepEqual(Object.keys(h).sort(),[...supported].sort())
 for(const item of Object.values(h)){
  assert.match(item.source,/^https:\/\//)
  assert.ok(item.years.every(([year,team],i)=>/[가-힣]/.test(team)&&(!i||year<=item.years[i-1][0])))
 }
 for(const team of ['포항스틸러스','전북현대'])assert.equal(h[9551].years.filter(([y,n])=>y<=2025&&n===team).length,6)
})
