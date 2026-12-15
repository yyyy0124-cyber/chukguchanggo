window.ccTransfers33=[{"name":"황희찬","src":"울버햄프턴","to":"샬케 04","type":"임대","details":"2027.06까지","fee":"금액 미확인","url":"https://medien.schalke04.de/pressreleases/schalke-04-leiht-wm-teilnehmer-hee-chan-hwang-bis-saisonende-3464125","player":"hwang-hee-chan","srcId":null,"toId":"schalke-04"},{"name":"이강인","src":"PSG","to":"아틀레티코 마드리드","type":"완전 이적","details":"2031.06까지","fee":"금액 미확인","url":"https://www.atleticodemadrid.com/noticias/kang-in-lee-signs-with-atletico-de-madrid","player":"lee-kang-in","srcId":"psg","toId":"atletico"},{"name":"오현규","src":"헹크","to":"베식타시","type":"완전 이적","details":"3년 6개월 계약","fee":"금액 미확인","url":"https://bjk.com.tr/en/news/93547/welcome-to-besiktas-hyeon-gyu-oh.html","player":"oh-hyeon-gyu","srcId":null,"toId":"besiktas"},{"name":"파페 마타르 사르","src":"토트넘","to":"유벤투스","date":"09.01","type":"임대","details":"조건부 완전 이적 2,750만 유로","fee":"임대료 250만 유로","url":"https://www.juventus.com/images/image/private/fl_attachment/dev/orm7qqdap0f4ldxbgc6z.pdf","srcId":"tottenham","toId":"juventus"},{"name":"다비드 마르티네스","src":"LAFC","to":"미트윌란","date":"09.01","type":"완전 이적","details":"LAFC 발표","fee":"금액 미확인","url":"https://www.lafc.com/news/lafc-transfers-forward-david-martinez-to-danish-club-fc-midtjylland","srcId":"lafc","toId":"midtjylland"},{"name":"카밀 그라바라","src":"볼프스부르크","to":"유벤투스","date":"08.25","type":"임대","details":"보너스 최대 30만 · 매입 옵션 1,150만 유로","fee":"임대료 50만 유로","url":"https://www.juventus.com/images/image/private/fl_attachment/dev/mikcbqitthnc2oauvgdk.pdf","srcId":null,"toId":"juventus"},{"name":"세르히오 바스케스","src":"오렌세 SC","to":"LAFC","date":"08.25","type":"완전 이적","details":"LAFC 발표","fee":"금액 미확인","url":"https://www.lafc.com/news/lafc-signs-ecuadorian-midfielder-sergio-vasquez","srcId":null,"toId":"lafc"},{"name":"굴리엘모 비카리오","src":"토트넘","to":"유벤투스","date":"08.18","type":"임대","details":"매입 옵션 800만 · 추가 최대 200만 유로","fee":"무상 임대","url":"https://www.juventus.com/images/image/private/fl_attachment/dev/zvyhbckftnojgsdwnlxr.pdf","srcId":"tottenham","toId":"juventus"},{"name":"존 루쿠미","src":"볼로냐","to":"유벤투스","date":"08.17","type":"완전 이적","details":"추가 보너스 최대 200만 유로","fee":"1,950만 유로","url":"https://www.juventus.com/images/image/private/fl_attachment/dev/walx83cxjtoscfhmbmra.pdf","srcId":"bologna","toId":"juventus"},{"name":"아르민도 지프","src":"바이에른 뮌헨","to":"LAFC","date":"08.13","type":"완전 이적","details":"LAFC 발표","fee":"금액 미확인","url":"https://www.lafc.com/news/lafc-signs-german-forward-armindo-sieb-from-bayern-munich","srcId":"bayern-munich","toId":"lafc"},{"name":"랑달 콜로 무아니","src":"PSG","to":"유벤투스","date":"08.02","type":"완전 이적","details":"추가 보너스 최대 1,200만 유로","fee":"3,800만 유로","url":"https://www.juventus.com/images/image/private/fl_attachment/dev/rmqn9frsqodxlg8wrvxf.pdf","srcId":"psg","toId":"juventus"},{"name":"케림 알라이베고비치","src":"레버쿠젠","to":"유벤투스","date":"08.02","type":"완전 이적","details":"추가 보너스 최대 500만 유로","fee":"3,000만 유로","url":"https://www.juventus.com/images/image/private/fl_attachment/dev/xntz3elzh1behrbmnj53.pdf","srcId":"leverkusen","toId":"juventus"},{"name":"아민 부드리","src":"LAFC","to":"함마르뷔","date":"07.22","type":"완전 이적","details":"LAFC 발표","fee":"금액 미확인","url":"https://www.lafc.com/news/lafc-transfers-midfielder-amin-boudri-to-hammarby-if","srcId":"lafc","toId":null}];
window.renderTransfers33=(root,portrait)=>{
 const el=(tag,txt,cls='')=>{const n=document.createElement(tag);n.className=cls;if(txt)n.textContent=txt;return n}
 const items=window.ccTransfers33
 const menu=el('div',null,'filters33'),team=el('select'),type=el('select'),status=el('p'),grid=el('div',null,'deals33')
 status.setAttribute('role','status')
 team.setAttribute('aria-label','이적 구단')
 type.setAttribute('aria-label','이적 유형')
 for(const s of [...new Set(items.flatMap(x=>[x.src,x.to]))].sort((a,b)=>a.localeCompare(b,'ko')))team.add(new Option(s,s))
 team.insertBefore(new Option('전체 구단','',true,true),team.firstChild)
 const mode=new URLSearchParams(location.search).get('club')
 if([...team.options].some(o=>o.value===mode))team.value=mode
 for(const k of ['전체 유형','영입','방출','완전 이적','임대','한국 선수','금액 확인'])type.add(new Option(k,k))
 const link=(href,text)=>{const a=el('a',text);a.href=href;return a}
 const badge=(name,id)=>id?link('/teams/'+id+'/',name):el('span',name)
 const draw=()=>{
  grid.replaceChildren()
  const club=team.value,what=type.value
  const filtered=items.filter(x=>!club||[x.src,x.to].includes(club))
  const incoming=filtered.filter(x=>x.to===club).length
  const list=filtered.filter(x=>what==='전체 유형'||x.type===what||what==='한국 선수'&&x.player||what==='금액 확인'&&x.fee!=='금액 미확인'||what==='영입'&&(!club||x.to===club)||what==='방출'&&(!club||x.src===club))
  status.textContent=(club?club+' · 영입 '+incoming+'건 · 방출 '+(filtered.length-incoming)+'건':'2026년 주요 이적')+'　'+list.length+'건 표시'
  if(!list.length)grid.append(el('p','조건에 맞는 구단 발표가 없습니다.'))
  for(const x of list){
   const card=el('article'),head=el('header'),route=el('div',null,'route33'),foot=el('div',null,'fee33')
   const name=x.player?link('/players/'+x.player+'/',x.name):el('strong',x.name)
   if(x.player&&portrait)head.append(portrait(x.player,x.name))
   head.append(name,el('small',x.type+(x.date?' · '+x.date:'')))
   const dir=club?(x.to===club?'영입':'방출'):what==='영입'||what==='방출'?what:''
   if(dir)route.append(el('small',dir))
   route.append(badge(x.src,x.srcId),el('span','→'),badge(x.to,x.toId))
   const source=link(x.url,x.url.endsWith('.pdf')?'구단 공시 ↗':'구단 발표 ↗')
   source.rel='noopener noreferrer';source.target='_blank'
   foot.append(el('strong',x.fee),source);card.append(head,route,foot,el('small',x.details))
   grid.append(card)
  }
  document.dispatchEvent(new Event('cc-transfer-faces'))
 }
 team.onchange=type.onchange=draw
 menu.append(team,type)
 const title=el('div',null,'mtitle33');title.append(el('h2','구단별 이적'),link('/teams/','구단 찾기 →'))
 root.append(title,menu,status,grid,el('p','구단 발표에서 확인한 주요 계약입니다. 금액은 부대비용을 제외한 기본 이적료 또는 임대료입니다.'))
 draw()
}
if(location.pathname.startsWith('/transfer/')&&document.getElementById('market33'))window.renderTransfers33(document.getElementById('market33'))
