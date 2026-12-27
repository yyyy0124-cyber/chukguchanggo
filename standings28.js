(()=>{
 'use strict'
 const source=window.ccTables28
 if(!source)return
 const data=window.ccLeagueData
 const k2={id:'kor.2',name:'K리그2',path:'k',checked:source.day,next:[],resultsChecked:'2026-12-05',
  results:[['12.05','서울 이랜드','대구',0,2,'PO'],['12.02','대구','화성',1,1,'준PO'],['12.02','서울 이랜드','부산',1,1,'준PO']],table:source.rows['kor.2'].slice(0,5)}
 if(data&&!data.leagues.some(l=>l.id===k2.id))data.leagues.splice(2,0,k2)
 for(const group of Object.values(source.rows))for(const [name,,,,,,code,color] of group)window.ccMark?.add(name,code,color)
 const el=(tag,cls,txt)=>{
  const x=document.createElement(tag);x.className=cls
  if(txt!=null)x.textContent=txt
  return x
 }
 const extended=new Map()
 const labels={leader:'선두',champ:'우승',euro:'유럽대항전권',drop:'강등권',play:'승강 PO',up:'자동 승격',trial:'승격 PO'}
 function band(note,rank,id,snapshot){
  if(snapshot&&id.startsWith('kor.')){
   if(rank===1)return 'champ'
   if(id==='kor.1')return rank===12?'play':''
   return rank===2?'up':rank<=6?'trial':''
  }
  if(rank===1)return 'leader'
  if(/Relegation play/i.test(note))return 'play'
  if(/Relegat/i.test(note))return 'drop'
  return /Champions League|Europa League|Conference League/i.test(note)?'euro':''
 }
 // Only append verified, completed league games whose totals agree with the new standings.
 function formFor(row,archive,events){
  if(!archive)return ''
  const n=row[1]-archive[1]
  if(n<0||n>5)return ''
  let gd=archive[2],points=archive[3],played=0,form=archive[4]
  if(!n)return gd===row[2]&&points===row[3]?form:''
  for(const game of events||[]){
   const [,home,away,h,a]=game
   if(home!==row[5]&&away!==row[5])continue
   const delta=home===row[5]?h-a:a-h
   gd+=delta;points+=delta>0?3:delta===0?1:0;played++
   form+=delta>0?'승':delta===0?'무':'패'
  }
  return played===n&&gd===row[2]&&points===row[3]?form.slice(-5):''
 }
 function render(mount,l,live,stamp,events){
  const id=l.id,base=source.rows[id]
  if(!base)return false
  const korean=id.startsWith('kor.')
  const rows=live||base
  const season=window.ccSeason34?.[id]?.season
  const currentSeason=season||(korean?stamp<'2027-01-01':stamp<'2027-07-01')
  const unranked=rows.every(row=>row[1]===0)
  const key=mount.classList.contains('ranks21')?'home':id
  const full=extended.get(key)===id
  const focused=mount.querySelector('.expand28')===document.activeElement
  const root=el('div','board-rank28'),head=el('div','heading28')
  const btn=el('button','expand28',full?'상위 5팀만':'전체 '+rows.length+'팀 보기')
  btn.type='button';btn.setAttribute('aria-expanded',String(full))
  btn.onclick=()=>{
    extended.set(key,full?'':id)
    render(mount,l,live,stamp,events)
    mount.querySelector('.expand28').focus({preventScroll:true})
  }
  head.append(el('h3','',l.name+' 순위'),btn)
  const table=el('div','ladder28')
  table.setAttribute('role','table');table.setAttribute('aria-label',l.name+' 정규리그 순위')
  const line=(vals,header=false)=>{
   const r=el('div',header?'line28 columns28':'line28')
   r.setAttribute('role','row')
   for(const v of vals){
    const cell=el('div','cell28')
    cell.setAttribute('role',header?'columnheader':'cell');cell.append(v);r.append(cell)
   }
   table.append(r);return r
  }
  line(['순위','구단','최근 5경기','경기','득실','승점'],true)
  const zones=new Set()
  rows.slice(0,full?rows.length:5).forEach((row,i)=>{
   const [name,games,gd,points,form,uid,,,note]=row
   const old=base.find(r=>r[5]===uid)
   const seq=live?(currentSeason?formFor(row,old,events):''):form
   const zone=unranked?'':band(note||'',i+1,id,(!live||currentSeason)&&(!season||season==='2026'))
   const badge=el('span','rank28 '+zone,unranked?'–':i+1)
   if(zone){badge.title=labels[zone];zones.add(zone);badge.setAttribute('aria-label',(i+1)+'위 '+labels[zone])}
   const slug=Object.keys(window.ccClubs30||{}).find(k=>ccClubs30[k].uid===uid&&ccClubs30[k].code===id)
   const club=el(slug?'a':'span','club28')
   if(slug)club.href=window.ccPulse?.clubURL?.(slug)||'/teams/'+slug+'/'
   if(window.ccMark)club.innerHTML=(window.ccMark.match||window.ccMark)(name)
   club.append(el('b','',name))
   const run=el('span','run28')
   if(seq)for(const letter of seq)run.append(el('i',letter==='승'?'win':letter==='패'?'loss':'draw',letter))
   else run.textContent=games?'확인 중':'–'
   line([badge,club,run,String(games),(gd>0?'+':'')+gd,el('b','pts28',points)])
  })
  const keyline=el('div','keys28')
  for(const z of zones)keyline.append(el('span',z,labels[z]))
  keyline.append(el('span','last28','최근 경기 →'))
  const footer=el('div','refs28')
  const ref=(href,label)=>{
   const a=el('a','',label+' ↗');a.href=href;a.target='_blank';a.rel='noopener noreferrer';footer.append(a)
  }
  const date=live?stamp:l.checked||source.day
  footer.append(el('span','',date.replaceAll('-','.')+' 기준'))
  if(korean)ref('https://www.kleague.com/record/team.do','K리그')
  else {
   ref('https://www.espn.com/soccer/standings/_/league/'+id,'ESPN')
   ref('https://www.theguardian.com/football/'+l.path+'/table','가디언')
  }
  const lab=el('a','lab51','가상 순위표 →')
  lab.href='/tools/table-lab/?league='+encodeURIComponent(id)
  footer.prepend(lab)
  root.append(head,table,keyline,footer)
  mount.replaceChildren(root)
  if(mount.classList.contains('ranks21'))window.ccProject48?.(mount,id)
  if(focused)btn.focus({preventScroll:true})
  return true
 }
 window.ccStandings28=render
})();

// Keep a direct match-centre link aligned while the player section above fills in.
(()=>{
 const centre=document.getElementById('match-centre')
 if(!centre)return
 const navToTable=()=>{
  const ranks=centre.querySelector('.ranks21')
  if(!ranks)return
  ranks.scrollIntoView({block:'start',behavior:'instant'})
  ranks.querySelector('.expand28')?.focus({preventScroll:true})
 }
 const go=document.createElement('button')
 go.type='button';go.className='jump28';go.textContent='순위 보기 ↓';go.onclick=navToTable
 centre.querySelector('#score-content').before(go)
 let watching=['#matches','#match-centre'].includes(location.hash)&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward'
 if(!watching)return
 const stop=()=>{watching=false;observer.disconnect()}
 const align=()=>requestAnimationFrame(()=>{
  if(watching&&['#matches','#match-centre'].includes(location.hash))centre.scrollIntoView({block:'start',behavior:'instant'})
 })
 const observer=new ResizeObserver(align)
 for(const node of document.querySelectorAll('#focus24,.press,#sg-home'))observer.observe(node)
 for(const type of ['pointerdown','wheel','touchstart','keydown'])window.addEventListener(type,stop,{once:true,passive:true})
 setTimeout(stop,9000)
})();
