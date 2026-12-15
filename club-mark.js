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
 window.ccMark=Object.assign(mark,{add})
})()
