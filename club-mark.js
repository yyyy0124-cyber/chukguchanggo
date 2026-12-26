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


 // The same file key applies everywhere, including the search fallback.
 const blocked=new Set([])
 const norm=n=>String(n).normalize('NFC').replace(/\s+/g,'').toLowerCase()
 const clubsBySlug={"arsenal":"espn-359","atletico":"espn-1068","augsburg":"espn-3841","barcelona":"espn-83","bayern-munich":"bayern","besiktas":"espn-1895","birmingham-city":"espn-392","celtic":"espn-256","chelsea":"espn-363","club-brugge":"espn-570","gladbach":"gladbach","grasshopper":"grasshopper","lafc":"espn-18966","liverpool":"espn-364","mainz-05":"mainz","man-city":"espn-382","man-utd":"espn-360","midtjylland":"midtjylland","nacional":"espn-3472","porto":"espn-437","rangers":"espn-257","real-madrid":"espn-86","red-star-belgrade":"fm8687","schalke-04":"schalke","stoke-city":"espn-336","swansea-city":"espn-318","tottenham":"espn-367","westerlo":"espn-606","brighton":"espn-331","brentford":"espn-337","hull-city":"espn-306","leeds":"espn-357","aston-villa":"espn-362","newcastle":"espn-361","bournemouth":"espn-349","everton":"espn-368","nottingham-forest":"espn-393","coventry":"espn-388","fulham":"espn-370","sunderland":"espn-366","ipswich":"espn-373","crystal-palace":"espn-384","real-betis":"espn-244","sevilla":"espn-243","real-sociedad":"espn-89","athletic-club":"espn-93","villarreal":"espn-102","alaves":"espn-96","racing-santander":"espn-87","deportivo":"espn-90","osasuna":"espn-97","espanyol":"espn-88","rayo-vallecano":"espn-101","valencia":"espn-94","celta-vigo":"espn-85","levante":"espn-1538","getafe":"espn-2922","elche":"espn-3751","malaga":"espn-99","dortmund":"dortmund","leverkusen":"espn-131","freiburg":"espn-126","leipzig":"espn-11420","frankfurt":"espn-125","werder-bremen":"werder","elversberg":"espn-10388","stuttgart":"espn-134","koln":"espn-122","hoffenheim":"hoffenheim","hamburg":"hamburg","paderborn":"espn-3307","union-berlin":"espn-598","lazio":"espn-112","inter":"inter","ac-milan":"espn-103","roma":"espn-104","como":"espn-2572","frosinone":"espn-4057","juventus":"juventus","bologna":"espn-107","atalanta":"espn-105","napoli":"napoli","genoa":"espn-3263","cagliari":"espn-2925","torino":"espn-239","monza":"espn-4007","lecce":"espn-113","fiorentina":"espn-109","sassuolo":"espn-3997","parma":"espn-115","venezia":"espn-17530","udinese":"espn-118","psg":"espn-160","marseille":"marseille","paris-fc":"espn-6851","lyon":"espn-167","monaco":"espn-174","rennes":"espn-169","lille":"espn-166","lorient":"espn-273","brest":"espn-6997","lens":"espn-175","nice":"espn-2502","toulouse":"espn-179","le-mans":"espn-2697","troyes":"espn-170","strasbourg":"espn-180","auxerre":"espn-172","angers":"espn-7868","le-havre":"espn-3236","fc-seoul":"k09","daejeon":"k10","ulsan":"k01","gangwon":"k21","jeonbuk":"k05","incheon":"k18","jeju":"k04","anyang":"k27","pohang":"k03","gimcheon":"k35","bucheon":"k26","gwangju":"k22","suwon-samsung":"k02","suwon-fc":"k29","seoul-eland":"k31","daegu":"k17","hwaseong":"k39","busan":"k06","asan":"k34","gimpo":"k36","seongnam":"k08","gyeongnam":"k20","paju":"k40","cheonan":"k38","cheongju":"k37","yongin":"k42","ansan":"k32","jeonnam":"k07","gimhae":"k41"}
 const fixtures=new Map()
 for(const [key,...names] of [
  ["espn-359","아스날","아스널","Arsenal"],
  ["espn-382","맨체스터 시티","맨체스터시티","Manchester City","맨시티","맨체스터 시티 FC"],
  ["espn-331","브라이턴","Brighton & Hove Albion","브라이튼"],
  ["espn-364","리버풀","Liverpool"],
  ["espn-337","브렌트퍼드","Brentford"],
  ["espn-306","헐시티","Hull City","헐 시티"],
  ["espn-357","리즈","Leeds United","리즈 유나이티드"],
  ["espn-363","첼시","Chelsea"],
  ["espn-362","애스턴 빌라","Aston Villa","아스톤 빌라"],
  ["espn-361","뉴캐슬","Newcastle United"],
  ["espn-349","본머스","AFC Bournemouth"],
  ["espn-367","토트넘 홋스퍼","토트넘","Tottenham Hotspur"],
  ["espn-368","에버턴","Everton"],
  ["espn-393","노팅엄 포리스트","Nottingham Forest","노팅엄 포레스트","노팅엄"],
  ["espn-388","코번트리","Coventry City","코번트리 시티"],
  ["espn-370","풀럼","Fulham"],
  ["espn-366","선덜랜드","Sunderland"],
  ["espn-373","입스위치","Ipswich Town"],
  ["espn-360","맨체스터 유나이티드","맨유","Manchester United","맨체스터 유나이티드 FC"],
  ["espn-384","크리스털 팰리스","Crystal Palace","크리스탈 팰리스","팰리스"],
  ["espn-83","FC 바르셀로나","바르셀로나","Barcelona"],
  ["espn-86","레알 마드리드","Real Madrid","레알"],
  ["espn-1068","아틀레티코 마드리드","아틀레티코","Atlético Madrid","AT 마드리드"],
  ["espn-244","레알 베티스","Real Betis"],
  ["espn-243","세비야","Sevilla"],
  ["espn-89","레알 소시에다드","Real Sociedad"],
  ["espn-93","아틀레틱 빌바오","Athletic Club","빌바오"],
  ["espn-102","비야레알","Villarreal"],
  ["espn-96","알라베스","Alavés"],
  ["espn-87","라싱 산탄데르","Racing Santander"],
  ["espn-90","데포르티보","Deportivo"],
  ["espn-97","오사수나","Osasuna"],
  ["espn-88","에스파뇰","Espanyol"],
  ["espn-101","라요 바예카노","Rayo Vallecano"],
  ["espn-94","발렌시아","Valencia"],
  ["espn-85","셀타 비고","Celta Vigo"],
  ["espn-1538","레반테","Levante"],
  ["espn-2922","헤타페","Getafe"],
  ["espn-3751","엘체","Elche"],
  ["espn-99","말라가","Málaga"],
  ["dortmund","도르트문트","Borussia Dortmund"],
  ["espn-131","레버쿠젠","Bayer Leverkusen"],
  ["espn-126","프라이부르크","SC Freiburg"],
  ["bayern","바이에른 뮌헨","Bayern Munich","바이에른"],
  ["espn-11420","라이프치히","RB Leipzig"],
  ["espn-125","프랑크푸르트","Eintracht Frankfurt"],
  ["werder","베르더 브레멘","Werder Bremen","브레멘"],
  ["espn-10388","엘버스베르크","SV Elversberg"],
  ["espn-3841","아우크스부르크","FC Augsburg"],
  ["espn-134","슈투트가르트","VfB Stuttgart"],
  ["espn-122","쾰른","FC Cologne"],
  ["mainz","마인츠 05","Mainz","마인츠"],
  ["hoffenheim","호펜하임","TSG Hoffenheim"],
  ["hamburg","함부르크","Hamburg SV"],
  ["espn-3307","파더보른","SC Paderborn 07","파더본"],
  ["schalke","샬케 04","Schalke 04","샬케"],
  ["espn-598","우니온 베를린","1. FC Union Berlin","우니온"],
  ["gladbach","묀헨글라트바흐","Borussia Mönchengladbach","묀헨글라드바흐"],
  ["espn-112","라치오","Lazio"],
  ["inter","인터밀란","Internazionale","인터","인테르","Inter Milan","Inter"],
  ["espn-103","AC밀란","AC Milan"],
  ["espn-104","AS로마","AS Roma","로마"],
  ["espn-2572","코모","Como"],
  ["espn-4057","프로시노네","Frosinone"],
  ["juventus","유벤투스","Juventus"],
  ["espn-107","볼로냐","Bologna"],
  ["espn-105","아탈란타","Atalanta"],
  ["napoli","나폴리","Napoli"],
  ["espn-3263","제노아","Genoa"],
  ["espn-2925","칼리아리","Cagliari"],
  ["espn-239","토리노","Torino"],
  ["espn-4007","몬차","Monza"],
  ["espn-113","레체","Lecce"],
  ["espn-109","피오렌티나","Fiorentina"],
  ["espn-3997","사수올로","Sassuolo"],
  ["espn-115","파르마","Parma"],
  ["espn-17530","베네치아","Venezia"],
  ["espn-118","우디네세","Udinese"],
  ["espn-160","PSG","Paris Saint-Germain","파리 생제르맹"],
  ["marseille","마르세유","Marseille","올림피크 마르세유"],
  ["espn-6851","파리FC","Paris FC"],
  ["espn-167","리옹","Lyon"],
  ["espn-174","모나코","AS Monaco","AS 모나코"],
  ["espn-169","렌","Stade Rennais"],
  ["espn-166","릴","Lille"],
  ["espn-273","로리앙","Lorient"],
  ["espn-6997","브레스트","Brest"],
  ["espn-175","랑스","Lens"],
  ["espn-2502","니스","Nice"],
  ["espn-179","툴루즈","Toulouse"],
  ["espn-2697","르망","Le Mans"],
  ["espn-170","트루아","Troyes"],
  ["espn-180","스트라스부르","Strasbourg"],
  ["espn-172","오세르","AJ Auxerre"],
  ["espn-7868","앙제","Angers"],
  ["espn-3236","르아브르","Le Havre AC"],
  ["k09","FC서울","서울"],
  ["k10","대전하나","대전","대전 하나 시티즌"],
  ["k01","울산HD","울산"],
  ["k21","강원FC","강원"],
  ["k05","전북현대","전북"],
  ["k18","인천","인천 유나이티드"],
  ["k04","제주SK","제주"],
  ["k27","FC안양","안양"],
  ["k03","포항","포항 스틸러스"],
  ["k35","김천상무","김천"],
  ["k26","부천FC","부천"],
  ["k22","광주FC","광주"],
  ["k02","수원 삼성","수원"],
  ["k29","수원FC"],
  ["k31","서울 이랜드"],
  ["k17","대구FC","대구"],
  ["k39","화성FC","화성"],
  ["k06","부산","부산 아이파크"],
  ["k34","충남아산","충남 아산 FC"],
  ["k36","김포","김포FC"],
  ["k08","성남","성남FC"],
  ["k20","경남"],
  ["k40","파주"],
  ["k38","천안","천안 시티"],
  ["k37","충북청주"],
  ["k42","용인"],
  ["k32","안산","안산 그리너스"],
  ["k07","전남","전남 드래곤즈"],
  ["k41","김해","김해FC"],
  ["espn-21812","세인트루이스 시티","St. Louis CITY SC"],
  ["espn-21610","이스트렐라 아마도라","Estrela"],
  ["espn-20070","가지안테프","Gaziantep FK"],
  ["espn-383","웨스트 브로미치","West Bromwich Albion","웨스트브롬","웨스트 브롬"],
  ["espn-372","찰턴 애슬레틱","Charlton Athletic"],
  ["espn-258","하이버니언","Hibernian"],
  ["espn-385","포츠머스","Portsmouth"],
  ["espn-21581","카사 피아","Casa Pia"],
  ["espn-18966","LAFC"],
  ["espn-21300","샬럿 FC","Charlotte FC"],
  ["espn-17606","뉴욕 시티 FC","New York City FC"],
  ["espn-182","시카고 파이어","Chicago Fire FC"],
  ["espn-22529","샌디에이고 FC","San Diego FC"],
  ["espn-437","FC 포르투","FC Porto","포르투"],
  ["espn-12698","파말리캉","FC Famalicao"],
  ["espn-3472","CD 나시오날","C.D. Nacional"],
  ["espn-606","베스테를로","KVC Westerlo"],
  ["espn-3611","헨트","KAA Gent"],
  ["espn-1895","베식타시","Besiktas","베식타스"],
  ["espn-7656","리제스포르","Caykur Rizespor"],
  ["espn-336","스토크 시티","Stoke City"],
  ["espn-379","번리","Burnley"],
  ["espn-570","클럽 브뤼헤","Club Brugge"],
  ["espn-5807","위니옹 생질루아즈","Union St.-Gilloise"],
  ["espn-318","스완지 시티","Swansea City","스완지"],
  ["espn-394","프레스턴 노스 엔드","Preston North End"],
  ["espn-257","레인저스","Rangers"],
  ["espn-262","하츠","Heart of Midlothian"],
  ["espn-256","셀틱","Celtic"],
  ["espn-263","애버딘","Aberdeen"],
  ["espn-392","버밍엄 시티","Birmingham City"],
  ["espn-371","웨스트햄 유나이티드","West Ham United","웨스트햄"],
  ["espn-997","트라브존스포르","Trabzonspor"],
  ["espn-3696","모레이렌스","Moreirense"],
  ["espn-3616","스포르팅 샤를루아","Royal Charleroi SC","Sporting Charleroi","Royal Charleroi","샤를루아"],
  ["espn-5579","OH 뢰번","OH Leuven","Oud-Heverlee Leuven"],
  ["espn-266","마더웰","Motherwell"],
  ["espn-260","킬마녹","Kilmarnock"],
  ["espn-365","블랙번 로버스","Blackburn Rovers","Blackburn","블랙번"],
  ["espn-352","렉섬","Wrexham"],
  ["espn-380","울버햄프턴","Wolverhampton Wanderers","Wolves","울버햄튼","울버햄프턴 원더러스"],
  ["fm10243","FC 취리히"],
  ["fm8044","오모니아 니코시아"],
  ["fm480291","이베리아 1999"],
  ["fm8391","코펜하겐"],
  ["fm474525","아로사 SC"],
  ["fm9771","우니앙 레이리아"],
  ["fm7966","에스키셰히르스포르"],
  ["fm10199","루체른"],
  ["fm8687","츠르베나 즈베즈다"],
  ["fm10154","하이두크 스플리트"],
  ["midtjylland","미트윌란","FC Midtjylland","FC미트윌란"],
  ["grasshopper","그라스호퍼","Grasshopper Club Zürich"],
  ["fm1957","야기엘로니아"],
  ["fm2182","레흐 포즈난"],
  ["fm4397","가시마 앤틀러스"],
  ["fm4399","FC 도쿄"],
  ["fm4426","시미즈 에스펄스"],
  ["fm4622","첼레"],
  ["fm4678","알라니아스포르"],
  ["fm4688","비셀 고베"],
  ["fm4692","세레소 오사카"],
  ["fm6001","콜럼버스"],
  ["fm6019","슬로반 브라티슬라바"],
  ["fm6033","빅토리아 플젠"],
  ["fm6223","도쿄 베르디"],
  ["fm6224","산프레체 히로시마"],
  ["fm6244","우라와 레즈"],
  ["fm6304","가와사키 프론탈레"],
  ["fm6399","댈러스"],
  ["fm6514","뉴욕 레드불스"],
  ["fm6580","뉴잉글랜드"],
  ["fm6581","요코하마 F. 마리노스"],
  ["fm6582","감바 오사카"],
  ["fm6602","DC 유나이티드"],
  ["fm6603","산호세"],
  ["fm6604","스포팅 캔자스시티"],
  ["fm6606","리얼 솔트레이크"],
  ["fm6637","LA 갤럭시"],
  ["fm7753","OFI 크레타"],
  ["fm7787","슬라비아 프라하"],
  ["fm7978","위니옹 SG"],
  ["fm8006","나고야 그램퍼스"],
  ["fm8044","오모니아"],
  ["fm8177","Hertha BSC","헤르타 베를린"],
  ["fm8222","페렌츠바로시"],
  ["fm8259","휴스턴"],
  ["fm8262","다름슈타트"],
  ["fm8270","아비스파 후쿠오카"],
  ["fm8271","자르브뤼켄"],
  ["fm8295","카를스루에"],
  ["fm8314","콜로라도"],
  ["fm8391","FC København","코펜하겐"],
  ["fm8402","보되글림트"],
  ["fm8464","NEC 네이메헌"],
  ["fm8476","릴레스트룀"],
  ["fm8478","비킹"],
  ["fm8542","교토 상가"],
  ["fm8563","AEK 아테네"],
  ["fm8632","레프스키 소피아"],
  ["fm8635","안데를레흐트"],
  ["fm8637","갈라타사라이"],
  ["fm8638","올림피아코스"],
  ["fm8640","PSV"],
  ["fm8695","페네르바흐체"],
  ["fm8699","가시와 레이솔"],
  ["fm9728","샤흐타르"],
  ["fm9750","Samsunspor","삼순스포르"],
  ["fm9754","하포엘 베르셰바"],
  ["fm9756","제프 유나이티드 지바"],
  ["fm9768","스포르팅"],
  ["fm9772","벤피카"],
  ["fm9776","Eintracht Braunschweig","브라운슈바이크"],
  ["fm9977","LASK","라스크"],
  ["fm10011","아우스트리아 빈"],
  ["fm10013","잘츠부르크"],
  ["fm10014","슈투름 그라츠"],
  ["fm10156","디나모 자그레브"],
  ["fm10229","AZ 알크마르"],
  ["fm10235","페예노르트"],
  ["fm10243","FC Zürich","취리히"],
  ["fm10247","스파르타 프라하"],
  ["fm56453","토론토"],
  ["fm130394","시애틀 사운더스"],
  ["fm145486","Würzburger Kickers","뷔르츠부르크"],
  ["fm161195","CF 몽레알"],
  ["fm162195","미토 홀리호크"],
  ["fm164739","파지아노 오카야마"],
  ["fm178475","RB 라이프치히"],
  ["fm191716","필라델피아"],
  ["fm194011","마치다 젤비아"],
  ["fm194016","V바렌 나가사키"],
  ["fm207242","미네소타"],
  ["fm212820","토렌스"],
  ["fm212821","Casa Pia AC","카사 피아"],
  ["fm267810","올랜도 시티"],
  ["fm307690","포틀랜드"],
  ["fm307691","밴쿠버"],
  ["fm546238","뉴욕 시티"],
  ["fm722265","신시내티"],
  ["fm773958","애틀랜타"],
  ["fm866109","아라라트 아르메니아"],
  ["fm915807","내슈빌"],
  ["fm951893","사바흐"],
  ["fm960720","인터 마이애미"],
  ["fm1074320","Estrela da Amadora","에스트렐라 아마도라"],
  ["fm1218886","오스틴"],
  ["fm1323940","샬럿"],
  ["fm1701119","샌디에이고"]
 ])for(const name of names)fixtures.set(norm(name),key)
 for(const [name,ko] of Object.entries({"Gaziantep FK":"가지안테프","FC Zürich":"취리히","LASK":"라스크","Eintracht Braunschweig":"브라운슈바이크","Hertha BSC":"헤르타 베를린","Casa Pia AC":"카사 피아","Estrela da Amadora":"에스트렐라 아마도라","Samsunspor":"삼순스포르","Würzburger Kickers":"뷔르츠부르크","FC København":"코펜하겐","West Bromwich Albion":"웨스트브로미치","Charlton Athletic":"찰턴 애슬레틱","Hibernian":"히버니언","Portsmouth":"포츠머스","Stoke City":"스토크 시티","Académico Viseu":"아카데미쿠 비제우","Alemannia Aachen":"알레마니아 아헨","Altach":"알타흐","Amed Sportif":"아메드","Bochum":"보훔","Borussia Mönchengladbach":"묀헨글라트바흐","Braga":"브라가","Darmstadt":"다름슈타트","FC Dallas":"댈러스","FC Heidenheim":"하이덴하임","Famalicão":"파말리캉","Freiburg":"프라이부르크","Fulham U21":"풀럼 U21","Grazer AK":"그라처 AK","Hamburger SV":"함부르크","Hoffenheim II":"호펜하임 2군","Houston Dynamo FC":"휴스턴 다이너모","Isparta 32 Spor":"으스파르타 32","Kasımpaşa":"카슴파샤","Konyaspor":"코니아스포르","LA Galaxy":"로스앤젤레스 갤럭시","Los Angeles FC":"로스앤젤레스 FC","Mafra":"마프라","Mainz 05":"마인츠","Paderborn":"파더보른","RB Leipzig":"라이프치히","Real Salt Lake":"레알 솔트레이크","Ried":"리트","Rio Ave":"히우 아브","Salzburg":"잘츠부르크","Stoke City U21":"스토크 시티 U21","Sturm Graz":"슈투름 그라츠","Sunderland U21":"선덜랜드 U21","Vancouver Whitecaps":"밴쿠버 화이트캡스","VfB Stuttgart":"슈투트가르트","Viktoria Köln 1904":"빅토리아 쾰른","WSG Tirol":"티롤","Wehen Wiesbaden":"베헨 비스바덴","Wolfsberger AC":"볼프스베르크"})){
  const id=fixtures.get(norm(name))||fixtures.get(norm(ko))
  if(id){fixtures.set(norm(name),id);fixtures.set(norm(ko),id)}
 }
 function path(key){
  return key&&!blocked.has(key)?'/assets/fixtures/'+key+'.svg':''
 }
 const searchURL=slug=>Object.hasOwn(clubsBySlug,slug)?path(clubsBySlug[slug]):''
 const deferMarks=typeof document!=='undefined'&&document.getElementById?.('sg-home')&&window.IntersectionObserver
 if(deferMarks){
  const pending=new WeakMap()
  const observe=new IntersectionObserver(entries=>{
   for(const {target:img,isIntersecting} of entries){
    clearTimeout(pending.get(img))
    if(!isIntersecting)continue
    pending.set(img,setTimeout(()=>{
     observe.unobserve(img)
     if(!img.isConnected||!img.dataset.logo101)return
     img.src=img.dataset.logo101
     delete img.dataset.logo101
    },150))
   }
  },{rootMargin:'70px 12px'})
  const watch=(node,attach)=>{
   if(node.nodeType!==1)return
   const update=img=>attach?observe.observe(img):observe.unobserve(img)
   if(node.matches('img[data-logo101]'))update(node)
   for(const img of node.querySelectorAll('img[data-logo101]'))update(img)
  }
  new MutationObserver(rows=>{
   for(const r of rows){
    for(const n of r.removedNodes)watch(n,false)
    for(const n of r.addedNodes)watch(n,true)
   }
  }).observe(document.body,{subtree:true,childList:true})
 }
 function match(n){
  const id=fixtures.get(norm(n))
  const src=path(id)
  if(!src)return mark(n)
  const surface=['juventus','marseille','napoli','inter','midtjylland','espn-367','espn-318','espn-392','espn-2502'].includes(id)?' contrast31':''
  const original=mark(n)
  const attr=deferMarks?'data-logo101':'src'
  return '<span aria-hidden="true" class="fixture-mark31'+surface+'">'+original+'<img width="40" height="40" alt="" decoding="async" loading="lazy" '+attr+'="'+src+'"></span>'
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
 window.ccMark=Object.assign(mark,{add,match,searchURL})
})()
