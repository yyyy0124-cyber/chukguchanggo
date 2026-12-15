// Original two-tone club monograms. Each sits beside a visible club name.
(()=>{
 const clubs=new Map(),palettes={red:['#c3243a','#fff'],blue:['#1653ad','#fff'],sky:['#1979ad','#c1f0ff'],black:['#212935','#fff'],gold:['#ffd046','#1e252e'],green:['#078653','#fff'],wine:['#84223e','#9edaff'],orange:['#e96214','#181f28'],navy:['#152e57','#e4354c'],violet:['#6648ad','#fff'],white:['#f3f6f8','#1c3452'],blackred:['#23262f','#e02e47'],royal:['#1957a1','#ffd643'],teal:['#057b75','#c2fff1']}
 function add(name,code,palette){
   if(/^[A-Z0-9]{2,4}$/.test(code))clubs.set(name.replaceAll(' ',''),[code,palette])
 }
 const teams={
  black:'LAFC:LAFC BJK:베식타시 SWA:스완지시티',
  red:'MUN:맨유 ATM:아틀레티코마드리드 ATM:아틀레티코 FCB:바이에른뮌헨 M05:마인츠05 STK:스토크시티 CZV:츠르베나즈베즈다 FCA:아우크스부르크 KOE:쾰른 ESK:에스키셰히르스포르 ABE:애버딘 CHA:찰턴애슬레틱 IBE:이베리아1999 CHI:시카고파이어 UDL:우니앙레이리아',
  blue:'S04:샬케04 FCP:FC포르투 RAN:레인저스 BIR:버밍엄시티 GCA:그라스호퍼 ZUR:FC취리히 LUZ:루체른 POR:포츠머스 SDF:샌디에이고FC HOF:호펜하임 GEN:헨트 HSV:함부르크 SCP:파더보른',
  sky:'CLT:샬럿FC NYC:뉴욕시티FC CEL:셀타비고',
  green:'OMO:오모니아니코시아 CEL:셀틱 BMG:묀헨글라트바흐 HIB:하이버니언 SVW:베르더브레멘 MOR:모레이렌스 RIZ:리제스포르 EST:이스트렐라아마도라',
  gold:'GFC:광주 WES:베스테를로 BVB:도르트문트 USG:위니옹생질루아즈',
  white:'VAL:발렌시아 FAM:파말리캉 PNE:프레스턴노스엔드 HAI:하이두크스플리트 NAC:CD나시오날 CAS:카사피아 CPH:코펜하겐',
  navy:'SEL:서울이랜드 CRY:크리스털팰리스 WBA:웨스트브로미치 STL:세인트루이스시티',
  blackred:'FCM:미트윌란 SGE:프랑크푸르트 GAZ:가지안테프 SCF:프라이부르크',
  wine:'WHU:웨스트햄유나이티드 HEA:하츠 ARO:아로사SC BUR:번리 TRA:트라브존스포르',royal:'CLU:클럽브뤼헤'}
 for(const [color,rows] of Object.entries(teams))for(const item of rows.split(' ')){
  const [code,name]=item.split(':');add(name,code,color)
 }
 function mark(n){
  const name=String(n).replaceAll(' ','')
  const [code,color]=clubs.get(name)||[name.replace(/[^가-힣A-Za-z0-9]/g,'').slice(0,2),'teal']
  const [base,trim]=palettes[color]||palettes.teal
  return '<span aria-hidden="true" class="club-mark" style="--base:'+base+';--trim:'+trim+'"><i>'+code+'</i></span>'
 }

 // Only match listings and standings opt in. All other uses keep original monograms.
 const fixtures=new Map()
 const norm=n=>String(n).normalize('NFC').replace(/\s+/g,'').toLowerCase()
 for(const [slug,aliases] of [
  ['schalke','샬케04 샬케 Schalke04 FCSchalke04'],
  ['mainz','마인츠05 마인츠 Mainz05 1.FSVMainz05'],
  ['gladbach','묀헨글라트바흐 묀헨글라드바흐 보루시아묀헨글라트바흐 BorussiaMönchengladbach BorussiaMonchengladbach'],
  ['bayern','바이에른뮌헨 바이에른 바이에른뮌헨FC BayernMunich BayernMünchen FCBayernMünchen'],
  ['dortmund','도르트문트 보루시아도르트문트 BorussiaDortmund'],
  ['werder','브레멘 베르더브레멘 WerderBremen SVWerderBremen'],
  ['hamburg','함부르크 함부르크SV HamburgerSV HamburgSV'],
  ['hoffenheim','호펜하임 TSG호펜하임 TSG1899Hoffenheim TSGHoffenheim'],
  ['inter','인터밀란 인테르 인터 인터밀라노 인테르밀라노 Internazionale InterMilan Inter'],
  ['napoli','나폴리 SSC나폴리 Napoli SSCNapoli'],
  ['juventus','유벤투스 Juventus'],
  ['marseille','마르세유 올림피크마르세유 Marseille OlympiquedeMarseille'],
  ['grasshopper','그라스호퍼 그라스호퍼취리히 GrasshopperClubZürich'],
  ['midtjylland','미트윌란 FC미트윌란 미드틸란 FCMidtjylland']
 ])for(const alias of aliases.split(' '))fixtures.set(norm(alias),slug)
 function match(n){
  const id=fixtures.get(norm(n))
  if(!id)return mark(n)
  const surface=['juventus','marseille','napoli','inter','midtjylland'].includes(id)?' contrast31':''
  const original=mark(n)
  return '<span aria-hidden="true" class="fixture-mark31'+surface+'">'+original+'<img width="40" height="40" alt="" decoding="async" src="/assets/fixtures/'+id+'.svg"></span>'
 }
 // Fall back to the existing mark on a failed local image, including offline navigation.
 document.addEventListener('error',e=>{
  const img=e.target
  if(img?.matches?.('.fixture-mark31>img')){
   const box=img.parentElement,alt=box.querySelector('.club-mark')
   if(alt)box.replaceWith(alt)
   else box.remove()
  }
 },true)
 window.ccMark=Object.assign(mark,{add,match})
})()
