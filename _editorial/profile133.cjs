// Rebuild only the player panels. Keep SEO, page navigation and scripts intact.
// node _editorial/profile133.cjs [--check | --paths]
'use strict'
const {readFileSync, writeFileSync} = require('node:fs')
const {join} = require('node:path')
const {render,rankPlayer} = require('../players/overseas.js')
const {matchReview} = require('../players/fixtures.js')
const {seasonView,paused} = require('../players/atlas/profile.js')
const {regular} = require('../players/league163.js')
const root = join(__dirname, '..')
const read = path => readFileSync(join(root,path),'utf8')
const counts = n => Number.isInteger(n) && n>=0
const date = d => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d))
const atlasNav = p => '<p class="links112">'+(paused(p)?'':'<a href="/players/schedule/?player='+p.id+'">일정·중계</a>')+'<a href="/players/analysis/?player='+p.id+'">경기 분석</a><a href="/players/season/?player='+p.id+'">대회별 기록</a></p>'

function paths(core,atlas){
 const files = new Map()
 for(const [players,extra] of [[core,false],[atlas,true]]){
  if(!players.length)throw Error('Missing Korean player profiles')
  for(const p of players){
   if(typeof p.id!=='string'||!(extra?/^\d+$/:/^[a-z][a-z-]+$/).test(p.id)||files.has(p.id))throw Error('Invalid player identifier')
   files.set(p.id,'players/'+(extra?'atlas/':'')+p.id+'/index.html')
  }
 }
 return files
}

function update(html,p,players){
 const extra = p.kr===true
 const last = p.form?.games?.[0]?.date || ''
 const stats = extra ? p.stats : [p.starts,p.subs,p.goals,p.assists]
 if(!date(p.checked)||!p.name||!p.club||last&&!date(last)||
    !Array.isArray(stats)||stats.length!==4||!stats.every(n=>counts(n)||extra&&n===null)||
    !extra&&(p.latest?.date||'')!==last)throw Error('Unverified records for '+p.id)
 const start = extra ? '<section class="surface34" id="career36"' : '<div id="results" data-id="'+p.id+'"'
 const closing = extra ? '</section><p><a href="/players/atlas/">' : '</div>\n<details class="pf-roster">'
 const begin=html.indexOf(start), end=html.indexOf(closing,begin)
 if(begin<0||end<0||html.indexOf(start,begin+1)!==-1||
    extra&&!html.includes('id="atlas34" data-player="'+p.id+'"'))throw Error('Unexpected profile template for '+p.id)
 const block = html.slice(begin,html.indexOf('>',begin))
 const before=block.match(/data-checked="([^"]+)"/)?.[1]
 const previous=block.match(/data-latest="([^"]+)"/)?.[1]
 if(before>p.checked||previous>last)throw Error('Refusing stale profile '+p.id)
 const body=extra ? atlasNav(p)+seasonView(p) :
   render(players,p.id,'ga','all','all',{ccMatchReview:matchReview})
 const panel=start+' data-checked="'+p.checked+'" data-latest="'+last+'">'+body
 return html.slice(0,begin)+panel+html.slice(end)
}

function main(mode){
 if(mode&&!['--paths','--check'].includes(mode))throw Error('Unknown profile mode')
 const core=JSON.parse(read('players/overseas.json')).players
 const records=JSON.parse(read('records/season135.json')).players
 const atlas=JSON.parse(read('players/atlas/pool.json')).players.filter(p=>p.kr).map(p=>regular(p,records))
 const files=paths(core,atlas)
 const board='players/korean/index.html'
 if(mode==='--paths'){console.log([...files.values(),board].join('\n'));return}
 const ranking=[...core,...atlas.map(rankPlayer)]
 const changes=[]
 // Validate all pages before writing any. Do not put collection timestamps in HTML.
 for(const p of [...core,...atlas]){
  const file=files.get(p.id), current=read(file)
  const fresh=update(current.replaceAll('\r\n','\n'),p,ranking)
  if(current.replaceAll('\r\n','\n')!==fresh)changes.push([file,fresh])
 }
 const current=read(board).replaceAll('\r\n','\n')
 const cards=/<div class="cards28">[\s\S]*?<\/div>(?=\s*<p class="note">)/
 const rows=render(ranking,'korean','ga','all','all',{}).match(cards)?.[0]
 if(!rows||!cards.test(current))throw Error('Unexpected ranking template')
 const day=core.map(p=>p.checked).sort().pop().replaceAll('-','.')
 const fresh=current.replace(cards,()=>rows).replace(/<span id="date">[\d.]+<\/span>/,'<span id="date">'+day+'</span>')
 if(current!==fresh)changes.push([board,fresh])
 if(mode==='--check'&&changes.length)throw Error('Stale player pages: '+changes.map(([f])=>f).join(', '))
 for(const [file,html] of changes)writeFileSync(join(root,file),html)
 console.log('Checked',files.size,'player profiles;',changes.length,'updated.')
}

if(require.main===module)main(process.argv[2])
module.exports={paths,update}
