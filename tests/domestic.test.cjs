const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const source=fs.readFileSync('site-frame.js','utf8')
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
