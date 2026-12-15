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
    input.placeholder='선수·구단·도구 검색'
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
