"""Korean display text for verified fixtures. Keep provider IDs and raw discovery data."""
import re
from urllib.parse import urlsplit,parse_qs

TEAMS = {
    'Wolves':'울버햄프턴','Motherwell':'마더웰','Blackburn':'블랙번 로버스','Sporting Charleroi':'스포르팅 샤를루아',
    'OH Leuven':'OH 뢰번','Kilmarnock':'킬마녹','Wrexham':'렉섬',
    'Oud-Heverlee Leuven':'OH 뢰번','머더웰':'마더웰','블랙번':'블랙번 로버스','샤를루아':'스포르팅 샤를루아',
    'Aberdeen':'애버딘','Heart of Midlothian':'하츠','St. Johnstone':'세인트 존스턴',
    'Dundee United':'던디 유나이티드','Dundee FC':'던디 FC','Preston':'프레스턴 노스 엔드',
    'Burnley':'번리','West Ham':'웨스트햄','Hajduk Split':'하이두크 스플리트',
    'Trabzonspor':'트라브존스포르','União de Leiria':'우니앙 레이리아','Luzern':'루체른',
    'Eskişehirspor':'에스키셰히르스포르','Famalicão':'파말리캉','Gil Vicente':'질 비센트','Gent':'헨트',
    'Rizespor':'리제스포르','Union St.Gilloise':'위니옹 생질루아즈','Hearts':'하츠',
    'Moreirense':'모레이렌스','Greuther Fürth':'그로이터 퓌르트','VfB Stuttgart II':'슈투트가르트 2군',
    'Hertha BSC':'헤르타 베를린','Eintracht Braunschweig':'브라운슈바이크','Bochum':'보훔',
    'Borussia Mönchengladbach':'묀헨글라트바흐','Casa Pia AC':'카사 피아','Braga':'브라가',
    'Académico Viseu':'아카데미쿠 비제우','Mafra':'마프라','Rio Ave':'히우 아브',
    'Gaziantep FK':'가지안테프',
    'Galatasaray':'갈라타사라이','Konyaspor':'코니아스포르','Amed Sportif':'아메드 스포르티프',
    'Samsunspor':'삼순스포르','Isparta 32 Spor':'이스파르타 32 스포르',
    'Wehen Wiesbaden':'베헨 비스바덴','Hoffenheim II':'호펜하임 2군','Alemannia Aachen':'알레마니아 아헨',
    'Würzburger Kickers':'뷔르츠부르크','Salzburg':'잘츠부르크','Wolfsberger AC':'볼프스베르거',
    'WSG Tirol':'WSG 티롤','Sturm Graz':'슈투름 그라츠','Ried':'리트','Altach':'알타흐',
    'Grazer AK':'그라처 AK','Los Angeles FC':'LAFC','Vancouver Whitecaps':'밴쿠버 화이트캡스',
    'FC Dallas':'FC 댈러스','LA Galaxy':'LA 갤럭시','Houston Dynamo FC':'휴스턴 다이너모',
    'Real Salt Lake':'레알 솔트레이크','Hoffenheim':'호펜하임','RB Leipzig':'RB 라이프치히',
    'Mainz 05':'마인츠','VfB Stuttgart':'슈투트가르트','Hamburger SV':'함부르크',
    'Sunderland U21':'선덜랜드 U21','Stoke City U21':'스토크 시티 U21','Fulham U21':'풀럼 U21',
    'Crystal Palace U21':'크리스털 팰리스 U21','Dynamo Dresden':'디나모 드레스덴','Darmstadt':'다름슈타트'
}
LEAGUES = {
    'Liga Portugal':'포르투갈 프리메이라리가','First Division A':'벨기에 프로리그','Süper Lig':'튀르키예 쉬페르리그',
    '2. Bundesliga':'독일 2부','3. Liga':'독일 3부','DFB Pokal':'DFB 포칼','Taça de Portugal':'포르투갈컵',
    'Turkish Cup':'튀르키예컵','Premier League 2':'프리미어리그 2','Bundesliga':'분데스리가'
}

def localize(record):
    if not record.get('names'):return record
    code=str(record.get('c','')).removeprefix('x')
    names=record['names']=[TEAMS.get(n,n) for n in record['names']]
    league=record.get('league')
    if code=='151':
        # Official fixture listings identify the club by its current name.
        for side,field in enumerate(('a','b')):
            if str(record.get(field))=='468166' and names[side]=='Düzyurtspor':names[side]='1461 트라브존 FK'
        if league=='Cup Qualification':
            known=record.get('u','').split('#')[-1] in ('6844215','6844223')
            record['league']='튀르키예컵 5라운드' if known else '튀르키예컵 예선'
    if code=='64' and league=='Premiership':record['league']='스코틀랜드 프리미어십'
    if league in LEAGUES:record['league']=LEAGUES[league]
    return record

def evidence_link(record,pid,role):
    item=record.get('krEvidence',{}).get(str(pid)) or {}
    if item.get('role')!=role or item.get('date')!=record['t'][:10]:return
    link=item.get('url','')
    if not re.fullmatch(r'https://www\.tff\.org/Default\.aspx\?[a-zA-Z0-9=&]+',link):return
    args=parse_qs(urlsplit(link).query)
    if args.get('pageId')==['528'] and len(args.get('macId',[]))==1 and args['macId'][0].isdigit():return link
