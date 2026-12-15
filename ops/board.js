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
   const stale=Date.now()-Date.parse(d.at)>7*36e5
   metrics('checks',[['선수',d.players],['등록 일정',d.fixtures],['최근 경기 자료',d.matches],['확인 필요',d.flags.length]])
   const notes=d.flags.map(([title,id])=>make('p',title+' · '+id,'warn'))
   $('audit').replaceChildren(...notes)
   if(stale)$('audit').prepend(make('p','점검 결과가 7시간 이상 갱신되지 않았습니다.','warn'))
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
  const read=async path=>{
   const r=await fetch(path,{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(8000)})
   if(!r.ok)throw Error(path)
   return r.text()
  }
  const report=(id,lines)=>$(id).replaceChildren(...lines.map(([title,ok])=>make('p',title+(ok?' · 정상':' · 확인 필요'),ok?'ok':'warn')))
  const paths=['/sitemap.xml','/news/feed.xml','/ads.txt','/robots.txt','/','/privacy.html','/news/match28.js']
  const [map,rss,seller,robots,home,privacy,script]=(await Promise.allSettled(paths.map(read))).map(r=>r.value||'')
  const xml=t=>new DOMParser().parseFromString(t,'application/xml')
  const list=[...xml(map).querySelectorAll('loc')].map(x=>x.textContent)
  const links=[...xml(rss).querySelectorAll('item>link')].map(x=>x.textContent)
  const url=links[0]||''
  const article=/^https:\/\/chukguchanggo\.com\/news\/\d{4}-\d\d-\d\d\/$/.test(url)?await read(new URL(url).pathname).catch(()=>''):''
  const data=[...article.matchAll(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/g)].flatMap(m=>{try{return [JSON.parse(m[1])]}catch{return []}})
  const landing=['/live/','/players/today/','/players/compare/']
  const pages=await Promise.all(landing.map(async path=>{
   const doc=new DOMParser().parseFromString(await read(path).catch(()=>''),'text/html')
   const canonical='https://chukguchanggo.com'+path
   return {title:doc.title,ok:list.includes(canonical)&&doc.querySelector('link[rel=canonical]')?.getAttribute('href')===canonical&&
    doc.querySelector('meta[property="og:url"]')?.content===canonical&&!!doc.querySelector('meta[name=description]')?.content&&
    !/noindex/i.test(doc.querySelector('meta[name=robots]')?.content||'')&&doc.querySelectorAll('h1').length===1&&
    Array.from(doc.querySelectorAll('script[type="application/ld+json"]')).some(x=>{try{return JSON.parse(x.textContent).url===canonical}catch{return false}}),
    clean:!!doc.title&&!doc.querySelector('ins.adsbygoogle,script[src*="adsbygoogle.js"]')}
  }))
  report('search43',[
   ['경기센터·해외파·비교 페이지 검색 정보',pages.every(p=>p.ok)&&new Set(pages.map(p=>p.title)).size===3],
   ['사이트맵 '+list.length+'개',list.length&&list.length===new Set(list).size&&robots.includes('https://chukguchanggo.com/sitemap.xml')],
   ['RSS 기사 '+links.length+'건',links.length&&links.every(v=>list.includes(v))],
   ['최신 기사 대표 이미지와 경로',data.some(d=>d['@type']==='NewsArticle'&&d.image&&d.mainEntityOfPage===url)&&data.some(d=>d['@type']==='BreadcrumbList')],
   ['검색 소유 확인 태그',home.includes('google-site-verification')&&home.includes('naver-site-verification')]
  ])
  const valid=t=>{
   const doc=new DOMParser().parseFromString(t,'text/html')
   const scripts=doc.querySelectorAll('script[src*="adsbygoogle.js"]')
   return scripts.length===1&&doc.head.contains(scripts[0])&&scripts[0].hasAttribute('async')&&scripts[0].getAttribute('src')==='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2139001800218485'
  }
  report('ads43',[
   ['경기·비교 화면 광고 코드 분리',pages.every(p=>p.clean)],
   ['ads.txt 판매자 ID',seller.split('\n').some(l=>l.replace(/\s/g,'')==='google.com,pub-2139001800218485,DIRECT,f08c47fec0942fa0')],
   ['홈과 최신 기사 게시자 코드',valid(home)&&valid(article)],
   ['개인정보 안내와 정정 문의',privacy.includes('Google AdSense')&&article.includes('/contact.html')&&article.includes('/privacy.html')]
  ])
  $('ads43').append(make('p',!script?'수동 광고 설정 확인 불가':/const slot='\d{10}'/.test(script)?'기사 중간 수동 광고 설정됨':'수동 광고 단위 미설정'))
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
  const header=rows.findIndex(x=>find(x,/^(조회수|Views|screenPageViews)$/i)>=0)
  if(header<0)throw Error()
  const keys=rows[header],k=find(keys,/^(페이지경로|페이지제목|Pagepath|Pagetitle|pagePath|pageTitle)/i)
  if(k<0)throw Error()
  const v=find(keys,/^(조회수|Views|screenPageViews)$/i),u=find(keys,/^(활성사용자(수)?|Activeusers)$/i)
  const count=s=>/^[\d,]+$/.test(s||'')?Number(s.replaceAll(',','')):null
  return rows.slice(header+1).filter(r=>r[k]&&!/^(총계|합계|Total)$/i.test(r[k])&&count(r[v])!=null).map(r=>({path:r[k].split('?')[0],views:count(r[v]),users:count(r[u])}))
 }
 let revision=0,googleReady
 function clear(){
  revision++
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
   if(!rows.length)throw Error()
   await index
   if(current!==revision)return
   render(rows,[['파일에 포함된 조회수',rows.reduce((n,r)=>n+r.views,0)],['페이지 항목',rows.length]],'CSV 집계 · 중복 방문을 피하기 위해 페이지별 사용자 수는 합산하지 않습니다.')
  }catch{$('notice').textContent='10MB 이하의 GA4 페이지 보고서 CSV와 열 이름을 확인하세요.'}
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
  clear();const current=revision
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
      const [total,items]=await Promise.all([fetchReport(['activeUsers','newUsers','sessions','screenPageViews']),fetchReport(['screenPageViews','activeUsers'],['pagePath']),index])
      if(current!==revision)return
      const counts=total[0]?.metricValues.map(x=>Number(x.value))||[0,0,0,0]
      const rows=items.map(x=>({path:x.dimensionValues[0].value,views:Number(x.metricValues[0].value),users:Number(x.metricValues[1].value)}))
      render(rows,['활성 사용자','신규 사용자','세션','조회수'].map((label,i)=>[label,counts[i]]),'GA4 · 어제까지 '+days+'일 · 속성 시간대 기준')
      $('connect').disabled=false
     }catch{fail()}
    }
   })
   auth.requestAccessToken()
  }catch{fail()}
 }
})()
