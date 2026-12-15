(() => {
  'use strict'
  const root=document.documentElement
  const theme=()=>{
    try {
      const value=localStorage.getItem('theme')
      if(value==='light'||value==='dark')return value
    }catch{}
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light'
  }
  root.dataset.theme=theme()
  // Detail documents share one header. The plain links remain usable if this script fails.
  const fallback=document.getElementById('cc-fallback')
  if (fallback) {
    const fragment=document.createElement('template')
    fragment.innerHTML=`<header id="cc-head"><div class="topbar">
  <a href="/" class="logo" aria-label="축구창고 홈"><img src="/logo-clear.png" width="624" height="168" alt="축구창고"></a>
  <div class="cc-actions">
    <div id="gs-wrap"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" id="gsearch" autocomplete="off" aria-label="선수·경기·도구 검색" placeholder="선수·경기·도구 검색" aria-controls="gs-out" aria-expanded="false"><div id="gs-out" hidden></div></div>
    <div class="settings"><button type="button" id="settings-toggle" aria-label="화면 설정" aria-controls="settings-panel" aria-expanded="false"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg></button>
    <div id="settings-panel" hidden><button type="button" data-theme-choice="light">화이트 모드</button><button type="button" data-theme-choice="dark">블랙 모드</button></div></div>
  </div>
</div></header>
<nav aria-label="주요 메뉴" id="main-navigation"><div class="cc-scroll"><ul><li><a href="/" data-nav="home">홈</a></li><li><a href="/#intl" data-nav="intl">해외축구</a></li><li><a href="/#domestic" data-nav="domestic">국내축구</a></li><li><a href="/#national" data-nav="national">국가대표</a></li><li><a href="/#transfer" data-nav="transfer">이적시장</a></li><li><a href="/#matches" data-nav="matches">일정·순위</a></li><li><a href="/players/korean/" data-nav="players">해외파</a></li><li><a href="/news/" data-nav="news">분석·칼럼</a></li><li><a href="/tools/" data-nav="tools">게임·도구</a></li><li><a href="/teams/" data-nav="teams">구단 찾기</a></li></ul></div></nav>
<nav aria-label="모바일 메뉴" id="sg-bottomnav"><a href="/" data-nav="home"><span>홈</span></a><a href="/#matches" data-nav="matches"><span>일정·순위</span></a><a href="/players/korean/" data-nav="players"><span>해외파</span></a><a href="/news/" data-nav="news"><span>뉴스</span></a><a href="/tools/" data-nav="tools"><span>게임·도구</span></a></nav>`
    const section=fallback.dataset.section
    for(const link of fragment.content.querySelectorAll('a[data-nav]')){
      if(link.dataset.nav===section){
        link.classList.add('on')
        link.setAttribute('aria-current','page')
      }
    }
    fallback.replaceWith(fragment.content)
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const $=id=>document.getElementById(id)
    const menu=$('main-navigation')
    if(!menu)return
    const scroller=menu.querySelector('.cc-scroll')
    const reveal=()=>{
      const current=menu.querySelector('a[aria-current="page"]')
      if(!current)return
      const rect=current.getBoundingClientRect(),area=scroller.getBoundingClientRect()
      if(rect.left<area.left || rect.right>area.right)scroller.scrollLeft+=rect.left-area.left-(area.width-rect.width)/2
    }
    reveal()
    new MutationObserver(reveal).observe(menu,{attributes:true,subtree:true,attributeFilter:['aria-current']})
    window.addEventListener('resize',reveal)
    const home=document.body.classList.contains('cc-home')
    const sync=()=>{
      const mode=theme()
      if(home)window.applyTheme?.(mode)
      else root.dataset.theme=mode
      document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===mode)))
    }
    window.addEventListener('pageshow',e=>{if(e.persisted){sync();reveal()}})
    window.addEventListener('storage',e=>{if(e.key==='theme')sync()})
    bindSearch($('gsearch'),$('gs-out'),$('gs-wrap'))
    if(home)return
    // Directory pages retain their native catalog filter and settings controls.
    if(!$('catalog-search')){
      const toggle=$('settings-toggle'),panel=$('settings-panel')
      const show=visible=>{panel.hidden=!visible;toggle.setAttribute('aria-expanded',String(visible))}
      toggle.onclick=()=>show(panel.hidden)
      panel.querySelectorAll('button').forEach(b=>{
        b.onclick=()=>{
          const mode=b.dataset.themeChoice
          root.dataset.theme=mode
          try{localStorage.setItem('theme',mode)}catch{}
          for(const el of panel.querySelectorAll('button'))el.setAttribute('aria-pressed',String(el===b))
          show(false)
          toggle.focus()
        }
      })
      sync()
      document.addEventListener('click',e=>{if(!e.target.closest('.settings'))show(false)})
      document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){show(false);toggle.focus()}})
    }
  })
  function bindSearch(input,out,wrap){
    if(!input||!out||!wrap)return
    input.placeholder=innerWidth<=370?'축구 검색':'선수·구단·도구 검색'
    input.setAttribute('aria-label','선수, 구단, 경기 해설과 도구 검색')
    input.setAttribute('aria-controls',out.id)
    const key='cc.searchRecent.v1'
    function enabled(){
      try{return JSON.parse(localStorage.getItem('cc.recent.v1'))?.enabled!==false}catch{return false}
    }
    function get(){
      try{
        const items=JSON.parse(localStorage.getItem(key))
        return enabled()&&Array.isArray(items)?items.filter(x=>typeof x==='string'&&x.length>0&&x.length<=60).slice(0,6):[]
      }catch{return []}
    }
    function save(items){
      try{
        if(items.length&&enabled())localStorage.setItem(key,JSON.stringify(items.slice(0,6)))
        else localStorage.removeItem(key)
      }catch{}
    }
    const make=(tag,text,cls)=>{
      const n=document.createElement(tag)
      if(text)n.textContent=text
      if(cls)n.className=cls
      if(tag==='button')n.type='button'
      return n
    }
    const open=flag=>{
      out.hidden=!flag;input.setAttribute('aria-expanded',String(flag))
      if(!flag)return
      out.style.removeProperty('right')
      const r=out.getBoundingClientRect(),vw=document.documentElement.clientWidth
      const shift=Math.max(6-r.left,Math.min(0,vw-r.right-6))
      if(shift)out.style.setProperty('right',((parseFloat(getComputedStyle(out).right)||0)-shift)+'px','important')
    }
    window.addEventListener('resize',()=>{if(!out.hidden)open(true)})
    const marks={"arsenal":["ARS","#c3243a","#fff"],"atletico":["ATM","#c3243a","#fff"],"augsburg":["FCA","#c3243a","#fff"],"barcelona":["BAR","#152e57","#e4354c"],"bayern-munich":["FCB","#c3243a","#fff"],"besiktas":["BJK","#212935","#fff"],"birmingham-city":["BIR","#1653ad","#fff"],"celtic":["CEL","#078653","#fff"],"chelsea":["CHE","#1653ad","#fff"],"club-brugge":["CLU","#1957a1","#ffd643"],"gladbach":["BMG","#078653","#fff"],"grasshopper":["GCA","#1653ad","#fff"],"lafc":["LAFC","#212935","#fff"],"liverpool":["LIV","#c3243a","#fff"],"mainz-05":["M05","#c3243a","#fff"],"man-city":["MCI","#1979ad","#c1f0ff"],"man-utd":["MUN","#c3243a","#fff"],"midtjylland":["FCM","#23262f","#e02e47"],"nacional":["NAC","#f3f6f8","#1c3452"],"porto":["FCP","#1653ad","#fff"],"rangers":["RAN","#1653ad","#fff"],"real-madrid":["RMA","#f3f6f8","#1c3452"],"red-star-belgrade":["CZV","#c3243a","#fff"],"schalke-04":["S04","#1653ad","#fff"],"stoke-city":["STK","#c3243a","#fff"],"swansea-city":["SWA","#212935","#fff"],"tottenham":["TOT","#f3f6f8","#1c3452"],"westerlo":["WES","#ffd046","#1e252e"],"brighton":["BHA","#095546","#e6f4d3"],"brentford":["BRE","#095546","#e6f4d3"],"hull-city":["HUL","#095546","#e6f4d3"],"leeds":["LEE","#095546","#e6f4d3"],"aston-villa":["AVL","#095546","#e6f4d3"],"newcastle":["NEW","#095546","#e6f4d3"],"bournemouth":["BOU","#095546","#e6f4d3"],"everton":["EVE","#095546","#e6f4d3"],"nottingham-forest":["NFO","#095546","#e6f4d3"],"coventry":["COV","#095546","#e6f4d3"],"fulham":["FUL","#095546","#e6f4d3"],"sunderland":["SUN","#095546","#e6f4d3"],"ipswich":["IPS","#095546","#e6f4d3"],"crystal-palace":["CRY","#095546","#e6f4d3"],"real-betis":["BET","#095546","#e6f4d3"],"sevilla":["SEV","#095546","#e6f4d3"],"real-sociedad":["RSO","#095546","#e6f4d3"],"athletic-club":["ATH","#095546","#e6f4d3"],"villarreal":["VIL","#095546","#e6f4d3"],"alaves":["ALA","#095546","#e6f4d3"],"racing-santander":["RAC","#095546","#e6f4d3"],"deportivo":["DEP","#095546","#e6f4d3"],"osasuna":["OSA","#095546","#e6f4d3"],"espanyol":["ESP","#095546","#e6f4d3"],"rayo-vallecano":["RAY","#095546","#e6f4d3"],"valencia":["VAL","#095546","#e6f4d3"],"celta-vigo":["CEL","#095546","#e6f4d3"],"levante":["LEV","#095546","#e6f4d3"],"getafe":["GET","#095546","#e6f4d3"],"elche":["ELC","#095546","#e6f4d3"],"malaga":["MCF","#095546","#e6f4d3"],"dortmund":["DOR","#095546","#e6f4d3"],"leverkusen":["B04","#095546","#e6f4d3"],"freiburg":["SCF","#095546","#e6f4d3"],"leipzig":["RBL","#095546","#e6f4d3"],"frankfurt":["SGE","#095546","#e6f4d3"],"werder-bremen":["SVW","#095546","#e6f4d3"],"elversberg":["ELV","#095546","#e6f4d3"],"stuttgart":["VFB","#095546","#e6f4d3"],"koln":["KOE","#095546","#e6f4d3"],"hoffenheim":["TSG","#095546","#e6f4d3"],"hamburg":["HSV","#095546","#e6f4d3"],"paderborn":["SCP","#095546","#e6f4d3"],"union-berlin":["FCU","#095546","#e6f4d3"],"lazio":["LAZ","#095546","#e6f4d3"],"inter":["INT","#095546","#e6f4d3"],"ac-milan":["MIL","#095546","#e6f4d3"],"roma":["ROMA","#095546","#e6f4d3"],"como":["COMO","#095546","#e6f4d3"],"frosinone":["FRO","#095546","#e6f4d3"],"juventus":["JUV","#095546","#e6f4d3"],"bologna":["BOL","#095546","#e6f4d3"],"atalanta":["ATA","#095546","#e6f4d3"],"napoli":["NAP","#095546","#e6f4d3"],"genoa":["GEN","#095546","#e6f4d3"],"cagliari":["CAG","#095546","#e6f4d3"],"torino":["TOR","#095546","#e6f4d3"],"monza":["MON","#095546","#e6f4d3"],"lecce":["LEC","#095546","#e6f4d3"],"fiorentina":["FIO","#095546","#e6f4d3"],"sassuolo":["SAS","#095546","#e6f4d3"],"parma":["PAR","#095546","#e6f4d3"],"venezia":["VEN","#095546","#e6f4d3"],"udinese":["UDI","#095546","#e6f4d3"],"psg":["PSG","#095546","#e6f4d3"],"marseille":["OLM","#095546","#e6f4d3"],"paris-fc":["PAR","#095546","#e6f4d3"],"lyon":["LYON","#095546","#e6f4d3"],"monaco":["MON","#095546","#e6f4d3"],"rennes":["REN","#095546","#e6f4d3"],"lille":["LILL","#095546","#e6f4d3"],"lorient":["LOR","#095546","#e6f4d3"],"brest":["BRE","#095546","#e6f4d3"],"lens":["RCL","#095546","#e6f4d3"],"nice":["NICE","#095546","#e6f4d3"],"toulouse":["TOU","#095546","#e6f4d3"],"le-mans":["MNS","#095546","#e6f4d3"],"troyes":["TRY","#095546","#e6f4d3"],"strasbourg":["STR","#095546","#e6f4d3"],"auxerre":["AUX","#095546","#e6f4d3"],"angers":["ANG","#095546","#e6f4d3"],"le-havre":["HAC","#095546","#e6f4d3"],"fc-seoul":["SEO","#095546","#e6f4d3"],"daejeon":["DJU","#095546","#e6f4d3"],"ulsan":["ULS","#095546","#e6f4d3"],"gangwon":["GWN","#095546","#e6f4d3"],"jeonbuk":["JEO","#095546","#e6f4d3"],"incheon":["INC","#095546","#e6f4d3"],"jeju":["JEJ","#095546","#e6f4d3"],"anyang":["ANY","#095546","#e6f4d3"],"pohang":["POH","#095546","#e6f4d3"],"gimcheon":["GIM","#095546","#e6f4d3"],"bucheon":["BUC","#095546","#e6f4d3"],"gwangju":["GFC","#095546","#e6f4d3"],"suwon-samsung":["SSB","#095546","#e6f4d3"],"suwon-fc":["SUF","#095546","#e6f4d3"],"seoul-eland":["SEL","#095546","#e6f4d3"],"daegu":["DAE","#095546","#e6f4d3"],"hwaseong":["HWA","#095546","#e6f4d3"],"busan":["BUS","#095546","#e6f4d3"],"asan":["ASA","#095546","#e6f4d3"],"gimpo":["GMP","#095546","#e6f4d3"],"seongnam":["SEO","#095546","#e6f4d3"],"gyeongnam":["GYE","#095546","#e6f4d3"],"paju":["PAJ","#095546","#e6f4d3"],"cheonan":["CHE","#095546","#e6f4d3"],"cheongju":["CHJ","#095546","#e6f4d3"],"yongin":["YON","#095546","#e6f4d3"],"ansan":["ANS","#095546","#e6f4d3"],"jeonnam":["JEO","#095546","#e6f4d3"],"gimhae":["GHA","#095546","#e6f4d3"]}
    let pending=false, catalog, clubScript
    function clubImage(face,id){
      // The shared search also runs on pages without a fixture list.
      if(!window.ccMark?.searchURL&&!clubScript){
        clubScript=new Promise(resolve=>{
          const script=document.createElement('script')
          script.src='/club-mark.js?v=33'
          script.onload=script.onerror=()=>resolve()
          document.head.append(script)
        })
      }
      Promise.resolve(clubScript).then(()=>{
        const src=window.ccMark?.searchURL?.(id)
        if(!src||!face.isConnected)return
        const img=make('img')
        img.alt='';img.decoding='async';img.width=26;img.height=26
        img.onload=()=>{
          face.className='search-crest32'
          face.replaceChildren(img)
        }
        img.src=src
      })
    }
    function icon(item){
      const id=item.id.replace(/^(player|club)-/,'')
      const face=make('span','','finder30')
      face.setAttribute('aria-hidden','true')
      if(item.kind==='club'&&Object.hasOwn(marks,id)){
        const [name,color,trim]=marks[id]
        face.classList.add('crest30')
        face.style.setProperty('--team',color)
        face.style.setProperty('--accent',trim)
        face.append(make('i',name))
        clubImage(face,id)
      }else if(item.kind==='player'&&/^player-[a-z-]+$/.test(item.id)&&['해외파','경기 일정'].includes(item.category)&&id!=='korean'){
        face.textContent=item.title.slice(0,2)
        catalog??=window.ccPhotoCatalog||fetch('/player-photos/catalog.json').then(r=>r.json()).catch(()=>({}))
        catalog.then(data=>{
          const p=data?.[id]?.photo
          if(!face.isConnected||!p?.credit||!['CC0','CC BY 3.0','CC BY 4.0','CC BY-SA 4.0'].includes(p.license)||
            !p.terms?.startsWith('https://creativecommons.org/')||!p.source?.startsWith('https://commons.wikimedia.org/wiki/File:')||!Array.isArray(p.focus))return
          const file=id==='seol-young-woo'?p.file:p.small
          if(!/^[a-z-]+\.webp$/.test(file))return
          const [x,y,side]=p.focus
          if(![x,y,side].every(Number.isFinite)||side<=0)return
          const img=make('img')
          img.alt='';img.decoding='async'
          img.style.height=10100/side+'%'
          img.style.setProperty('transform','translate(-'+x+'%, -'+y+'%)','important')
          img.onload=()=>face.replaceChildren(img)
          img.src='/player-photos/'+file
        })
      }else face.textContent=({tools:'도구',brief:'해설',club:'구단',player:'선수'})[item.kind]||'읽기'
      return face
    }
    function history(){
      const items=get()
      if(!items.length){open(false);return}
      const head=make('div','','finder-head30'),all=make('button','전체 삭제')
      all.onclick=()=>{save([]);input.focus();draw()}
      head.append(make('strong','최근 검색어'),all);out.append(head)
      for(const word of items){
        const row=make('div','','finder-recent30'),go=make('button',word),del=make('button','×')
        go.onclick=()=>{input.value=word;input.focus();load();draw()}
        del.setAttribute('aria-label',word+' 검색어 삭제')
        del.onclick=()=>{save(items.filter(x=>x!==word));input.focus();draw()}
        row.append(go,del);out.append(row)
      }
      open(true)
    }
    let timer40
    function draw(){
      clearTimeout(timer40)
      const q=input.value.trim(),index=window.ccSearchIndex
      out.replaceChildren()
      if(!q){history();return}
      const found=index?window.ccStories.search(q,index):[]
      // Exact and prefix club matches precede articles referencing their nickname.
      const term=q.toLowerCase().replace(/\s/g,'')
      const prefix=index?.filter(x=>x.kind==='club'&&x.url!=='/teams/'&&
        (x.title.replace(/\s/g,'').toLowerCase().startsWith(term)||x.alias?.split(/\s+/).some(a=>a.toLowerCase()===term)))||[]
      const playerFirst=found[0]?.category==='해외파'&&found[0].title.toLowerCase().replace(/\s/g,'').startsWith(term)
      if(prefix.length&&!playerFirst&&found[0]?.category!=='경기 일정'){
        found.splice(0,found.length,...[...new Set([...prefix,...found])].slice(0,8))
      }
      if(index&&term.length>=2){
        const hit=found.find(x=>x.category==='경기 일정'&&x.url.includes('?player=')&&/^\/players\/schedule\//.test(x.url))||found.find(x=>['player','club','tools'].includes(x.kind)&&x.title.replace(/\s/g,'').toLowerCase().startsWith(term))
        const safe=hit?hit.title.split(' 경기')[0].replace(' 소속팀 일정·중계',' 일정').slice(0,38):['해외파','일정','순위','경기','이적시장','분석','칼럼','실시간'].includes(term)?term:'기타'
        timer40=setTimeout(()=>{
          if(typeof window.gtag==='function')window.gtag('event','search_summary',{search_term:safe,result_group:found.length?'hits':'empty'})
        },750)
      }
      if(!found.length){
        const msg=make('p',pending?'검색 목록을 불러오고 있어요.':index?'검색 결과가 없습니다. 다른 검색어를 입력하세요.':'검색 목록을 불러오지 못했어요. 다시 입력해 주세요.')
        msg.setAttribute('role','status');out.append(msg)
      }
      found.forEach((item,i)=>{
        const row=make('div','','discovery-result'),a=make('a'),copy=make('span','','finder-text30')
        a.href=item.url
        const kind={player:'선수',club:'구단',brief:'해설',tools:'도구'}[item.kind]||'매거진'
        const shortTitle=item.kind==='club'&&item.url!=='/teams/'?item.title.split(' 경기')[0]:item.title
        copy.append(make('small',kind+' · '+(item.category||'축구창고')),make('strong',shortTitle))
        a.append(icon(item),copy)
        a.addEventListener('click',()=>{
          if(q.length<=60)save([q,...get().filter(s=>s.toLowerCase()!==q.toLowerCase())])
          if(typeof window.gtag==='function')window.gtag('event','search_result_click',{result_path:a.pathname,result_position:i+1})
        })
        row.append(a)
        const tools=window.ccSearchTools
        if(item.kind==='tools'&&tools){
          const b=make('button')
          b.dataset.searchSave=item.id;b.setAttribute('aria-label',item.title+' 저장')
          const sync=()=>{const on=tools.has(item.id);b.textContent=on?'저장됨':'저장';b.setAttribute('aria-pressed',String(on))}
          b.onclick=()=>{tools.toggle(item.id);sync()};sync();row.append(b)
        }
        out.append(row)
      })
      open(true)
    }
    async function load(){
      if(window.ccSearchIndex||pending||!window.ccStories)return
      pending=true
      try{
        if(window.ccSearchLoading)await window.ccSearchLoading
        if(!window.ccSearchIndex){
          const response=await fetch('/discovery-index.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)})
          if(response.ok)window.ccSearchIndex=window.ccStories.select(await response.json()).index
        }
      }catch{}finally{pending=false;if(input===document.activeElement)draw()}
    }
    input.addEventListener('focus',()=>{load();draw()})
    input.addEventListener('input',()=>{load();draw()})
    input.addEventListener('click',()=>{if(out.hidden)draw()})
    document.addEventListener('click',e=>{if(!e.composedPath().includes(wrap))open(false)})
    wrap.addEventListener('focusout',e=>{if(e.relatedTarget&&!wrap.contains(e.relatedTarget))open(false)})
    wrap.addEventListener('keydown',e=>{
      if(e.isComposing||e.keyCode===229||out.hidden)return
      const links=[...out.querySelectorAll('a,.finder-recent30 button:first-child')],i=links.indexOf(e.target)
      if(e.key==='Escape'){e.preventDefault();input.focus();open(false);return}
      if(!links.length)return
      if(e.key==='Enter'&&e.target===input&&input.value.trim()){e.preventDefault();links[0].click()}
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault()
        const next=i+(e.key==='ArrowDown'?1:-1)
        if(next===-1||next===links.length)input.focus()
        else links[next<0?links.length-1:next].focus()
      }
    })
  }
})()

