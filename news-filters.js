/* Shared, deterministic topic rules for live feeds and the daily archive. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.SGNewsFilters = api
    const display=root.ccNewsTitle
    if(display)root.ccNewsTitle=value=>display(root.document?.documentElement?.lang?.startsWith('en')?value:api.localize(value))
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const players = /손흥민|이강인|김민재|황희찬|황인범|이재성|양현준|양민혁|이한범|배준호|백승호|오현규|조규성|지동원|박지성|기성용|이청용|정우영|홍현석|엄지성|김민수|김예건|옌스(?:\s*카스트로프)?|카스트로프|김지수|권혁규|설영우|이영준|이현주|정상빈|권창훈|황의조|조현우|김영권|손준호|문선민|권경원|송민규|이승우|김진수|지소연|이금민|조소현|코리안\s?리거|한국\s?선수|한국\s?축구\s?레전드|\b(?:son heung[ -]?min|heung[ -]?min son|lee kang[ -]?in|kang[ -]?in lee|kim min[ -]?jae|min[ -]?jae kim|hwang hee[ -]?chan|lee jae[ -]?sung|hwang in[ -]?beom|oh hyeon[ -]?gyu)\b/i;
  const domesticTopic = /K\s?리그|K[ -]?League|대한축구협회|한국프로축구연맹|한국\s?축구|韓\s?축구|한국\s?(?:축구\s?)?(?:대표팀|국가대표)|대한민국\s?(?:축구\s?)?(?:대표팀|국가대표)|태극전사|홍명보|KFA\b|코리아컵|전북\s?현대|울산\s?(?:HD|현대)|FC\s?서울|서울\s?이랜드|수원\s?(?:삼성|FC)|포항\s?스틸러스|대전\s?(?:하나|시티즌)|강원\s?FC|대구\s?FC|인천\s?유나이티드|제주\s?(?:SK|유나이티드)|광주\s?FC|김천\s?상무|부천\s?FC|용인\s?FC|성남\s?FC|안양\s?FC|FC\s?안양|부산\s?아이파크|김포\s?FC|천안\s?시티|충남\s?아산|충북\s?청주|경남\s?FC|전남\s?드래곤즈|화성\s?FC|안산\s?그리너스|K3리그|K4리그|WK리그/i;
  const foreignTopic = /해외\s?축구|유럽\s?축구|EPL\b|프리미어\s?리그|라리가|분데스리가|세리에\s?A|리그\s?1|챔피언스\s?리그|유로파|UEFA|MLS\b|LAFC\b|발롱도르|월드컵|토트넘|맨유|맨시티|맨체스터|아스널|아스톤\s?빌라|애스턴\s?빌라|리버풀|첼시|뉴캐슬|에버턴|본머스|브렌트퍼드|레알\s?마드리드|바르셀로나|아틀레티코|ATM\b|PSG\b|파리\s?생제르맹|바이에른|뮌헨|셀틱|마인츠|모나코|유벤투스|인터\s?밀란|AC\s?밀란|알\s?(?:나스르|힐랄|이티하드|카디시야)|케인|호날두|메시|음바페|홀란|발로군|USMNT|premier league|la\s?liga|bundesliga|serie a|ligue 1|champions league|world cup|tottenham|arsenal|chelsea|liverpool|manchester|real madrid|barcelona|bayern|celtic|messi|ronaldo|mbapp[eé]|haaland|\bkane\b/i;
  const deal = /이적|영입|임대|재계약|계약\s?(?:연장|해지|만료|체결)|자유계약|FA\s?(?:선수|신분|영입)|방출|\btransfer\b|\bsign(?:s|ed|ing)\b|\bloan\b|contract (?:extension|renewal|termination)/i;
  const retrospective = /이적\s?당시|회상|재조명|되돌아|돌이켜|이적료.*(?:역대|순위|위엄)|역대.*이적료|이적생.*(?:가성비|평가)/i;
  const activeDeal = /영입\s?(?:확정|완료|발표)|이적\s?(?:확정|합의|임박|협상)|완전\s?이적|임대\s?이적|재계약\s?(?:체결|합의|발표)|계약\s?연장|이적설|영입설/i;
  const commercial = /스폰서|스폰서십|후원\s?계약|중계권|파트너십|공식\s?파트너|광고\s?계약|용품\s?계약|유니폼\s?계약/i;
  const staff = /감독|코치|사령탑|선임|경질/i;
  // Keep original headlines and links, normalize only recognized names for display/search.
  const names = {
    'son heung-min':'손흥민','heung-min son':'손흥민','heung min son':'손흥민','son heung min':'손흥민',
    'lee kang-in':'이강인','kang-in lee':'이강인','kang in lee':'이강인','lee kang in':'이강인',
    'kim min-jae':'김민재','min-jae kim':'김민재','kim min jae':'김민재','min jae kim':'김민재',
    'hwang hee-chan':'황희찬','hee-chan hwang':'황희찬','oh hyeon-gyu':'오현규','lee jae-sung':'이재성',
    'hwang in-beom':'황인범','yang min-hyeok':'양민혁','kylian mbappé':'킬리안 음바페',
    'mbappé':'음바페','bruno fernández':'브루노 페르난데스','vinícius jr':'비니시우스 주니오르',
    'vinícius':'비니시우스','bernardo silva':'베르나르두 실바','bernardo':'베르나르두',
    'trent alexander-arnold':'트렌트 알렉산더아놀드','alexander-arnold':'알렉산더아놀드',
    'ibrahima konaté':'이브라히마 코나테','konaté':'코나테','antonio rüdiger':'안토니오 뤼디거',
    'rüdiger':'뤼디거','endrick':'엔드릭','senny mayulu':'세니 마율루','joan laporta':'조안 라포르타',
    'laporta':'라포르타','lautaro martínez':'라우타로 마르티네스','lamine yamal':'라민 야말',
    'yamal':'야말','erling haaland':'엘링 홀란드','haaland':'홀란드','mikey moore':'마이키 무어',
    'bart verbruggen':'바르트 페르브뤼헌','kenan yildiz':'케난 일디즈','victor osimhen':'빅터 오시멘',
    'ronald araújo':'로날드 아라우호','marotta':'마로타','dreesen':'드레젠','harry kane':'해리 케인',
    'lionel messi':'리오넬 메시','cristiano ronaldo':'크리스티아누 호날두','mohamed salah':'모하메드 살라',
    'manchester united':'맨체스터 유나이티드','man utd':'맨유','man united':'맨유','manchester city':'맨체스터 시티',
    'man city':'맨시티','arsenal':'아스널','chelsea':'첼시','liverpool':'리버풀','tottenham hotspur':'토트넘 홋스퍼',
    'tottenham':'토트넘','paris saint-germain':'파리 생제르맹','psg':'파리 생제르맹','real ávila':'레알 아빌라',
    'real madrid':'레알 마드리드','atlético madrid':'아틀레티코 마드리드','fc barcelona':'바르셀로나',
    'barcelona':'바르셀로나','barça':'바르사','inter milan':'인터 밀란','inter miami':'인터 마이애미',
    'inter':'인터 밀란','ac milan':'AC 밀란','juventus':'유벤투스','bayern munich':'바이에른 뮌헨',
    'bayern münchen':'바이에른 뮌헨','rb leipzig':'라이프치히','borussia dortmund':'보루시아 도르트문트',
    'los angeles fc':'로스앤젤레스 FC','lafc':'로스앤젤레스 FC'
  }
  const foldName=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i')
  const aliases=new Map(Object.entries(names).map(([name,ko])=>[foldName(name),ko]))
  // Latin boundaries allow Korean particles and avoid matching Inter inside International.
  const latin=/[\p{Script=Latin}]+(?:[-‐‑][\p{Script=Latin}]+)*/gu
  function localize(title){
    const raw=String(title||'')
    if(!/[A-Za-z]/.test(raw))return raw
    const tokens=[...raw.matchAll(latin)]
    let out='',end=0
    for(let i=0;i<tokens.length;i++){
      const at=tokens[i].index
      let phrase='',last=at,hit
      for(let j=i;j<Math.min(tokens.length,i+4);j++){
        const w=tokens[j]
        if(j>i&&!/^\s+$/.test(raw.slice(last,w.index)))break
        phrase+=(phrase?' ':'')+foldName(w[0]).replace(/[‐‑]/g,'-')
        last=w.index+w[0].length
        if(aliases.has(phrase))hit=[j,last,aliases.get(phrase)]
      }
      if(!hit)continue
      const [j,next,name]=hit
      out+=raw.slice(end,at)+name
      end=next;i=j
    }
    return out+raw.slice(end)
  }
  function canonical(title){
    return localize(title).replace(/맨체스터\s*유나이티드/g,'맨유').replace(/맨체스터\s*시티/g,'맨시티')
      .replace(/(?:라민\s*)?야말/g,'야말').replace(/(?:조안\s*)?라포르타/g,'라포르타')
      .replace(/파리\s*생제르맹/g,'PSG').replace(/로스앤젤레스\s*FC/g,'LAFC')
      .replace(/(\d)\s*억\s*(?=\d)/g,'$1억').replace(/(\d),(?=\d{3}(?!\d))/g,'$1')
  }
  // A headline label describes what was reported. Never promote speculation to a done deal.
  function transferStage(value){
    const t=String(value||'').normalize('NFKC')
    if(!deal.test(t)&&!/(?:이적|영입|임대|매각|재계약|방출|바이아웃|러브콜|이적료|영입전)|(?:만|억)\s*(?:파운드|유로|원|달러).{0,16}제안|선수.{0,12}관찰 중|(?:미드필더|공격수|수비수|골키퍼).{0,22}관찰 중|\b(?:free agent|release clause|transfers?|sign)\b/i.test(t))return ''
    if(commercial.test(t)||/후원|광고\s*계약|sponsor|partnership|broadcast rights|commercial deal|autograph|signed (?:shirt|jersey)|signs? (?:of|autographs)/i.test(t))return ''
    if((staff.test(t)||/\b(?:manager|coach|sacking)\b/i.test(t))&&!/(?:선수|공격수|수비수|미드필더|골키퍼).{0,16}(?:영입|이적|임대|재계약)/.test(t))return ''
    if((retrospective.test(t)||/과거.{0,25}(?:영입|이적)|on this day|look back|all.time.*transfer|new signing.*(?:scores|goal|debut)/i.test(t))&&!activeDeal.test(t))return ''
    if(/(?:최고의|최악의)\s*영입\s*후보|이적시장.{0,8}비하인드|재계약\s*(?:촉구|효과)|(?:체결|영입|재계약|방출|계약)\s*해야|이적\s*근접한 적 없|영입은 여기서 끝/.test(t))return ''
    if(/(?:이적|임대)\s*\d+\s*(?:개월|년|일|경기)\s*만/.test(t)&&!/(?:방출|재계약|계약 해지|이적설|영입)/.test(t))return ''
    if(/이적생|임대생|임대\s*선택|이적\s*(?:후|뒤|이후|첫|첫날)|임대\s*후/.test(t)&&!/(?:완전\s*이적|재계약|이적설|영입|임대\s*(?:연장|복귀|종료))/.test(t))return ''
    if(/협상\s*(?:진행|시작|재개|중)|합의\s*발표|조건부\s*합의/.test(t)&&!/결렬|거부|무산|불발/.test(t))return '협상 보도'
    if(/무산|결렬|불발|거절|일축|반려|거부|부인|불허|사실무근|매각 불가|보류|한 적 없|관심 식|결정된 바 없|denies|rejects?|ruled out/i.test(t))return '보류·무산 보도'
    if(/확정적|미확정|확정설|발표설|발표될|발표를 앞|임박설|합의설|협상설|체결설|확정할|확정될|체결할|체결될|협상 가능|발표 가능|확정.{0,7}(?:아니|아냐|안 돼|아직|않|없|부정)|임박|가능성|유력|예정|전망|눈앞|앞두|초읽기|[?？]|\b(?:could|may|likely|expected|set to|rumou?rs?)\b/i.test(t))return /협상|합의|메디컬|계약서|negotiat|talks/i.test(t)?'협상 보도':'이적설'
    if(/(?:영입|이적|임대|재계약|방출|계약\s*연장)\s*(?:공식\s*)?(?:확정|완료|발표|체결)|계약\s*체결|\b(?:officially signed|signing confirmed|transfer confirmed|contract extension confirmed)\b/i.test(t)||
       (/오피셜|\[공식(?:발표)?\]/.test(t)&&/(?:완전 이적|영입|재계약|임대|방출|이적 확정)/.test(t)&&!/(?:설|검토|협상|관심|추진|후보|합의|시도|제안|미정)/.test(t)))return '확정 보도'
    if(/제안|협상|합의|접촉|조율|메디컬|문의|논의|테이블|오퍼|\b(?:talks|negotiations?|agreement|bid)\b/i.test(t))return '협상 보도'
    if(/이적설|영입설|방출 대상|영입 대상|영입 희망|영입할 수도|관심|물망|후보|관찰|검토|추진|노린|목표|시도|러브콜|rumou?r|linked with|interest/i.test(t))return '이적설'
    return '이적 소식'
  }
  // Ignore publisher suffixes, editorial prefixes and punctuation, but keep score changes.
  function headline(title) {
    const text=canonical(title).normalize('NFKC').toLowerCase()
    // A fee before or after the player's name is equivalent. Keep multiple fees in place.
    const amounts=text.match(/\d+(?:\.\d+)?\s*(?:억(?:\s*\d+만)?|만)\s*(?:유로|파운드|달러|원)/g)||[]
    const key=amounts.length===1?text.replace(amounts[0],'')+' '+amounts[0]:text
    return key
      .replace(/^(?:\s*[\[【](?:속보|종합\d*보?|단독|공식|오피셜|영상|포토|현장|해외축구|스포츠|사진|인터뷰)[\]】])+/gi,'')
      .replace(/\s+[-|｜]\s+[^|]{1,20}$/,'').replace(/([0-9]+)\s*[–\-:]\s*(?=\d)/g,'$1:')
      .replace(/[^\p{Letter}\p{Number}:]+/gu,'')
  }
  function duplicate(seen,title){
    const key=headline(title)+"|"+transferStage(title)
    if(key==="|"||seen.has(key))return true
    seen.add(key);return false
  }
  function bait(title){
    const t=String(title||'').normalize('NFKC').replace(/\s/g,'')
    const compact=t.replace(/[\p{P}\p{S}\p{Cf}]/gu,'')
    if(/(?:무료(?:실시간)?(?:해외)?(?:축구|스포츠)?(?:생)?중계|가입시보너스|추천인코드|배팅픽|배당픽|먹튀없는|토토추천|가입즉시지급|할인코드|구매링크|광고문의|유료광고포함|제휴마케팅|쿠팡파트너스|clickhere|signupbonus|freebet|promocode)/i.test(compact)||
       /^(?:\[(?:광고|협찬|유료광고|ad|sponsored)\]|【광고】)/i.test(t)||
       /(?:충격|경악|소름|대반전|초대박).{0,60}(?:여기를?클릭|결말은|이유는|정체는|확인하세요|바로이선수)[…?!！.]*$/.test(t))return true
    return /(?:클릭(?:하면|해서)|지금바로확인|링크클릭|정답은잠시후|무료(?:실시간)?(?:스포츠|축구|해외축구)?중계|가입머니|배팅사이트|먹튀검증|토토사이트|캐시백이벤트)/i.test(t) ||
      /(?:충격|경악|발칵|난리|초대박|소름|대반전|입이쩍|믿기지않는|실화냐).{0,65}(?:그이유[는가]?|누구[일까]*|이것|무슨일[이가]?|알고보니|결국|이럴수가)[…?!！.]*$/.test(t) ||
      /(?:충격|경악|초대박|발칵|대반전)[?!！]{3,}/.test(t)
  }
  // A feed label, a publisher or a match result alone is not evidence of football.
  const otherSport = /족구|족볼|풋살|비치사커|비치축구|플래그풋볼|미식풋볼|가상축구|e축구|축구게임|FC온라인|FC모바일|세팍타크로|풋발리|풋볼테니스|미식축구|호주식축구|럭비|테니스|탁구|스쿼시|피클볼|배드민턴|셔틀콕|당구|볼링|게이트볼|소프트볼|크리켓|라크로스|플로어볼|하키|수구대회|수구대표팀|수구리그|수구선수|카바디|피구대회|배구|야구|농구|골프|복싱|권투|킥복싱|격투기|태권도|유도대회|유도대표팀|레슬링|주짓수|펜싱|씨름|양궁|역도대회|사격대회|사이클대회|경륜|경마|쇼트트랙|스피드스케이팅|피겨스케이팅|스키점프|알파인스키|스노보드|컬링|봅슬레이|스켈레톤|육상대회|육상선수|마라톤|철인3종|수영대회|수영선수|다이빙대회|리그오브레전드|e스포츠|스타크래프트|발로란트|카트라이더|롤드컵|모터스포츠|포뮬러원|바둑대회|올해의스포츠선수|스포츠스타[0-9]+위|스포츠선수[0-9]+위|스포츠인[0-9]+위/i;
  const otherNames = /\b(?:jo[kc][ -]?gu|jokgoo|foot[ -]?volley|futnet|sepak[ -]?takraw|baseball|basketball|softball|volleyball|badminton|bwf|tennis|ping[ -]?pong|golf|hockey|handball league|cricket|rugby|american football|college football|australian rules|gridiron|super bowl|boxing|wrestling|mma|ufc|formula[ -]?1|e[ -]?sports?|mlb|kbo|nba|wnba|kbl|wkbl|nfl|nhl|pga|lpga|pba|lpba|kovo|fivb|lck|lpl|vnl)\b/i;
  function clean(value) {
    return String(value||'').normalize('NFKC').replace(/<[^>]*>/g,' ')
      .replace(/&(?:nbsp|thinsp|shy|zwnj|zwj);/gi,' ')
      .replace(/&#(x[\da-f]+|\d+);/gi,(_,v)=>{
        const code = /^x/i.test(v) ? parseInt(v.slice(1),16) : Number(v);
        return code<=0x10ffff ? String.fromCodePoint(code) : ' ';
      }).replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g,'');
  }
  function articleURL(article){
    const raw = article.url||article.l||article.href||article.link||'';
    try { return decodeURIComponent(raw); } catch (_) { return String(raw); }
  }
  function validLink(raw){
    if(typeof raw!=='string'||raw.length>4096||/[\s\\\x00-\x1f]/.test(raw))return false
    if(/^\/(?:mag|news)\/[a-z0-9-]+\/(?:[?#].*)?$/i.test(raw))return true
    if(!/^https:\/\//i.test(raw))return false
    try{
      const u=new URL(raw)
      return !u.username&&!u.password&&u.hostname.includes('.')&&u.pathname.length>1&&
        (u.hostname!=='news.google.com'||/^\/(?:rss\/)?(?:articles|read)\/[a-z0-9_-]+/i.test(u.pathname))
    }catch{return false}
  }
  function blocked(article) {
    if(!article || bait(clean(article.title||article.t)))return true;
    if(/\/(?:volley|v-league|vleague|other-sports|general-sports|esports|football-american)(?:[/?#.]|$)/i.test(articleURL(article)))return true;
    const fields = [article.title,article.t,article.category,article.categories,article.tag,article.cat,
      article.summary,article.description,article.sport,article.source,article.src,article.from,articleURL(article)];
    return fields.some(value=>{
      if(!value)return false;
      const words=clean(value).replace(/[_/·‐‑–—-]/g,' ');
      const text=words.replace(/[\s\p{P}\p{S}\p{Cf}\u3164\u115f\u1160]+/gu,'');
      if(/(?:족꾸|발리볼리그|코보컵|여자부챔피언결정전|プロ野球|排球|棒球|篮球|籃球)/u.test(text)||
         /(?:jokg(?:u|oo)|footvolley|sepaktakraw|kovo컵|v리그(?:남자|여자)부|voll[eé]yball|baseballleague|basketballleague|foottennis|netballleague)/i.test(text))return true;
      if(/andr[eé]sfeliz|maxshulga|안드레스펠리스|막스슐가|유로리그농구|유로바스켓/i.test(text))return true
      if(otherSport.test(text)||otherNames.test(words)||/(?:^|[^가-힣])이스포츠/.test(words))return true;
      if(/\b(?:v league|afl|major league baseball|table tennis|water polo|ice hockey|futsal|australian football|gaelic football|flag football|football tennis)\b/i.test(words))return true;
      if(/^(?:volley|handball|vleague|jokgu|footvolley)$/i.test(text))return true;
      // Keep football handball decisions and penalty reports.
      if(/핸드볼/i.test(text)||/\bhandball\b/i.test(words)){
        if(!/핸드볼(?:로|반칙|파울|판정|논란|페널티|여부|규정|PK|VAR)|(?:페널티킥|PK|VAR).*핸드볼|handball (?:penalty|decision|appeal|offence)/i.test(text+' '+words))return true;
      }
      return /토토티비|비치발리볼|한국배구연맹|정관장레드|우리카드한성정|메이저리거|홈런|선발투수|마운드|3점슛|덩크슛|핸드볼리그|브이리그|V리그|세트스코어|세트포인트|서브에이스|블로킹|아웃사이드히터|아포짓|미들블로커|풀세트|김연경|허수봉|모마바소코|빅스톰|우리카드우리WON|도로공사하이패스|스파이크서브|세터진|서브득점|흥국생명|현대캐피탈|페퍼저축은행|OK저축은행|OK금융그룹|KB손해보험|대한항공점보스|한국전력빅스톰|정관장레드스파크스|GS칼텍스|IBK기업은행|현대건설힐스테이트|핑크스파이더스/i.test(text);
    });
  }
  const competitions = /축구|(?:K[1-7]?|WK|J[123]?)\s*리그|K[ -]?League|프리미어\s*리그|라리가|프리메라리가|분데스리가|세리에\s*A|프랑스\s*리그\s*1|챔스|유로파리그|발롱도르|코파\s*아메리카|대한축구협회|한국프로축구연맹|\b(?:FIFA|UEFA|KFA|EPL|MLS|UCL|UEL|soccer|football|premier league|bundesliga|la ?liga|serie a|ligue 1)\b/i;
  const sides = /전북\s?현대|울산\s?HD|FC\s?서울|서울\s?이랜드|수원\s?(?:삼성|FC)|포항\s?스틸러스|대전\s?하나|강원\s?FC|대구\s?FC|인천\s?유나이티드|제주\s?SK|광주\s?FC|김천\s?상무|부천\s?FC|용인\s?FC|성남\s?FC|(?:안양\s?FC|FC\s?안양)|부산\s?아이파크|김포\s?FC|천안\s?시티|충남\s?아산|충북\s?청주|경남\s?FC|전남\s?드래곤즈|화성\s?FC|안산\s?그리너스|토트넘|맨유|맨시티|맨체스터\s?(?:시티|유나이티드)|아스널|아스날|첼시|아틀레티코|바이에른|도르트문트|인터\s?밀란|유벤투스|AC\s?밀란|레알\s?마드리드|파리\s?생제르맹|레인저스|셀타\s?비고|아탈란타|베식타시|\b(?:LAFC|PSG|tottenham|arsenal|chelsea|manchester (?:city|united)|real madrid|bayern|juventus)\b/i;
  const play = /골키퍼|골대|골문|자책골|멀티골|결승골|동점골|선제골|프리킥|페널티킥|승부차기|오프사이드|해트트릭|골든부트|클린시트|스트라이커|미드필더|센터백|풀백|윙백|살라흐|벨링엄|비니시우스|해리\s?케인|음바페|호날두|홀란드|리오넬\s?메시|모레노호|홍명보|손흥민|이강인|황희찬|오현규|\b(?:hat.trick|offside|goalkeeper|midfielder|striker|messi|ronaldo|mbapp[eé]|haaland)\b/i;
  const context = /\b(?:debut|scores?|training|transfers?|signs?|contract|loan|goals?|match|starts?|manager|season)\b|감독|우승|경기|무승부|역전|승리|패배|선발|교체|출전|결장|합류|훈련|부상|명단|이적|영입|계약|임대|리그|득점|도움|골|시즌|공격|수비|그라운드|승격|강등|풀타임|벤치|대표팀|유니폼|은퇴|더비|리그컵|구단|[0-9]\s*[-:–]\s*[0-9]/i;
  // Search hits and publisher names are never evidence of a Korean call-up.
  const nationalQuery='"한국 축구대표팀" OR "대한민국 축구대표팀" OR "한국 여자축구" OR "모레노호" OR "태극전사" "축구" OR "한국 U-23" OR "한국 U-20" OR "한국 U-17" OR "한국 축구 국가대표팀" OR "A매치"'
  const playerAppearance=new RegExp('(?:'+players.source+String.raw`)(?:은|는|이|가|의)?[,，:…]?(?:(?:축구)?(?:대표팀|국가대표|국대)(?:에|첫|추가|재|다시|깜짝){0,3}(?:발탁|소집|승선|합류|차출|은퇴|복귀)|A매치(?:통산|개인통산|데뷔|첫|역대|최다|최초|출전|득점|골|기록|소집|명단|\d+(?:번째|호골|경기|골|도움|회)))`,'i')
  function koreaTeam(raw){
    const title=clean(raw).replace(/(?:북한|北韓|조선민주주의인민공화국)/g,'북측')
    const t=title.replace(/[\s·‐‑–—-]+/gu,'')
    const direct=/(?:대한민국|한국|韓)(?:의)?(?:(?:남자|여자|남녀|성인|올림픽|연령별|청소년|여성|축구|U(?:1[3-9]|2[0-3])|(?:1[3-9]|2[0-3])세이하|A)){0,4}(?:국가대표(?:팀)?|대표팀|국대)/i.test(t)
    const named=/모레노호|신상우호|홍명보호/.test(t)||
      (/태극(?:전사|낭자|소녀)/.test(t)&&/축구|A매치|아시안컵|FIFA|KFA|월드컵예선|월드컵최종예선|골키퍼|승부차기|오프사이드/i.test(t))
    const international=/A매치|월드컵(?:예선|최종예선|본선|대표팀)|국가대항전|아시안컵|친선전|평가전|국제친선경기/i.test(t)
    const action=/(?:대표팀|국가대표|국대|태극마크|모레노호|신상우호)(?:에|의|으로|다시|첫|최초|추가|최종|전격|깜짝|재|재차|정식|임시|신임){0,3}(?:발탁|소집|재소집|합류|소집해제|차출|명단|승선|복귀|선발명단|감독|사령탑|데뷔|훈련|출정|출국|은퇴|평가전|경기일정|전지훈련)|태극마크(?:를)?(?:달|단|반납)|(?:발탁|소집|차출|합류|승선|명단발표).{0,8}(?:모레노호|신상우호)/.test(t)
    const match=/(?:한일전|한중전|남북전)|(?:대한민국|한국|韓)(?:축구|여자축구|남자축구|U(?:1[3-9]|2[0-3]))?[,，:!…]?(?:vs|[가-힣]{2,8}(?:과|와)(?:의)?(?:축구)?(?:맞대결|격돌|평가전|친선전|결승|준결승|예선))|(?:vs|상대는)(?:대한민국|한국)/i.test(t)||
      /(?:한국|대한민국|韓)[,，:]?\s+(?:대\s+[^ ]+|[가-힣]{2,8}전(?:서|에서|\s|[,.…]|$))/.test(title)
    const club=/K리그|WK리그|J리그|리그컵|클럽월드컵|챔피언스리그|챔스|라리가|분데스리가|프리미어리그|세리에A|EPL|MLS|LAFC|뮌헨|토트넘|레인저스|아틀레티코|베식타[시스]|소속팀|클럽팀|구단|시즌\d+호골|영입|이적설|이적료|리그\d+경기|포칼/i.test(t)
    if(/(?:인기|지지율|한국갤럽|스포츠스타|장학금|광고모델)/.test(t))return false
    if(/(?:복귀|발탁|합류).{0,8}잠시|(?:국가대표|국대|대표팀)출신.{0,20}(?:영입|이적|계약|구단|K리그)/.test(t))return false
    if(club&&!action&&!/A매치(?:소집|차출)/i.test(t))return false
    if(direct){
      // A player's national-team credential in a club story is not a team update.
      if(/(?:국가대표|국대)(?:출신|공격수|수비수|미드필더|골키퍼|선수|다[!…])/.test(t)&&!action&&!international)return false
      return true
    }
    if(named)return true
    if(/(?:대한민국|한국|韓)(?:축구|남자축구|여자축구|U\d{2})?[,，:…]?[가-힣]{2,8}(?:축구)?(?:국가)?대표팀과(?:의)?(?:격돌|맞대결|평가전|친선전)/.test(t))return true
    if(/(?:대한축구협회|KFA)[,，:…]?(?:남자|여자|U\d{2}|한국|축구|대한민국|A)*(?:국가대표팀|대표팀|국대)/i.test(t)&&action)return true
    if(match&&(/축구|대표팀|국대|월드컵|아시안컵|A매치|친선전|평가전|U(?:1[3-9]|2[0-3])/i.test(t)))return true
    if(/(?:한국|대한민국)(?:남자|여자)?축구[,，]?(?:월드컵(?:최종)?예선|아시안컵|A매치|평가전|친선전)/i.test(t))return true
    if(/\b(?:South Korea|Korea Republic)(?:'s)? (?:men's |women's |U-?\d{2} )?(?:national (?:football |soccer )?team|squad|World Cup qualifiers?)\b/i.test(title))return true
    // Only accept an unlabelled player story for a specific Korea appearance or call-up.
    if(/모레노감독|신상우감독/.test(t)&&action&&players.test(title))return true
    return playerAppearance.test(t)
  }
  function football(article) {
    if(blocked(article))return false;
    const title=clean(article.title||article.t).replace(/^(?:\s*\[(?:해외축구|국내축구|축구|스포츠)\])+\s*/g,'').replace(/\s+[-|｜]\s+[^|]{1,24}$/,'').trim();
    if(!title)return false;
    if(/\d+\s*(?:득점|점슛|리바운드|세트|블록슛)/.test(title)&&!competitions.test(title))return false;
    if(competitions.test(title)||sides.test(title)||sides.test(localize(title))||play.test(title))return true;
    if(koreaTeam(title)&&/소집|발탁|명단|차출|승선|A매치|모레노호|신상우호|아시안컵|친선전|월드컵|평가전|감독|선발|골|U[- ]?\d{2}|football|soccer|world cup/i.test(title))return true;
    const subject=title.replace(/메시지|허리케인|리그\s*1|월드컵|world cup|챔피언스\s*리그|champions league/gi,'');
    if(context.test(title)&&(players.test(subject.replace(/한국\s?선수/g,''))||foreignTopic.test(subject)))return true;
    // Only an explicit football section can disambiguate a generic match headline.
    const url=articleURL(article).split(/[?#]/)[0];
    return context.test(title)&&/\/(?:football|soccer|futbol|calcio|kfootball|wfootball)\//i.test(url);
  }
  const overseasClubs=/베식타[시스]|레인저스|코벤트리|스완지|페예노르트|브라이턴|브라이튼|브렌트퍼드|낭트|아약스|미트윌란|마요르카|발렌시아|볼프스부르크|아탈란타|벤피카|도르트문트|갈라타사라이|아빌라|오사수나|비니시우스|벨링엄|무리뉴|맨시티|알나스르|세비야|비야레알|아스날|바르사|국왕컵|카라바오컵|에레디비시|해외파|유럽파|유럽서|해외리그|J[123]?\s*리그|프랑스\s*리그|리그앙|분데스|튀르키예|사우디\s*리그|로스앤젤레스\s*FC/i
  const foreignTeam=/(?:일본|베트남|말레이시아|중국|태국|영국|잉글랜드|프랑스|스페인|미국|뉴질랜드|독일|캐나다|북한|이탈리아|호주|아르헨티나|브라질|포르투갈|멕시코|인도네시아|이란|사우디|우루과이|카타르|모로코)\s*(?:남자|여자|청소년|U-?\d+)?\s*(?:축구|국가대표|국대|대표팀)/i
  const localClub=/K[1-7]?\s*리그|K[ -]?League|WK리그|국내\s*(?:프로)?축구|한국프로축구연맹|코리아컵|대학축구|고교축구|한국\s*프로축구|프로축구.{0,7}(?:울산|전북|수원|포항|대구|서울|부천|인천|안양|제주|광주|대전|강원|김천)/i
  function classify(article) {
    if (blocked(article)) return {korean:false, domestic:false, intl:false, transfer:false, national:false}
    const raw=clean(article.title||article.t)
    const title=localize(raw)
    const national=koreaTeam(raw)&&football(article)
    const transfer=!!transferStage(raw)
    // Require evidence in the headline, including after recovering an old cache entry.
    const abroad=foreignTopic.test(title)||overseasClubs.test(title)||foreignTeam.test(title)
    const local=localClub.test(title)||domesticTopic.test(title.replace(/(?:한국|韓)\s?축구(?!\s?(?:대표팀|국가대표))/g,''))
    const domestic=national||local||(!abroad&&/(?:한국|韓)\s?축구/.test(title))
    const subject=title.replace(/[가-힣]{3}\s*(?:의\s*)?(?:옛\s*|전\s*|과거\s*)?(?:절친|동료|대체자|후계자|후임|친구|스승|은사|대신|닮은꼴|라이벌)/g,'')
      .replace(/(?:손흥민|이강인|김민재|황희찬)(?:과|와)\s*.{0,17}(?:뛰었던|한솥밥|이끌었던)/g,'')
      .replace(/(?:손흥민|이강인|김민재|황희찬)\s*(?:초대박|대박|충격)\s*(?:소식)?[!…]+/g,'')
      .replace(/한국\s?(?:선수|축구\s?레전드)/g,'')
    const korean=!national&&players.test(subject)&&(!domestic||(abroad&&/해외 진출|유럽 진출|해외 복귀|유럽 복귀/.test(title)))&&
      !/한국갤럽|빛낸\s*스포츠|인기투표|지지율|장학금|광고모델/.test(title)
    const intl=!national&&!domestic&&(abroad||korean)
    return {korean,domestic,intl,transfer,national}
  }
  function section(type,tags){
    if(type==='brief')return type
    return ['national','transfer','korean','domestic','intl'].find(key=>tags[key])||'general'
  }
  function select(articles, filter, limit = 4) {
    const seen=new Set();
    const rows = articles.filter(football).map(article => ({...article, topics:classify(article)}));
    return rows.filter(n => filter === 'all' || (n.topics[filter] === true && !(filter === 'domestic' && n.topics.national))).sort((a,b) =>
      (filter === 'all' ? Number(b.topics.korean)-Number(a.topics.korean) : 0) || b.d-a.d || String(a.title||a.t).localeCompare(b.title||b.t,'ko')
    ).filter(n=>!duplicate(seen,n.title||n.t)).slice(0,limit);
  }
  return {localize,canonical,transferStage,classify,select,blocked,football,headline,duplicate,validLink,section,nationalQuery};
});
