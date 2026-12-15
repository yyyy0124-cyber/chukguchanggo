// Section navigation, shared score data, and dated editorial selections.
(() => {
  'use strict'
  const by=id=>document.getElementById(id)
  const view=id=>document.querySelector('main [data-view="'+id+'"]')
  const el=(tag,cls='',text)=>{
    const n=document.createElement(tag)
    if(cls)n.className=cls
    if(text!=null)n.textContent=text
    return n
  }
  const link=(url,text,cls)=>{
    const a=el('a',cls,text)
    a.href=url
    if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}
    return a
  }
  const group=(label,items,selected,act)=>{
    const nav=el('div','menu26')
    nav.setAttribute('role','group')
    nav.setAttribute('aria-label',label)
    for(const [id,name] of items){
      const b=el('button','',name)
      b.type='button'
      b.dataset.filter=id
      b.setAttribute('aria-pressed',String(selected===id))
      b.onclick=()=>{
        for(const n of nav.children)n.setAttribute('aria-pressed',String(n===b))
        act(id)
      }
      nav.append(b)
    }
    return nav
  }
  function heading(title,href,label){
    const line=el('div','line26')
    line.append(el('h2','',title))
    if(href)line.append(link(href,label+' ↗'))
    return line
  }
  function panel(id,href,label){
    const v=view(id),head=v.querySelector('.edition-heading')
    const mount=el('div','hub26')
    v.classList.add('edition26')
    head.id='heading26-'+id
    if(href)head.append(link(href,label+(href.startsWith('https')?' ↗':' ›'),'top26'))
    head.after(mount)
    return mount
  }
  function fold(v,title,items){
    const nodes=items.filter(Boolean)
    if(!nodes.length)return
    const d=el('details','fold26')
    d.append(el('summary','',title),...nodes)
    v.append(d)
  }
  function updates(n,fn){
    new MutationObserver(fn).observe(n,{childList:true,subtree:true,characterData:true})
    fn()
  }
  // Only photographs with a reviewed catalogue entry can replace the name fallback.
  let photos
  function faces(){
    if(!photos)return
    for(const slot of document.querySelectorAll('.edition26 [data-face]')){
      if(slot.querySelector('img'))continue
      const face=photos.portrait(slot.dataset.face)
      if(face)slot.append(face)
    }
  }
  document.addEventListener('cc-home-photos',e=>{photos=e.detail;faces()})
  function portrait(id,name){
    const slot=el('span','face26',name[0])
    slot.setAttribute('aria-hidden','true')
    slot.dataset.face=id
    return slot
  }
  const k2={
    name:'K리그2',id:'kor.2',checked:'2026-12-01',next:[],
    standings:'https://www.kleague.com/match/pdfDownload.do?gameId=274&meetSeq=2&year=2026',
    results:[['12.05','서울 이랜드','대구',0,2,'PO'],['12.02','대구','화성',1,1,'준PO'],['12.02','서울 이랜드','부산',1,1,'준PO']],
    table:[['수원 삼성',32,29,70],['수원FC',32,27,64],['서울 이랜드',32,21,61],['대구FC',32,21,60],['화성FC',32,13,51]]
  }
  const leagueOrder=[['all','전체'],['eng.1','EPL'],['esp.1','라리가'],['ger.1','분데스리가'],['ita.1','세리에 A'],['fra.1','리그 1']]
  const leagues=new Map(leagueOrder)
  function leagueOf(label){
    const s=label.replace(/\s/g,'')
    return [/프리미어리그|EPL/i,/라리가|LaLiga/i,/분데스리가/,/세리에A/i,/리그1/].map((r,i)=>r.test(s)?leagueOrder[i+1][0]:null).find(Boolean)
  }
  function boards(v,mount){
    const grid=el('section','league26')
    mount.append(grid)
    let selected,mode
    function draw(request=false){
      grid.hidden=!selected
      if(!selected)return
      const l=selected===k2.id?k2:window.ccLeaguePanel(selected,request&&!v.hidden)
      if(!l)return
      const korean=l.id.startsWith('kor.')
      const next=mode==='next' || (!mode && l.next.length)
      const live=next?l.liveNext:l.liveResults
      const guardian='https://www.theguardian.com/football/'+l.path+'/'
      const url=korean?'https://www.kleague.com/schedule.do':live?'https://www.espn.com/soccer/schedule/_/league/'+l.id:guardian+(next?'fixtures':'results')
      const fixtures=el('div','box26')
      const top=heading(l.name)
      const buttons=group(l.name+' 경기 구분',[['results','결과'],['next','예정']],next?'next':'results',value=>{
        mode=value
        draw()
        grid.querySelector('[data-filter="'+value+'"]').focus({preventScroll:true})
      })
      top.append(buttons)
      fixtures.append(top)
      const list=next?l.next:l.results
      for(const [date,h,a,x,y,tag] of list.slice(0,4)){
        const row=el('div','match26')
        const day=el('small','',next?date.slice(5,10).replace('-','.'):date)
        if(tag)day.append(el('span','',tag))
        row.append(day,el('span','',h),el('b','',next?date.slice(11,16):x+' : '+y),el('span','',a))
        fixtures.append(row)
      }
      if(!list.length)fixtures.append(el('div','empty26',next?'표시할 예정 경기가 없습니다.':'표시할 결과가 없습니다.'))
      const foot=el('div','foot26')
      foot.append(el('span','',next||live?'한국시간':korean?'2026 시즌':'현지 날짜 · '+(l.resultsChecked||window.ccLeagueData.checked)),link(url,'전체 일정·결과 ↗'))
      fixtures.append(foot)
      const ranks=el('div','box26')
      const th=heading(korean?'정규리그 순위':'리그 순위')
      th.append(el('small','','상위 5팀'))
      const table=el('table','table26')
      table.setAttribute('aria-label',l.name+' 상위 5팀')
      const head=table.createTHead().insertRow()
      for(const label of ['순위','구단','경기','득실','승점'])head.append(el('th','',label))
      const body=table.createTBody()
      for(const [i,[name,played,gd,points]] of l.table.entries()){
        const row=body.insertRow()
        for(const t of [i+1,name,played,(gd>0?'+':'')+gd,points])row.insertCell().textContent=t
      }
      const source=l.liveTable?'https://www.espn.com/soccer/standings/_/league/'+l.id:korean?l.standings||'https://www.kleague.com/record/team.do':guardian+'table'
      const f=el('div','foot26')
      f.append(el('span','',l.checked.replaceAll('-','.')+' 기준'),link(source,'순위 출처 ↗'))
      if(!window.ccStandings28?.(ranks,l,l.fullTable,l.checked,l.formEvents))ranks.append(th,table,f)
      grid.replaceChildren(fixtures,ranks)
    }
    const refresh=()=>{if(!v.hidden&&selected)draw(true)}
    new MutationObserver(refresh).observe(v,{attributes:true,attributeFilter:['hidden']})
    document.addEventListener('visibilitychange',refresh)
    document.addEventListener('cc-league-update',e=>{if(selected===e.detail&&!v.hidden)draw()})
    return id=>{selected=id;mode=null;draw(true)}
  }
  function intl(){
    const v=view('intl'),mount=panel('intl','/news/','경기 해설')
    const stories=by('intl25'),roundup=by('world-roundup'),news=by('news-live')
    mount.append(stories)
    const show=boards(v,mount)
    let id='all'
    function filter(){
      const all=id==='all'
      stories.classList.toggle('selected26',!all)
      stories.hidden=!stories.childElementCount
      const rows=roundup.querySelectorAll('.world-grid a')
      for(const a of rows)a.hidden=!all&&leagueOf(a.querySelector('small')?.textContent||'')!==id
      roundup.classList.toggle('hide26',![...rows].some(a=>!a.hidden))
      for(const n of news.children){
        const label=n.querySelector('.intl-news-meta span')?.textContent||''
        n.hidden=!all&&leagueOf(label)!==id
      }
      none.hidden=all||[...news.children].some(n=>!n.hidden)
      v.querySelector('.intl-list-label').textContent=all?'해외축구 소식':leagues.get(id)+' 소식'
    }
    const none=el('p','empty26','해당 리그의 새 기사가 없습니다.')
    news.after(none)
    mount.prepend(group('해외 리그',leagueOrder,id,key=>{
      id=key
      document.dispatchEvent(new CustomEvent('cc-international-filter',{detail:id==='all'?null:label=>leagueOf(label)===id}))
      filter()
      show(id==='all'?null:id)
    }))
    show(null)
    updates(stories,filter)
    updates(news,filter)
    const h=[...v.querySelectorAll(':scope > h2.sec')]
    const media=v.querySelector('.arts'), guides=v.querySelector(':scope > .plist:not(#news-live)')
    h.forEach(n=>n.remove())
    fold(v,'해외축구 가이드',[guides])
    fold(v,'미디어와 기록 사이트',[media])
  }
  function domestic(){
    const v=view('domestic'),mount=panel('domestic','https://www.kleague.com/schedule.do','전체 일정')
    const feature=link('/mag/gwangju-seoul-e-2026/',null,'feature26')
    const image=el('img')
    image.alt='광주 선수들 · AI 생성 이미지'
    image.loading='lazy'
    image.src='/assets/match24/gwangju.webp'
    feature.append(image,el('small','','AI 생성 이미지'),el('span','','승강 플레이오프'),el('b','','광주와 서울 이랜드, 승격과 잔류를 가른 두 골'))
    mount.append(feature)
    const show=boards(v,mount)
    mount.prepend(group('국내 리그',[['kor.1','K리그1'],['kor.2','K리그2']],'kor.1',id=>{
      show(id)
      tabs.querySelector('[data-c="'+(id==='kor.1'?'K리그1':'K리그2')+'"]').click()
    }))
    show('kor.1')
    const box=by('kl-board'),tabs=v.querySelector('.kl-tab').parentNode
    const note=el('p','empty26','이 분야의 새 기사가 없습니다.')
    const stamp=by('kl-stamp')
    new MutationObserver(()=>{if(!v.hidden)sync()}).observe(stamp,{childList:true})
    box.after(note)
    tabs.classList.add('menu26')
    tabs.setAttribute('role','group')
    tabs.setAttribute('aria-label','K리그 뉴스 분야')
    const sync=()=>{
      for(const btn of tabs.children)btn.setAttribute('aria-pressed',String(btn.classList.contains('on')))
      note.hidden=[...box.children].some(n=>n.style.display!=='none')
    }
    tabs.addEventListener('click',sync)
    updates(box,sync)
    const subheads=v.querySelectorAll(':scope > h2.sec')
    const media=[...v.querySelectorAll(':scope > .arts')]
    const clubs=v.querySelector('.klclubs'),guides=v.querySelector(':scope > ul.plist:not([id])')
    const feed=by('knews-live')
    const first=by('k-stamp').parentNode
    first.firstChild.textContent='언론 보도 '
    if(!feed.querySelector('a')){
      const line=el('li')
      line.append(link('https://kfa.or.kr/national/?act=nt_woman','대한축구협회 여자 대표팀 소식 ↗'))
      feed.replaceChildren(line)
    }
    for(const h of subheads)if(h!==first)h.remove()
    for(const n of v.querySelectorAll(':scope > .note'))n.remove()
    const bar=v.querySelector('.klhead')
    bar.childNodes.forEach(n=>{if(n.nodeType===3)n.textContent=''})
    bar.querySelector('.klmark').textContent='K리그 소식'
    const origin=link('https://www.kleague.com/news_list.do','K리그 공식 뉴스 ↗','origin26')
    note.after(origin)
    fold(v,'대표팀·여자축구 헤드라인',[first,feed])
    fold(v,'K리그1 구단과 공식 기록',[clubs,media[0]])
    fold(v,'국내축구 직관 가이드',[guides])
    fold(v,'국내축구 미디어',[media[1]])
  }
  const ids={'손흥민':'son-heung-min','오현규':'oh-hyeon-gyu','이강인':'lee-kang-in','황희찬':'hwang-hee-chan','이재성':'lee-jae-sung','황인범':'hwang-in-beom','송민규':'song-min-kyu','엄지성':'eom-ji-sung','설영우':'seol-young-woo','이한범':'lee-han-beom','김민재':'kim-min-jae'}
  const kfa='https://www.kfa.or.kr/layer_popup/popup_live.php?act=news_tv_detail&div_code=news&idx='
  const squads={
    men:{title:'남자',date:'2026.10.29',url:kfa+'28395',camp:'11월 중동 원정',names:{
      FW:['손흥민','오현규','이동경','오세훈'],
      MF:['이강인','황희찬','황인범','이재성','엄지성','송민규','박진섭','김봉수','손정범','박태준','정우영'],
      DF:['김민재','설영우','이한범','최준','김지수','신민하','조현택','이명재'],
      GK:['김승규','조현우','송범근']
    }},
    women:{title:'여자',date:'2026.11.19',url:kfa+'28463',camp:'카탈루냐 원정',names:{
      FW:['전유경','케이시 유진 페어'],
      MF:['강채림','김민지','윤수정','지소연','최유리','한민서','김신지','박수정','이금민','정민영','최다경'],
      DF:['고유진','김혜리','이유진','노진영','이민화','남승은','추효주'],
      GK:['김경희','김민영','우서빈']
    }}
  }
  function national(){
    const v=view('national'),mount=panel('national','https://kfa.or.kr/live/live.php?act=match_schedule','전체 일정')
    const main=el('div','nt26')
    const old=v.querySelector('.nt-results'),existing=[...old.children]
    const fixtures=old.nextElementSibling
    const news=by('nt-feed')
    const kfaNews=link(kfa+'28492',null,'kfa26')
    kfaNews.append(el('small','','KFA  ·  2026.12.02'),el('b','','대한축구협회, 모레노 감독과 아시안컵까지 재계약 승인 ↗'))
    news.before(kfaNews)
    const squad=el('div','box26 squad26')
    const results=el('div','games26')
    main.append(results,squad)
    function select(key){
      const team=squads[key],men=key==='men'
      const pick=men?[existing[1],existing[2]]:[existing[0]]
      const info=el('div','event26')
      info.append(el('small','','대한민국  /  '+team.title+' 대표팀'))
      const a=link(pick[0].href,null,'score26')
      const [home,score,away]=pick[0].querySelector('b').textContent.split('　')
      a.append(el('span','',home),el('b','',score),el('span','',away))
      info.append(a,link(pick[0].href,pick[0].querySelector('small').textContent.split('　')[0]+'  ·  친선경기 종료 ↗','date26'))
      const extra=el('div','box26 extras26')
      for(const card of pick.slice(1)){
        const l=link(card.href)
        l.append(el('small','',card.querySelector('small').textContent.split('　')[0]),el('b','',card.querySelector('b').textContent.replaceAll('　',' ')+' ↗'))
        extra.append(l)
      }
      if(men){
        const cup=link('https://www.the-afc.com/en/national/afc_asian_cup.html/news/important-update-afc-asian-cup-saudi-arabia-2027%E2%84%A2')
        cup.append(el('small','','아시안컵'),el('b','','2027.12.23 – 2028.01.21 ↗'))
        extra.append(cup)
      }else{
        const l=link('https://kfa.or.kr/national/?act=nt_woman')
        l.append(el('small','','2026.10.02'),el('b','','대한민국 1 – 0 중국 ↗'))
        extra.append(l)
      }
      extra.append(link(fixtures.href,'KFA 경기 일정과 결과 ↗','origin26'))
      results.replaceChildren(info,extra)
      const players=el('div','names26')
      players.id='squad26-players'
      const expand=el('button','expand26')
      expand.type='button'
      expand.setAttribute('aria-controls',players.id)
      function size(open){
        const more=players.childElementCount>10
        expand.hidden=!more
        expand.setAttribute('aria-expanded',String(open))
        expand.textContent=open?'명단 접기':'나머지 '+(players.childElementCount-10)+'명 보기'
        Array.from(players.children).forEach((p,i)=>{p.hidden=!open&&i>=10})
      }
      expand.onclick=()=>size(expand.getAttribute('aria-expanded')!=='true')
      const count=Object.values(team.names).flat().length
      function positions(filter){
        players.replaceChildren()

        for(const [pos,names] of Object.entries(team.names)){
          if(filter!=='all'&&filter!==pos)continue
          for(const name of names){
            const id=men&&ids[name]
            const item=id?link('/players/'+id+'/',null,'person26'):el('span','person26')
            if(id)item.append(portrait(id,name))
            item.append(el('b','',name),el('small','',pos))
            players.append(item)
          }
        }
        size(false)
        faces()
      }
      const tabs=group('소집 명단 포지션',[['all','전체'],['FW','공격'],['MF','중원'],['DF','수비'],['GK','골키퍼']],'all',positions)
      const note=el('small','stamp26',team.date+' 발표'+(men?'':' · 대체 발탁 반영'))
      squad.replaceChildren(heading(team.camp+' 소집 '+count+'명',team.url,'KFA'),note,tabs,players,expand)
      positions('all')
    }
    mount.append(group('대한민국 대표팀',[['men','남자 대표팀'],['women','여자 대표팀']],'men',select),main)
    select('men')
    old.remove()
    fixtures.remove()
  }
  const deals=[
    ['황희찬','울버햄프턴','샬케 04','임대','2027.06까지','https://medien.schalke04.de/pressreleases/schalke-04-leiht-wm-teilnehmer-hee-chan-hwang-bis-saisonende-3464125'],
    ['이강인','PSG','아틀레티코 마드리드','완전 이적','2031.06까지','https://www.atleticodemadrid.com/noticias/kang-in-lee-signs-with-atletico-de-madrid'],
    ['오현규','헹크','베식타시','완전 이적','3년 6개월 계약','https://bjk.com.tr/en/news/93547/welcome-to-besiktas-hyeon-gyu-oh.html']
  ]
  function transfer(){
    const v=view('transfer'),mount=panel('transfer','/players/korean/','해외파 기록')
    const section=by('transfer-news-section')
    section.prepend(mount)
    const groupBox=el('section','deals26')
    const grid=el('div','dealgrid26')
    for(const [name,from,to,type,term,source] of deals){
      const tile=el('article','deal26')
      const a=link('/players/'+ids[name]+'/',null,'bio26')
      const data=el('div')
      data.append(el('b','',name),el('small','',type))
      a.append(portrait(ids[name],name),data)
      const change=el('div','route26')
      change.append(el('span','',from),el('span','','→'),el('b','',to))
      const foot=el('div','foot26')
      foot.append(el('span','',term),link(source,'구단 발표 ↗'))
      tile.append(a,change,foot)
      grid.append(tile)
    }
    groupBox.append(heading('2026 해외파 이적 확정'),grid)
    const reports=el('section','reports26')
    const title=heading('이적설·관련 보도')
    title.append(el('small','','최근 7일'))
    reports.append(title,by('transfer-news-list'))
    section.querySelector('.note')?.remove()
    const tabs=group('이적시장 분야',[['all','전체'],['official','이적 확정'],['press','이적설·보도']],'all',value=>{
      groupBox.hidden=value==='press'
      reports.hidden=value==='official'
    })
    mount.append(tabs,groupBox,reports)
    faces()
  }
  document.addEventListener('DOMContentLoaded',()=>{
    for(const init of [intl,domestic,national,transfer])init()
  })
})()