;(()=>{
 const event=(name,attrs)=>{if(typeof window.gtag==='function')window.gtag('event',name,attrs)}
 let loading
 window.ccCard40=(host,card)=>{
  if(!host||host.querySelector('.save40'))return
  const b=document.createElement('button')
  b.type='button';b.className='save40';b.textContent='↓ '+card.kind+' 카드 저장'
  b.style.cssText='display:block;margin:12px auto;padding:11px 19px;border:1px solid #699586;border-radius:999px;font:700 14px system-ui;background:#10342e;color:#d6ff73;cursor:pointer'
  b.onclick=async()=>{
   b.disabled=true
   try{
    if(!window.ccExport40)await (loading||=new Promise((resolve,reject)=>{
     const s=document.createElement('script');s.onload=resolve;s.onerror=reject;s.src='/pulse/cards40.js';document.head.append(s)
    }))
    await window.ccExport40(b,card)
    event('card_preview',{card_type:card.kind})
   }catch{loading=null;b.textContent='카드 다시 만들기'}
   finally{b.disabled=false}
  }
  host.append(b)
 }
 function profile(p,host){
  if(!p||!host||![p.goals,p.assists].every(Number.isFinite))return
  const apps=p.apps??p.starts+p.subs
  window.ccCard40(host,{title:p.name,big:p.goals+'골  ·  '+p.assists+'도움',club:p.club,sub:p.season+'  /  정규리그',line:apps+'경기'+(p.minutes==null?'':'  ·  '+p.minutes+'분'),kind:'선수 기록',day:p.checked})
 }
 document.addEventListener('cc-players',e=>{
  const root=document.querySelector('#results[data-id]')
  if(root)profile(e.detail.find(p=>p.id===root.dataset.id),root.querySelector('.hero'))
 })
 document.addEventListener('cc-profile40',e=>profile(e.detail,document.querySelector('#career36>p')))
 document.addEventListener('click',e=>{
  const a=e.target.closest('#main-navigation a[data-nav],#sg-bottomnav a[data-nav]')
  if(a)event('menu_select',{menu_name:a.dataset.nav,menu_position:a.closest('#sg-bottomnav')?'bottom':'header'})
 },true)
 document.addEventListener('DOMContentLoaded',()=>{
  const path=location.pathname
  const player=path.match(/^\/players\/(atlas\/\d+|[a-z-]+)\/$/)
  if(player&&(document.querySelector('#career36')||document.querySelector('#results[data-id]')&&player[1]!=='korean'))event('player_view',{player_slug:player[1]})
  try{
   const day=new Date(Date.now()+32400000).toISOString().slice(0,10),key='cc.visitDay40',prev=localStorage.getItem(key)
   if(!prev||prev<day){
    const days=(Date.parse(day)-Date.parse(prev))/86400000
    event('daily_visit',{visit_type:!prev?'first':days<=1?'next_day':days<=7?'within_week':'later'})
    localStorage.setItem(key,day)
   }
  }catch{}
  const seen=new Set()
  document.querySelectorAll('#main-navigation a[data-nav],#sg-bottomnav a[data-nav]').forEach(a=>seen.add(a.dataset.nav))
  if(seen.size)event('menu_view',{menu_name:document.querySelector('[data-nav][aria-current=page]')?.dataset.nav||'home'})
 })
})()


