(()=>{
 'use strict'
 const $=id=>document.getElementById(id)
 const make=(tag,text,cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n}
 const fmt=n=>Number(n).toLocaleString('ko-KR')
 const time=x=>new Date(x).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 const repo='yyyy0124-cyber/chukguchanggo'
 const get=async url=>{
  const r=await fetch(url,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8500)})
  if(!r.ok)throw Error()
  return r.json()
 }
 function metrics(target,cells){
  $(target).replaceChildren(...cells.map(([label,v])=>{const n=make('div','');n.append(make('span',label),make('b',typeof v==='number'?fmt(v):v));return n}))
 }
 async function audit(){
  const path='pulse/quality41.json'
  try{
   const d=await get('https://raw.githubusercontent.com/'+repo+'/main/'+path+'?v='+Math.floor(Date.now()/60000)).catch(()=>get('/'+path))
   if(!Array.isArray(d.flags)||!Number.isFinite(Date.parse(d.at)))throw Error()
   $('time').textContent=time(d.at)+' 점검 · 한국시간'
   const stale=Date.now()-Date.parse(d.at)>8*36e5
   metrics('checks',[['선수',d.players],['등록 일정',d.fixtures],['최근 경기 자료',d.matches],['확인 필요',d.flags.length]])
   const notes=d.flags.map(([title,id])=>make('p',title+' · '+id,'warn'))
   $('audit').replaceChildren(...notes)
   if(stale)$('audit').prepend(make('p','점검 결과가 8시간 넘게 갱신되지 않았습니다.','warn'))
   if(!notes.length)$('audit').append(make('p','마지막 점검에서 발견된 불일치가 없습니다.',stale?'':'ok'))
   $('audit').append(make('p','선수 일정 수집 · '+time(d.checked)))
  }catch{$('audit').textContent='점검 자료를 불러오지 못했습니다.';$('checks').replaceChildren();$('time').textContent='점검 시각 미확인'}
 }
 async function actions(){
  const last=async event=>(await get('https://api.github.com/repos/'+repo+'/actions/workflows/lineups.yml/runs?branch=main&per_page=5&event='+event)).workflow_runs
  const values=await Promise.allSettled([last('schedule'),last('push')])
  $('actions').replaceChildren(...values.map((v,i)=>{
   const title=i?'변경 후 실행':'예약 실행',x=v.value?.[0]
   if(v.status==='rejected')return make('p',title+' · 이력 조회 불가','warn')
   if(!x)return make('p',title+' · 실행 기록 없음','warn')
   const status=x.conclusion==='success'?'성공':x.status==='completed'?'실패 또는 중단':'진행 중'
   const dates=v.value.map(r=>Date.parse(r.created_at)).sort((a,b)=>b-a)
   const gap=Math.round((dates[0]-dates[1])/60000)
   const late=!i&&Date.now()-dates[0]>15*60000
   const note=(!i&&Number.isFinite(gap)?' · 직전 간격 '+gap+'분':'')+(late?' · 15분 넘게 새 실행 없음':'')
   return make('p',title+' · '+time(x.created_at)+' · '+status+note,status==='성공'&&!late?'':'warn')
  }))
 }
 async function publishing(){
  const base='https://chukguchanggo.com'
  const read=async path=>{
   try{
    const r=await fetch(path,{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(8000)})
    return r.ok?await r.text():null
   }catch{return null}
  }
  const xml=(t,q)=>t?[...new DOMParser().parseFromString(t,'application/xml').querySelectorAll(q)].map(x=>x.textContent.trim()):[]
  const [map,rss,seller,robots,script]=await Promise.all(['/sitemap.xml','/news/feed.xml','/ads.txt','/robots.txt','/news/match28.js'].map(read))
  const list=xml(map,'urlset>url>loc'), links=xml(rss,'channel>item>link')
  const unique=a=>a.length>0&&a.length===new Set(a).size
  const stories=links.filter(u=>/^https:\/\/chukguchanggo\.com\/news\/\d{4}-\d\d-\d\d(?:-(?:weekly|(?:preview|review|tactics|player|overseas)-[1-9]\d{1,11}))?\/$/.test(u)).slice(0,5).map(u=>new URL(u).pathname)
  const features=['/mag/gwangju-seoul-e-2026/','/mag/palace-united-2026/']
  const utilities=['/live/','/players/today/','/players/compare/']
  const publishers=['/',...features,...stories]
  const sample=[...new Set([...publishers,...utilities,'/privacy.html','/contact.html'])]
  const pages=new Map()
  await Promise.all(sample.map(async path=>{
   const html=await read(path)
   if(html===null)return
   const doc=new DOMParser().parseFromString(html,'text/html')
   const meta=k=>doc.head.querySelector('meta[name="'+k+'"],meta[property="'+k+'"]')?.content.trim()
   const data=[...doc.querySelectorAll('script[type="application/ld+json"]')].flatMap(x=>{
    try{const d=JSON.parse(x.textContent);return [d['@graph']||d].flat().filter(Boolean)}catch{return []}
   })
   const url=base+path, scripts=[...doc.querySelectorAll('script[src*="adsbygoogle.js"]')]
   const article=stories.includes(path)||features.includes(path)
   const schema=article?data.some(d=>d['@type']===(stories.includes(path)?'NewsArticle':'Article')&&d.headline&&d.datePublished&&d.mainEntityOfPage===url&&[d.image].flat().includes(meta('og:image')))&&data.some(d=>d['@type']==='BreadcrumbList'):data.some(d=>d.url===url||d.mainEntityOfPage===url||d['@id']===url)
   pages.set(path,{
    title:doc.title,
    search:!!doc.title&&doc.head.querySelectorAll('link[rel=canonical]').length===1&&doc.head.querySelector('link[rel=canonical]').getAttribute('href')===url&&
     !!meta('description')&&doc.querySelectorAll('h1').length===1&&!Array.from(doc.querySelectorAll('meta[name=robots],meta[name=googlebot]')).some(m=>/\b(noindex|none)\b/i.test(m.content))&&schema,
    share:meta('og:url')===url&&!!meta('og:title')&&!!meta('og:description')&&/^https:\/\//.test(meta('og:image')||''),
    verified:!!meta('google-site-verification')&&!!meta('naver-site-verification')&&data.some(d=>d['@type']==='WebSite'&&d.name==='축구창고'&&d.url===base+'/'),
    clean:!!doc.title&&!scripts.length&&!doc.querySelector('ins.adsbygoogle'),
    publisher:scripts.length===1&&doc.head.contains(scripts[0])&&scripts[0].hasAttribute('async')&&scripts[0].crossOrigin==='anonymous'&&scripts[0].getAttribute('src')==='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2139001800218485',
    policy:!!doc.querySelector('a[href="/privacy.html"]')&&!!doc.querySelector('a[href="/contact.html"]'),
    privacy:doc.body.textContent.includes('Google AdSense')
   })
  }))
  const check=(label,paths,key)=>{
   const bad=paths.filter(p=>pages.has(p)&&!pages.get(p)[key])
   const missing=paths.filter(p=>!pages.has(p))
   return [label,bad.length?false:missing.length?null:true,[...bad,...missing]]
  }
  function report(id,rows){
   $(id).replaceChildren(...rows.map(([label,ok,paths=[]])=>{
    const row=make('div','','row58')
    row.append(make('span',label),make('strong',ok===null?'조회 실패':ok?'정상':'확인 필요',ok?'ok':'warn'))
    for(const p of new Set(paths)){
     const a=make('a',p+(pages.has(p)?' ↗':' · 조회 실패 ↗'))
     a.href=p;a.target='_blank';a.rel='noopener';row.append(a)
    }
    return row
   }))
  }
  const omitted=sample.filter(p=>!list.includes(base+p))
  const titles=sample.map(p=>pages.get(p)?.title)
  report('search43',[
   ['사이트맵 '+list.length+'개 · robots.txt',map===null||robots===null?null:unique(list)&&list.every(u=>u.startsWith(base+'/'))&&!omitted.length&&robots.includes('Sitemap: '+base+'/sitemap.xml'),map?omitted:[]],
   ['RSS 기사 '+links.length+'건 · 사이트맵 수록',rss===null||map===null?null:unique(links)&&links.every(u=>list.includes(u))&&stories.length===Math.min(5,links.length)],
   check('홈 사이트명 · 구글과 네이버 확인 태그',['/'],'verified'),
   check('대표 주소 · 구조화 데이터 '+sample.length+'곳',sample,'search'),
   ['페이지별 제목 구분',pages.size===sample.length?unique(titles):null],
   check('링크 공유 제목 · 설명 · 이미지',sample,'share')
  ])
  const sellers=(seller||'').split('\n').map(l=>l.split('#')[0].replace(/\s/g,'').toLowerCase())
  report('ads43',[
   ['ads.txt 판매자 ID',seller===null?null:sellers.filter(l=>l==='google.com,pub-2139001800218485,direct,f08c47fec0942fa0').length===1],
   check('게시자 코드 '+publishers.length+'곳',publishers,'publisher'),
   check('경기센터 · 해외파 · 비교 광고 분리',utilities,'clean'),
   check('개인정보처리방침 · 문의 링크',publishers,'policy'),
   check('개인정보처리방침 광고 안내',['/privacy.html'],'privacy')
  ])
  const slot=script?.match(/^\s*const slot=['"]([^'"]*)['"]/m)?.[1]
  $('ads43').append(make('p',slot===''?'기사 중간 광고 꺼짐 · 광고 단위 ID 미설정':/^\d{10}$/.test(slot)?'기사 중간 광고 단위 ID 설정됨':script===null?'기사 중간 광고 설정 조회 실패':'기사 중간 광고 단위 ID 확인 필요',slot!==''&&!/^\d{10}$/.test(slot)?'warn':''))
 }
 $('reload').onclick=async()=>{
  $('reload').disabled=true
  try{await Promise.allSettled([audit(),actions(),publishing()])}finally{$('reload').disabled=false}
 }
 $('reload').click()
 const names=new Map()
 const index=get('/discovery-index.json').then(rows=>{for(const r of rows)names.set(r.url,r.title)}).catch(()=>{})
 function list(id,rows){
  const target=$(id)
  target.replaceChildren()
  if(!rows.length){target.append(make('p','표시할 기록이 없습니다.'));return}
  for(const row of rows.slice(0,10)){
   const item=make('div','','item')
   const title=names.get(row.path)||row.path
   const label=make('div',title)
   if(row.users!=null)label.append(document.createElement('br'),make('small','활성 사용자 '+fmt(row.users)))
   const bar=make('i','');bar.style.width=(rows[0].views?100*row.views/rows[0].views:0)+'%'
   item.append(label,make('b',fmt(row.views)+'회'),bar);target.append(item)
  }
 }
 function render(rows,totals,label){
  rows.sort((a,b)=>b.views-a.views)
  const people=rows.filter(x=>/^\/players\/(?:atlas\/\d+|[a-z-]+)\/$/.test(x.path)&&!/^\/players\/(?:korean|today|compare|atlas|reviews|schedule|minutes)\/$/.test(x.path)||/선수 기록|경기 기록.*축구창고/.test(x.path))
  metrics('totals',totals)
  list('popular',rows);list('people',people)
  $('notice').textContent=label
  $('traffic').hidden=false
 }
 function parseCSV(raw){
  raw=raw.replace(/^\uFEFF/,'')
  const rows=[]
  let fields=[],cell='',quoted=false
  const sep=raw.split(/\r?\n/).find(s=>s&&!s.startsWith('#'))?.includes('\t')?'\t':','
  raw=raw.replace(/^\uFEFF/,'')+'\n'
  for(let j=0;j<raw.length;j++){
   const v=raw[j]
   if(v==='"'){
    if(quoted&&raw[j+1]==='"'){cell+='"';j++}else quoted=!quoted
   }else if(!quoted&&(v===sep||v==='\n')){
    fields.push(cell.trim());cell=''
    if(v==='\n'){if(fields.length>1&&!fields[0].startsWith('#'))rows.push(fields);fields=[]}
   }else cell+=v
  }
  const find=(row,re)=>row.findIndex(x=>re.test(x.replace(/\s/g,'')))
  if(quoted)throw Error('unfinished CSV')
  const eventKey=/^(이벤트이름|이벤트명|eventName)$/i,eventCount=/^(이벤트수|이벤트횟수|eventCount)$/i
  const count=s=>/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(s||'')&&Number.isSafeInteger(Number(s.replaceAll(',','')))?Number(s.replaceAll(',','')):null
  const at=rows.findIndex(x=>find(x,eventKey)>=0&&find(x,eventCount)>=0)
  if(at>=0){
    const k=find(rows[at],eventKey),v=find(rows[at],eventCount)
    const events=rows.slice(at+1).filter(row=>row[k]&&!/^(총계|합계|Total|Grand total)$/i.test(row[k])&&count(row[v])!=null).map(row=>[row[k],count(row[v])])
    if(!events.length)throw Error('empty')
    return {events}
  }
  const header=rows.findIndex(x=>find(x,/^(조회수|Views|screenPageViews)$/i)>=0)
  if(header<0)throw Error()
  const keys=rows[header],k=find(keys,/^(페이지경로|페이지제목|Pagepath|Pagetitle|pagePath|pageTitle)/i)
  if(k<0)throw Error()
  const v=find(keys,/^(조회수|Views|screenPageViews)$/i),u=find(keys,/^(활성사용자(수)?|Activeusers)$/i)
  return rows.slice(header+1).filter(r=>r[k]&&!/^(총계|합계|Total)$/i.test(r[k])&&count(r[v])!=null).map(r=>({path:r[k].split('?')[0],views:count(r[v]),users:count(r[u])}))
 }
 const categories57={home:'홈',intl:'해외축구',domestic:'국내축구',national:'국가대표',transfer:'이적시장',matches:'일정·순위·경기',players:'해외파·선수',news:'뉴스·해설',tools:'게임·도구',teams:'구단',mag:'매거진',my:'내 일정',other:'기타'}
 const percent=(v,total)=>total?(100*v/total).toFixed(1)+'%':'—'
 let flows=[]
 function draw57(){
   const sort=$('sort57').value
   const root=$('flow57')
   root.replaceChildren()
   if(!flows.length){root.append(make('p','선택한 기간에 화면별 기록이 없습니다.'));return}
   const head=make('div','','columns57')
   for(const name of ['화면','메뉴 선택','화면 열람','종료 기록','내부 이동','짧은 방문'])head.append(make('span',name))
   root.append(head)
   for(const r of [...flows].sort((a,b)=>b[sort]-a[sort]||b.open-a.open)){
     const line=make('div','','row57')
     line.append(make('strong',r.name))
     for(const [label,key] of [['메뉴 선택','menu'],['화면 열람','open'],['종료 기록','end'],['내부 이동','next'],['짧은 방문','brief']]){
       const cell=make('div','','cell57')
       cell.append(make('small',label),make('b',fmt(r[key])+'회'))
       if(['next','brief'].includes(key))cell.append(make('span',percent(r[key],r.end),key==='brief'?'warn':'ok'))
       line.append(cell)
     }
     const bar=make('div','','bar57')
     bar.setAttribute('aria-hidden','true')
     for(const key of ['next','other','brief']){
       const segment=make('i','',key)
       segment.style.width=(r.end?100*r[key]/r.end:0)+'%'
       bar.append(segment)
     }
     line.append(bar);root.append(line)
   }
 }
 $('sort57').onchange=draw57
 function reset57(message){
   flows=[]
   for(const k of ['totals57','flow57','returns57','read57','source57'])$(k).replaceChildren()
   $('state57').textContent=message
   $('out57').hidden=true
 }
 function report57(entries,source){
   reset57('')
   $('source57').textContent=source
   const counts=new Map()
   for(const [name,n] of entries){
     if(!/^cc57_/.test(name)||!Number.isSafeInteger(n)||n<0)continue
     counts.set(name,(counts.get(name)||0)+n)
   }
   const value=k=>counts.get('cc57_'+k)||0
   for(const [key,name] of Object.entries(categories57)){
     const r={name}
     for(const kind of ['open','menu','next','brief','other'])r[kind]=value(kind+'_'+key)
     r.end=r.next+r.brief+r.other
     if(r.open||r.menu||r.end)flows.push(r)
   }
   const sum=k=>flows.reduce((n,x)=>n+x[k],0)
   const periods=[['첫 기록','first'],['다음 날','next_day'],['2~7일 뒤','within_week'],['8일 이상 뒤','later']]
   const total=periods.reduce((n,[,k])=>n+value('visit_'+k),0)
   const seen=value('resume_show'),clicked=value('resume_open')
   if(!flows.length&&!total&&!seen&&!clicked){
     $('state57').textContent='선택한 자료에서 새 이용 기록을 찾지 못했어요. cc57_ 이벤트가 포함된 기간과 보고서를 확인해 주세요.'
     return
   }
   $('out57').hidden=false
   $('state57').replaceChildren()
   for(const [kind,label] of [['next','내부 이동'],['other','그 외 종료'],['brief','짧은 방문']]){
     const legend=make('span',label,'legend57')
     legend.prepend(make('i','',kind))
     $('state57').append(legend)
   }
   $('state57').append(make('small','기준 건수가 없으면 비율은 —로 표시합니다.'))
   metrics('totals57',[['메뉴 선택',fmt(sum('menu'))+'회'],['내부 이동 비중',percent(sum('next'),sum('end'))],['짧은 방문 비중',percent(sum('brief'),sum('end'))],['재방문 비중',percent(total-value('visit_first'),total)]])
   draw57()
   function item(id,label,amount){
     const line=make('div','','item')
     line.append(make('span',label),make('b',amount))
     $(id).append(line)
   }
   if(total)for(const [label,key] of periods)item('returns57',label,fmt(value('visit_'+key))+'건')
   else $('returns57').append(make('p','방문일 기록이 없습니다.'))
   if(seen||clicked){
     item('read57','안내 노출',fmt(seen)+'회')
     item('read57','이어 읽기 선택',fmt(clicked)+'회')
   }else $('read57').append(make('p','이어 읽기 기록이 없습니다.'))
 }
 let revision=0,googleReady
 function clear(){
  revision++
  reset57('GA4 이벤트 보고서를 연결하거나 CSV를 불러오세요.')
  $('traffic').hidden=true
  for(const id of ['popular','people','totals'])$(id).replaceChildren()
  $('notice').textContent='방문 통계 연결 대기'
  $('connect').disabled=false
 }
 $('clear').onclick=()=>{clear();for(const id of ['csv','client','property'])$(id).value=''}
 window.addEventListener('pagehide',()=>{clear();$('csv').value=''})
 $('csv').onchange=async()=>{
  const file=$('csv').files[0]
  if(!file)return
  clear();const current=revision
  try{
   if(file.size>10000000)throw Error()
   const rows=parseCSV(await file.text())
   if(current!==revision)return
   if(rows.events){
     report57(rows.events,'이벤트 CSV · 파일에 포함된 기간')
     $('notice').textContent='이벤트 보고서를 이 기기에서 읽었습니다.'
     return
   }
   if(!rows.length)throw Error()
   await index
   if(current!==revision)return
   render(rows,[['파일에 포함된 조회수',rows.reduce((n,r)=>n+r.views,0)],['페이지 항목',rows.length]],'CSV 집계 · 중복 방문을 피하기 위해 페이지별 사용자 수는 합산하지 않습니다.')
  }catch{if(current===revision)$('notice').textContent='10MB 이하의 GA4 이벤트 또는 페이지 보고서 CSV와 열 이름을 확인하세요.'}
 }
 function prepare(){
  if(!googleReady)googleReady=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.onload=resolve;script.onerror=()=>{googleReady=null;reject(Error())}
   script.src='https://accounts.google.com/gsi/client';document.head.append(script)
  })
  return googleReady
 }
 $('client').addEventListener('focus',()=>prepare().catch(()=>{}))
 $('connect').onclick=async()=>{
  clear();$('csv').value='';const current=revision
  const prop=$('property').value.trim(),client=$('client').value.trim(),days=Number($('range').value)
  if(!/^\d{5,18}$/.test(prop)||!/^[\w-]+\.apps\.googleusercontent\.com$/.test(client)){
   $('notice').textContent='숫자 속성 ID와 웹 클라이언트 ID를 확인하세요.';return
  }
  const fail=()=>{if(current===revision){$('notice').textContent='연결하지 못했습니다. 구글 로그인, 속성 권한 및 API 설정을 확인하세요.';$('connect').disabled=false}}
  $('connect').disabled=true;$('notice').textContent='Google 계정 권한 확인 중'
  try{
   await prepare()
   if(current!==revision)return
   const auth=window.google.accounts.oauth2.initTokenClient({client_id:client,scope:'https://www.googleapis.com/auth/analytics.readonly',include_granted_scopes:false,error_callback:fail,
    callback:async token=>{
     if(current!==revision)return
     if(!token.access_token||token.error)return fail()
     try{
      const fetchReport=async(metrics,dimensions=[])=>{
       const res=await fetch('https://analyticsdata.googleapis.com/v1beta/properties/'+prop+':runReport',{
        method:'POST',credentials:'omit',signal:AbortSignal.timeout(18000),
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+token.access_token},
        body:JSON.stringify({dateRanges:[{startDate:days+'daysAgo',endDate:'yesterday'}],metrics:metrics.map(name=>({name})),dimensions:dimensions.map(name=>({name})),limit:'10000'})
       })
       if(!res.ok)throw Error()
       return (await res.json()).rows||[]
      }
      const [total,items,events]=await Promise.all([fetchReport(['activeUsers','newUsers','sessions','screenPageViews']),fetchReport(['screenPageViews','activeUsers'],['pagePath']),fetchReport(['eventCount'],['eventName']).catch(()=>null),index])
      if(current!==revision)return
      const counts=total[0]?.metricValues.map(x=>Number(x.value))||[0,0,0,0]
      const rows=items.map(x=>({path:x.dimensionValues[0].value,views:Number(x.metricValues[0].value),users:Number(x.metricValues[1].value)}))
      render(rows,['활성 사용자','신규 사용자','세션','조회수'].map((label,i)=>[label,counts[i]]),'GA4 · 어제까지 '+days+'일 · 속성 시간대 기준')
      if(events)report57(events.map(r=>[r.dimensionValues[0].value,Number(r.metricValues[0].value)]),'GA4 · 어제까지 '+days+'일')
      else reset57('방문 통계는 연결됐지만 이벤트를 불러오지 못했습니다. 이벤트 보고서 CSV로 다시 확인할 수 있어요.')
      $('connect').disabled=false
     }catch{fail()}
    }
   })
   auth.requestAccessToken()
  }catch{fail()}
 }
})()

