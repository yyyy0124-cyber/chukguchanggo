const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const json=file=>JSON.parse(read(file))
function load(name,file){
 const ctx={window:{}}
 require('node:vm').runInNewContext(read(file),ctx)
 return ctx.window[name]
}
const teams=load('ccClubs30','teams/roster30.js')
const tables=load('ccTables28','tables28.js')
const all=json('match/games.json')
const leagues=load('ccLeagueData','league-data.js').leagues
test('League standings point to unique, searchable club pages',()=>{
 const map=read('sitemap.xml'),index=json('discovery-index.json'),directory=read('teams/index.html')
 for(const [code,rows] of Object.entries(tables.rows)){
  for(const row of rows){
   const clubs=Object.keys(teams).filter(id=>teams[id].uid===row[5]&&teams[id].code===code)
   assert.equal(clubs.length,1,row[0])
   assert.equal(teams[clubs[0]].short,row[0])
  }
 }
 for(const id of Object.keys(teams)){
  const route='/teams/'+id+'/'
  const html=read(route+'index.html')
  assert.ok(map.includes('https://chukguchanggo.com'+route+'</loc>'),id)
  assert.ok(directory.includes('href="'+route+'"'),id)
  assert.ok(html.includes('data-team="'+id+'"'),id)
  assert.equal(index.filter(item=>item.url===route).length,1,id)
  for(const [,key] of html.matchAll(/href="\/match\/\?game=(\w+)"/g)){
   assert.ok(all[key]&&all[key].slice(1,3).includes(id),id+' '+key)
  }
 }
})
test('Schedules, results, recent form and lineups use the correct fixtures',()=>{
 const byLeague={}
 for(const league of leagues){
  byLeague[league.id]=json('match/'+league.id+'.json')
  for(const [date,a,b,x,y,,id] of [...league.next,...league.results]){
   const [t,home,away,scores]=all[id]
   assert.equal(teams[home].short,a)
   assert.equal(teams[away].short,b)
   assert.equal(scores.length?t.slice(5,10).replace('-','.'):t,date)
   if(scores.length)assert.deepEqual(scores,[x,y])
  }
 }
 for(const [k,[when,a,b,score,code]] of Object.entries(all)){
  const data=byLeague[code][k]
  assert.ok(teams[a]&&teams[b]&&a!==b)
  assert.equal(data.prior.length,2)
  for(const prior of data.prior){
   assert.ok(prior.length<=5)
   for(const [date,opp] of prior)assert.ok(date<when.slice(0,10)&&teams[opp],k)
  }
  if(data.l){
   assert.equal(data.l.length,2)
   for(const [,players] of data.l)assert.equal(players.length,11,k)
  }
  if(score.length)assert.ok(score.length===2&&score.every(Number.isInteger))
  for(const pair of Object.values(data.s||{}))assert.ok(pair.length===2&&pair.every(x=>Number.isFinite(Number(x))))
 }
})