window.ccExtraPlayers40=async(raw=false)=>{
 const read=path=>fetch('/players/'+path+'.json',{cache:'no-cache',signal:AbortSignal.timeout(6000)}).then(r=>r.json()).then(d=>d.players).catch(()=>[])
 const [pool,items]=await Promise.all([read('atlas/pool'),read('coverage')])
 return pool.filter(p=>p.kr&&/^\d+$/.test(p.id)).map(p=>{
  const entry=items.find(i=>i.id===p.id&&i.team===p.profile.team)
  const news=(entry?.news||[]).filter(n=>/^https:\/\//.test(n.url))
  const g=p.form?.games?.[0]
  if(g&&!news.some(n=>n.url===g.source))news.push({date:g.date,url:g.source,source:'풋몹 경기 기록',title:g.opponent+'전 '+g.status+(g.minutes?' '+g.minutes+'분':'')+' · '+g.score})
  news.sort((a,b)=>b.date.localeCompare(a.date))
  const fixtures=(entry?.fixtures||[]).filter(f=>/^https:\/\//.test(f.source)&&Date.parse(f.kickoff)>Date.now()-5*3600000&&(!g||g.date<f.kickoff.slice(0,10)))
  const next=p.profile.next
  if(next&&!fixtures.some(f=>String(f.key)===String(next[3])||f.kickoff.startsWith(next[0]))&&(!entry||entry.fixtures.every(x=>x.checked<p.checked))){
   const [t,h,a,key]=next
   if([h,a].includes(p.club)&&/^\d+$/.test(key)&&Date.parse(t+':00+09:00')>Date.now())fixtures.push({key,kickoff:t+':00+09:00',opponent:p.club===h?a:h,venue:p.club===h?'홈':'원정',competition:'소속팀 경기',source:'https://www.fotmob.com/match/'+key,checked:p.checked})
  }
  fixtures.sort((a,b)=>a.kickoff.localeCompare(b.kickoff))
  return {...p,news:news.slice(0,5),fixtures,club:raw?p.club:(p.clubKo||p.club)}
 })
}

;(()=>{
 'use strict'
 const icons={
  home:'M3 10l9-7 9 7v10a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1Z',
  matches:'M5 5h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2ZM7 3v4m10-4v4M3 10h18M7 14h2m3 0h1m3 0h1M7 17h2m3 0h1',
  players:'M8 3l-6 3 2 6 3-1v10h10V11l3 1 2-6-6-3c-.7 4.1-7.3 4.1-8 0ZM10 10h4l-2 6',
  news:'M5 4h16v15a2 2 0 01-2 2H5a2 2 0 01-2-2V8h3v10M9 8h8m-8 4h8m-8 4h4m-7-8V4',
  tools:'M8 6h8q4 0 5 6l1 5q0 5-4 2l-3-3H9l-3 3q-4 3-4-2l1-5q1-6 5-6ZM6 11h4m-2-2v4m8-3h.1M18 12h.1',
  star:'M12 2.7l3 6 6.4.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6L9 8.7Z',
  live:'M5 5a10 10 0 000 14m14-14a10 10 0 010 14M8 8a6 6 0 000 8m8-8a6 6 0 010 8M10 12a2 2 0 104 0 2 2 0 10-4 0',
  menu:'M3 5h18M3 12h18M3 19h18',close:'M5 5l14 14M19 5 5 19',
  prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',go:'M4 12h16m-6-6 6 6-6 6',
  compare:'M4 4h6v16H4ZM14 4h6v16h-6ZM4 10h6m4 4h6',
  transfer:'M3 7h17l-4-4M21 17H4l4 4',
  teams:'M12 2 3.5 5v6Q4 18 12 22q8-4 8.5-11V5ZM8 8h8m-4 0v7',
  rank:'M3 11h5v10H3ZM10 4h5v17h-5ZM17 14h4v7h-4Z',
  ball:'M2 12a10 10 0 1020 0 10 10 0 10-20 0ZM12 7l5 4-2 5H9l-2-5ZM12 2v5m5 4 4-2m-6 7 3 4m-9-4-3 4m1-9-4-2',
  intl:'M2 12a10 10 0 1020 0 10 10 0 10-20 0ZM2 12h20M12 2q-10 10 0 20 10-10 0-20',
  domestic:'M3 20V8l4-4h10l4 4v12H3ZM3 9h18M8 20v-6h8v6',
  national:'M5 21V4q3-3 7 0t8 0v10q-4 3-8 0t-7 0'
 }
 function icon(name,size=20){
  const box=document.createElementNS('http://www.w3.org/2000/svg','svg')
  const path=document.createElementNS(box.namespaceURI,'path')
  const attrs={viewBox:'0 0 24 24',width:size,height:size,fill:'none',stroke:'currentColor','stroke-linecap':'round','stroke-linejoin':'round','stroke-width':1.8,'aria-hidden':'true',class:'glyph42'}
  for(const [k,v] of Object.entries(attrs))box.setAttribute(k,v)
  path.setAttribute('d',icons[name]||icons.ball);box.append(path)
  return box
 }
 window.ccIcon42=icon
 function init(){
  const menu=document.getElementById('main-navigation'),head=document.querySelector('#cc-head .topbar')
  if(!menu||!head)return
  const make=(tag,label,cls)=>{const n=document.createElement(tag);n.className=cls||'';if(label)n.textContent=label;return n}
  for(const a of document.querySelectorAll('#sg-bottomnav a[data-nav]'))a.prepend(icon(a.dataset.nav,21))
  const star=make('a','관심 목록','saved42')
  star.href='/?favorites=1';star.prepend(icon('star',17))
  document.getElementById('gs-wrap')?.before(star)
  if(innerWidth<=370&&document.getElementById('gsearch'))document.getElementById('gsearch').placeholder='축구 검색'
  const more=make('button',null,'more42')
  more.type='button';more.setAttribute('aria-label','전체 메뉴');more.setAttribute('aria-haspopup','dialog')
  more.append(icon('menu',21));menu.append(more)
  const box=make('dialog',null,'menu42'),top=make('div'),title=make('strong','전체 메뉴'),close=make('button')
  box.setAttribute('aria-label','전체 메뉴')
  close.type='button';close.setAttribute('aria-label','메뉴 닫기');close.append(icon('close'))
  const links=make('div',null,'short42')
  for(const link of menu.querySelectorAll('a[data-nav]')){
   const a=make('a',link.textContent.trim())
   a.href=link.href;a.prepend(icon(link.dataset.nav))
   if(link.getAttribute('aria-current')==='page')a.setAttribute('aria-current','page')
   a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();box.close();link.click()}}
   links.append(a)
  }
  for(const [url,label,name] of [['/live/','실시간 경기','live'],['/?favorites=1','관심 목록','star'],['/players/today/','오늘의 해외파','players'],['/players/compare/','선수 비교','compare'],['/transfer/','이적 검색','transfer'],['/mag/','매거진','news']]){
   const a=make('a',label);a.href=url;a.prepend(icon(name));links.append(a)
  }
  top.append(title,close);box.append(top,links);document.body.append(box)
  more.onclick=()=>{
   for(const [i,a] of [...menu.querySelectorAll('a[data-nav]')].entries()){
    if(a.getAttribute('aria-current')==='page')links.children[i].setAttribute('aria-current','page')
    else links.children[i].removeAttribute('aria-current')
   }
   box.showModal();close.focus()
  }
  close.onclick=()=>box.close()
  box.onclick=e=>{if(e.target===box)box.close()}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init)
 else init()
})()