;(()=>{
 const key='cc.homeSpeed59'
 const $=id=>document.getElementById(id)
 function draw(){
  $('sample59').hidden=true
  let m
  try{m=JSON.parse(sessionStorage.getItem(key))}catch{return}
  if(!m||![m.at,m.width,m.requests,m.bytes,m.js,m.css,m.repeats].every(n=>Number.isFinite(n)&&n>=0))return
  const seconds=n=>Number.isFinite(n)?(n/1000).toFixed(2)+'초':'미지원'
  const data=[['첫 콘텐츠 표시',seconds(m.fcp)],['주요 콘텐츠 표시',seconds(m.lcp)],['화면 밀림',Number.isFinite(m.cls)?m.cls.toFixed(3):'미지원'],['전송량',Math.round(m.bytes/1024)+' KiB']]
  $('timing59').replaceChildren(...data.map(([label,value])=>{
    const item=document.createElement('div'),title=document.createElement('span'),number=document.createElement('b')
    title.textContent=label;number.textContent=value;item.append(title,number)
    return item
  }))
  $('when59').textContent=new Date(m.at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' · 한국시간 · 폭 '+m.width+'px'
  $('counts59').textContent='홈 요청 '+m.requests+'건 · JS '+m.js+'개 · CSS '+m.css+'개 · 같은 JSON 주소 재요청 '+m.repeats+'건'
  const areas=['상단 메뉴','대표 기사','주요 경기','바로가기','해외파 포커스','관심 설정','경기 일정','뉴스·해설','홈 본문']
  const labels=Array.isArray(m.moved)?m.moved.filter(i=>Number.isInteger(i)&&i>=0&&i<areas.length).map(i=>areas[i]):[]
  $('moved59').textContent=labels.length?'가장 큰 화면 밀림 때 움직인 영역 · '+labels.join(', '):m.cls===0?'측정 중 화면 밀림 없음':''
  $('sample59').hidden=false
 }
 $('erase59').onclick=()=>{try{sessionStorage.removeItem(key)}catch{}draw()}
 addEventListener('pageshow',draw)
 draw()
})()
