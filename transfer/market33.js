// The curated register is separate from the live press feed. Only the former can create official cards.
;(()=>{
'use strict'
const types=['완전 이적','임대','자유계약','우선지명','재계약']
const dayOK=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().startsWith(x)
const cleanText=s=>typeof s==='string'&&s.trim().length>0&&s.length<260
function validate(data,now=Date.now()){
 if(data?.version!==1||!Array.isArray(data.deals)||!data.deals.length||!Array.isArray(data.reports))return false
 const checked=Date.parse(data.checked)
 if(typeof data.checked!=='string'||!data.checked.endsWith('+09:00')||!Number.isFinite(checked)||checked>now+300000)return false
 const keys=new Set()
 for(const group of [data.deals,data.reports]){
  for(const x of group){
   if(!x||![x.name,x.src,x.to].every(cleanText)||typeof x.details!=='string')return false
   if([x.player,x.srcId,x.toId].some(id=>id!=null&&!/^[a-z0-9-]+$/.test(id)))return false
   const official=group===data.deals
   if(x.day?!dayOK(x.day)||x.day>data.checked.slice(0,10):!official||!cleanText(x.season))return false
   let url
   try{url=new URL(x.url)}catch{return false}
   if(url.protocol!=='https:'||url.username||url.password||url.port||url.pathname.length<=1)return false
   if(official){
    if(!types.includes(x.type)||!cleanText(x.fee)||(x.src===x.to)!==(x.type==='재계약'))return false
    if(/(^|\.)(skysports.com|livescore.com|google.com|naver.com|daum.net|transfermarkt.com|fotmob.com)$/.test(url.hostname))return false
   }else if(!cleanText(x.site)||!['협상 보도','이적설'].includes(x.stage))return false
   const key=[official,x.name,x.src,x.to,x.type||x.stage,(x.day||x.season).slice(0,4)].join('|')
   if(keys.has(key))return false
   keys.add(key)
  }
 }
 return true
}
function currentReports(data,now=Date.now()){
 return data.reports.filter(x=>Date.parse(x.day+'T00:00:00+09:00')+7*86400000>now&&
  !data.deals.some(v=>v.name===x.name&&v.to===x.to&&(!v.day||v.day>=x.day)))
}
if(typeof module==='object'&&module.exports){module.exports={validate,currentReports};return}
function display(root,portrait,records,cached,state={}){
 const el=(tag,txt,cls='')=>{const n=document.createElement(tag);n.className=cls;if(txt)n.textContent=txt;return n}
 const items=records.deals.slice().sort((a,b)=>(b.day||'').localeCompare(a.day||''))
 const reports=currentReports(records)
 const year=new Date(Date.now()+32400000).getUTCFullYear().toString()
 const dateLabel=x=>x.day?(x.day.startsWith(year)?x.day.slice(5):x.day).replaceAll('-','.'):x.season
 window.ccTransfers33=items
 const stage=el('div',null,'steps36'),help=el('p'),modes=['구단 발표','협상 보도','이적설']
 const params=new URLSearchParams(location.search),codes=['official','talks','rumor']
 let active=state.active||modes[codes.indexOf(params.get('stage'))]||modes[0]
 const search=el('input'),reset=el('button','초기화'),actions=el('div',null,'find39')
 search.type='search';search.setAttribute('aria-label','선수 또는 구단 검색');search.placeholder='선수 또는 구단 검색';search.maxLength=60
 search.value=state.search??(params.get('q')||'').slice(0,60)
 reset.type='button';actions.append(search,reset)
 const clubName=n=>({PSG:'파리 생제르맹',LAFC:'로스앤젤레스 FC'})[n]||n
 const clean=x=>x.normalize('NFKC').toLowerCase().replace(/\s+/g,'').replaceAll('아스날','아스널').replaceAll('파리생제르맹','psg').replaceAll('로스앤젤레스fc','lafc')
 const hit=x=>[x.name,x.src,x.to,clubName(x.src),clubName(x.to),x.details].some(v=>clean(v).includes(clean(search.value))||v.toLowerCase().includes(search.value.trim().toLowerCase()))
 for(const t of modes){
  const b=el('button',t);b.type='button'
  b.dataset.mode=t;b.onclick=()=>{active=t;draw()};stage.append(b)
 }
 const menu=el('div',null,'filters33'),team=el('select'),type=el('select'),status=el('p'),grid=el('div',null,'deals33')
 status.setAttribute('role','status')
 team.setAttribute('aria-label','이적 구단')
 type.setAttribute('aria-label','이적 유형')
 for(const s of [...new Set([...items,...reports].flatMap(x=>[x.src,x.to]))].sort((a,b)=>a.localeCompare(b,'ko')))team.add(new Option(clubName(s),s))
 team.insertBefore(new Option('전체 구단','',true,true),team.firstChild)
 const mode=new URLSearchParams(location.search).get('club')
 const target=mode||window.ccClubs30?.[params.get('squad')]?.name
 const chooseTeam=name=>[...team.options].find(o=>name&&clean(o.value)===clean(name))?.value||''
 team.value=chooseTeam(state.team??target)
 for(const k of ['전체 유형','영입','방출',...types,'한국 선수','금액 확인'])type.add(new Option(k,k))
 const link=(href,text)=>{const a=el('a',text);a.href=href;return a}
 const badge=(name,id)=>id?link('/teams/'+id+'/',clubName(name)):el('span',clubName(name))
 // Card titles must not inherit the site masthead's foreground and layout.
 const heading=(x,official)=>{
  const head=el('div',null,'dealHead33'),name=el('h3',null,'dealName33')
  if(x.player&&portrait)head.append(portrait(x.player,x.name))
  name.append(x.player?link('/players/'+x.player+'/',x.name):x.name)
  const tag=el('span',official?x.type:x.stage+' · 미확정','dealType33')
  if(!official)tag.classList.add('unconfirmed33')
  head.append(name,tag)
  head.append(el('small',dateLabel(x),'dealDate33'))
  return head
 }
 const evidence=(x,official)=>{
  const d=el('details',null,'evidence41')
  const domain=new URL(x.url).hostname.replace(/^www\./,'')
  d.append(el('summary',official?'계약·근거 보기':'보도 근거 보기'))
  if(official){
   const term=/까지|개월 계약|년 계약|년 임대|시즌 임대|장기 계약/.test(x.details)
   if(!['재계약','우선지명','자유계약'].includes(x.type))d.append(el('p',(x.fee==='금액 미확인'?(x.type==='임대'?'임대료':'이적료')+' 미확인':x.fee)+' · '+(term?x.details:'계약 기간 미확인')))
  }
  const line=el('div',null,'track41')
  for(const [i,title] of ['관심','협상','발표'].entries()){
   const item=el('span',title)
   if(i===(official?2:x.stage==='협상 보도'?1:0))item.dataset.current='true'
   line.append(item)
  }
  d.append(line,el('p',official?'구단이 직접 발표한 계약입니다. 이적료와 계약 기간은 공개된 범위만 표시합니다.':x.stage==='협상 보도'?'선수 또는 구단과 접촉했다는 보도입니다. 계약 체결 여부는 확인되지 않았습니다.':'영입 후보로 언급된 단계입니다. 구체적인 제안이나 협상 여부는 확인되지 않았습니다.'))
  d.append(el('small',(official?'공식 출처':'연결된 보도 1건')+' · '+domain))
  return d
 }
 const byTeam=x=>!team.value||[x.src,x.to].some(n=>clean(n)===clean(team.value))
 const openReports=reports
 const footer=(x,official)=>{
  const row=el('div',null,'dealFoot33')
  const label=official?(x.url.endsWith('.pdf')?'구단 공시':'구단 발표'):x.site
  const source=link(x.url,label+' ↗')
  source.target='_blank';source.rel='noopener noreferrer'
  source.setAttribute('aria-label',x.name+' '+label+' 원문 열기')
  row.append(evidence(x,official),source)
  return row
 }
 const more=el('button','더 보기','moreTransfers')
 more.type='button'
 let limit=state.limit||12
 more.onclick=()=>{limit+=12;draw(true)}
 const draw=(extend=false)=>{
  if(extend!==true)limit=12
  more.hidden=true
  grid.replaceChildren()
  for(const b of stage.children){
   const mode=b.dataset.mode
   const total=(mode===modes[0]?items:openReports.filter(r=>r.stage===mode)).filter(byTeam).filter(hit).length
   b.setAttribute('aria-pressed',mode===active);b.textContent=mode+' '+total
  }
  if(location.pathname==='/transfer/'){
   const u=new URL(location.href)
   for(const [key,val] of Object.entries({stage:active===modes[0]?'':codes[modes.indexOf(active)],q:search.value.trim(),club:team.value,type:active===modes[0]&&type.selectedIndex>0?type.value:''})){
    if(val)u.searchParams.set(key,val);else u.searchParams.delete(key)
   }
   if(u.href!==location.href)history.replaceState(null,'',u.href)
  }
  const official=active===modes[0]
  menu.hidden=false;type.hidden=!official
  help.textContent=official?'기본 이적료와 임대료를 표시합니다. 옵션과 보너스는 계약 조건에 따로 표시합니다.':'보도 시점의 내용입니다. 계약이 확정되면 구단 발표에서 확인하세요.'
  if(!official){
   const rows=openReports.filter(r=>r.stage===active&&hit(r)&&byTeam(r))
   status.textContent=active+' · '+rows.length+'건'
   help.textContent=active==='이적설'?'관심이나 영입 가능성을 다룬 보도입니다. 협상 여부는 확인되지 않았습니다.':'선수 측 접촉이나 제안, 구단 간 논의를 보도한 기사입니다. 계약 여부는 구단 발표에서 확인하세요.'
   if(!rows.length)grid.append(el('p','검색어와 일치하는 보도가 없습니다.'))
   for(const x of rows){
    const card=el('article'),route=el('div',null,'route33')
    const stageText=x.stage==='협상 보도'?'협상 보도':'관심'
    route.append(el('span',clubName(x.src)),el('span','·'),el('span',clubName(x.to)+' '+stageText))
    card.append(heading(x,false),route,el('p',x.details.replaceAll('PSG','파리 생제르맹'),'dealNote33'),footer(x,false))
    grid.append(card)
   }
   return
  }
  const club=team.value,what=type.value
  const filtered=items.filter(x=>hit(x)&&byTeam(x))
  const moves=filtered.filter(x=>x.type!=='재계약')
  const incoming=moves.filter(x=>x.to===club).length
  const renewed=filtered.length-moves.length
  const list=filtered.filter(x=>what==='전체 유형'||x.type===what||what==='한국 선수'&&(x.player||x.korean)||what==='금액 확인'&&x.fee!=='금액 미확인'||x.type!=='재계약'&&(what==='영입'&&(!club||x.to===club)||what==='방출'&&(!club||x.src===club)))
  if(!club&&['영입','방출'].includes(what)){
   const side=what==='영입'?'to':'src'
   list.sort((a,b)=>clubName(a[side]).localeCompare(clubName(b[side]),'ko'))
   help.textContent=what+' 구단 이름순입니다. 구단을 선택하면 해당 팀의 거래만 볼 수 있어요.'
  }
  status.textContent=(club?clubName(club)+' · 영입 '+incoming+'건 · 방출 '+(moves.length-incoming)+'건'+(renewed?' · 재계약 '+renewed+'건':''):'공식 기록')+' · '+list.length+'건'
  if(!list.length)grid.append(el('p','조건에 맞는 구단 발표가 없습니다.'))
  more.hidden=list.length<=limit
  more.textContent='다음 '+Math.min(12,Math.max(0,list.length-limit))+'건 보기 · '+Math.min(limit,list.length)+' / '+list.length
  for(const x of list.slice(0,limit)){
   const card=el('article'),route=el('div',null,'route33')
   const direction=club?(x.to===club?'영입':'방출'):what
   const side=(name,id,label)=>{
    const part=el('span',null,'dealClub33')
    part.append(badge(name,id))
    if(direction===label)part.append(el('small',label))
    return part
   }
   route.classList.add('dealPath33')
   if(x.type==='재계약')route.append(badge(x.to,x.toId),el('small','계약 연장'))
   else route.append(side(x.src,x.srcId,'방출'),el('span','→','dealArrow33'),side(x.to,x.toId,'영입'))
   card.append(heading(x,true),route)
   const known=x.fee!=='금액 미확인'
   if(known)card.append(el('strong',/^\d/.test(x.fee)?'이적료 '+x.fee:x.fee,'fee33'))
   if(x.details&&!x.details.endsWith('발표')){
    const note=/^\d{4}\.\d{2}까지$/.test(x.details)?'계약 '+x.details:x.details
    card.append(el('p',note,'dealNote33'))
   }
   card.append(footer(x,true))
   grid.append(card)
  }
  document.dispatchEvent(new Event('cc-transfer-faces'))
 }
 const chosenType=state.type??params.get('type')
 if([...type.options].some(o=>o.value===chosenType))type.value=chosenType
 reset.onclick=()=>{search.value='';team.value='';type.selectedIndex=0;active=modes[0];draw();search.focus()}
 search.oninput=draw
 function preferAvailable(){
  const available=m=> (m===modes[0]?items:openReports.filter(r=>r.stage===m)).some(x=>byTeam(x)&&hit(x))
  if(team.value&&!available(active))active=modes.find(available)||modes[0]
 }
 if(!state.active&&!params.has('stage'))preferAvailable()
 team.onchange=()=>{type.selectedIndex=0;preferAvailable();draw()}
 type.onchange=draw
 menu.append(team,type)
 const title=el('div',null,'mtitle33');title.append(el('h2','구단별 이적'))
 if(!document.querySelector('main .cc-title a[href="/teams/"]'))title.append(link('/teams/','구단 찾기 →'))
 const stamp=el('small',(cached?'저장된 기록 · ':'')+'자료 확인 '+records.checked.slice(0,16).replace('T',' ').replaceAll('-','.')+' 한국시간','marketStamp')
 root.replaceChildren(title,stamp,actions,stage,menu,status,help,grid,more)
 const directory=window.ccClubs30
 if(directory&&location.pathname.startsWith('/transfer/')){
  const details=el('details',null,'moves43'),choose=el('select'),bar=el('div',null,'dir43'),result=el('div'),summary=el('summary','구단별 영입·방출 기록')
  choose.setAttribute('aria-label','이적 내역 구단 선택')
  const options=Object.entries(directory).sort((a,b)=>a[1].name.localeCompare(b[1].name,'ko'))
  for(const [id,c] of options)choose.add(new Option(c.name+' · '+c.league,id))
  const chosen=params.get('squad')
  choose.value=options.find(([id])=>id===chosen)?.[0]||options.find(([,c])=>clean(c.name)===clean(team.value))?.[0]||'arsenal'
  let sequence=0,filter=0
  const files=new Map()
  async function loadMoves(){
   const id=choose.value,c=directory[id],order=++sequence
   if(!c)return
   result.textContent='이적 기록을 확인하고 있습니다.'
   const key=/^(eng|esp|ger|ita|fra)\.1$|^kor\.[12]$/.test(c.code)?c.code:'other'
   const read=async f=>{
    if(!files.has(f)){
     const response=await fetch('/teams/data41/'+f+'.json',{cache:'no-cache',signal:AbortSignal.timeout(5000)})
     if(response.ok)files.set(f,await response.json())
    }
    return files.get(f)?.[id]
   }
   try{
    const data=await read(key)||await read('other')
    if(order!==sequence)return
    const rows=data.moves
    const paint=()=>{
     bar.replaceChildren();result.replaceChildren()
     for(const [i,t] of ['전체','영입','방출'].entries()){
      const label=t+' '+rows.filter(x=>!i||x[1]===i-1).length
      const b=el('button',label);b.type='button';b.setAttribute('aria-pressed',String(filter===i))
      b.onclick=()=>{filter=i;paint();bar.children[i].focus({preventScroll:true})};bar.append(b)
     }
     const view=rows.filter(x=>!filter||x[1]===filter-1)
     for(const [date,dir,player,club] of view){
      const row=el('div',null,'move43')
      row.dataset.type=dir
      row.append(el('b',dir?'방출':'영입'),el('span',player),el('small',date.slice(2).replaceAll('-','.')),el('small',club?(dir?'→ ':'← ')+club:'상대 구단 미확인'))
      result.append(row)
     }
     if(!view.length)result.append(el('p','수집된 이적 기록이 없습니다.'))
     const src=link('https://www.fotmob.com/teams/'+data.id+'/transfers','풋몹 ↗')
     src.target='_blank';src.rel='noopener noreferrer'
     const foot=el('p',data.day+' 기준 · 최근 최대 8건 · ')
     foot.append(src,' · ',link('/teams/'+id+'/',c.name+' 정보 →'))
     result.append(foot)
    }
    paint()
   }catch{if(order===sequence)result.textContent='이적 내역을 불러오지 못했습니다. 닫았다가 다시 열어 주세요.'}
  }
  choose.onchange=()=>{
   const url=new URL(location.href);url.searchParams.set('squad',choose.value);history.replaceState(null,'',url.href)
   const value=chooseTeam(directory[choose.value]?.name)
   if(value){team.value=value;type.selectedIndex=0;preferAvailable();draw()}
   filter=0;loadMoves()
  }
  team.addEventListener('change',()=>{
   const matched=options.find(([,c])=>clean(c.name)===clean(team.value))
   if(!matched){details.open=false;return}
   choose.value=matched[0];filter=0
   if(details.open)loadMoves()
  })
  reset.addEventListener('click',()=>{details.open=false;choose.value='arsenal'})
  details.append(summary,choose,bar,result);title.after(details)
  details.ontoggle=()=>{if(details.open)loadMoves()}
  if(chosen&&choose.value===chosen)details.open=true
 }

 draw(true)
 return ()=>({active,team:team.value,type:type.value,search:search.value,limit})
}
window.renderTransfers33=(root,portrait)=>{
 const cache='cc.transfer.register.v1'
 let pending=false,previous,readState,last=0,stale=false
 const apply=(data,saved)=>{
  if(previous&&previous.checked>data.checked)return
  const reports=currentReports(data).length
  if(previous&&data.checked===previous.checked&&stale===saved&&previous.count===reports)return
  const state=readState?.()
  previous={checked:data.checked,count:reports}
  stale=saved
  readState=display(root,portrait,data,saved,state)
 }
 async function refresh(force=false){
  if(pending||!force&&(document.hidden||root.closest('[hidden]')||Date.now()-last<60000))return
  if(previous&&root.querySelector('input:focus,details[open]'))return
  pending=true
  try{
   const r=await fetch('/transfer/records.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)})
   if(!r.ok)throw Error()
   const data=await r.json()
   if(!validate(data))throw Error()
   const saved=r.headers.get('X-CC-Saved')==='1'
   if(!saved&&(!previous||previous.checked<=data.checked)){
    try{localStorage.setItem(cache,JSON.stringify(data))}catch{}
   }
   apply(data,saved)
   last=Date.now()
  }catch{
   if(!previous){
    let data
    try{data=JSON.parse(localStorage.getItem(cache))}catch{}
    if(validate(data))apply(data,true)
    else{
     const retry=document.createElement('button')
     retry.type='button';retry.textContent='다시 불러오기';retry.onclick=()=>refresh(true)
     root.replaceChildren('이적 기록을 불러오지 못했어요. ',retry)
    }
   }else{
    const stamp=root.querySelector('.marketStamp')
    if(stamp&&!stale)stamp.prepend('저장된 기록 · ')
    stale=true
   }
  }finally{pending=false}
 }
 root.textContent='이적 기록을 불러오고 있어요.'
 refresh(true)
 document.addEventListener('visibilitychange',()=>refresh())
 window.addEventListener('online',()=>refresh(true))
 window.addEventListener('hashchange',()=>refresh())
 const page=document.querySelector('[data-view=transfer]')
 if(page)new MutationObserver(()=>refresh()).observe(page,{attributes:true,attributeFilter:['hidden']})
 setInterval(()=>refresh(),15*60000)
}
if(location.pathname.startsWith('/transfer/')&&document.getElementById('market33'))window.renderTransfers33(document.getElementById('market33'))
})()
