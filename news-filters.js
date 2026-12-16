/* Shared, deterministic topic rules for live feeds and the daily archive. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SGNewsFilters = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const players = /손흥민|이강인|김민재|황희찬|황인범|이재성|양현준|양민혁|이한범|배준호|백승호|오현규|조규성|지동원|박지성|기성용|이청용|정우영|홍현석|엄지성|김민수|김예건|옌스(?:\s*카스트로프)?|카스트로프|김지수|권혁규|설영우|이영준|이현주|정상빈|권창훈|황의조|조현우|김영권|손준호|문선민|권경원|송민규|이승우|김진수|지소연|이금민|조소현|코리안\s?리거|한국\s?선수|한국\s?축구\s?레전드|\b(?:son heung[ -]?min|heung[ -]?min son|lee kang[ -]?in|kang[ -]?in lee|kim min[ -]?jae|min[ -]?jae kim|hwang hee[ -]?chan|lee jae[ -]?sung|hwang in[ -]?beom|oh hyeon[ -]?gyu)\b/i;
  const domesticTopic = /K\s?리그|K[ -]?League|대한축구협회|한국프로축구연맹|한국\s?축구|韓\s?축구|한국\s?(?:축구\s?)?(?:대표팀|국가대표)|대한민국\s?(?:축구\s?)?(?:대표팀|국가대표)|태극전사|홍명보|KFA\b|코리아컵|전북\s?현대|울산\s?(?:HD|현대)|FC\s?서울|서울\s?이랜드|수원\s?(?:삼성|FC)|포항\s?스틸러스|대전\s?(?:하나|시티즌)|강원\s?FC|대구\s?FC|인천\s?유나이티드|제주\s?(?:SK|유나이티드)|광주\s?FC|김천\s?상무|부천\s?FC|용인\s?FC|성남\s?FC|안양\s?FC|FC\s?안양|부산\s?아이파크|김포\s?FC|천안\s?시티|충남\s?아산|충북\s?청주|경남\s?FC|전남\s?드래곤즈|화성\s?FC|안산\s?그리너스|K3리그|K4리그|WK리그/i;
  const foreignTopic = /해외\s?축구|유럽\s?축구|EPL\b|프리미어\s?리그|라리가|분데스리가|세리에\s?A|리그\s?1|챔피언스\s?리그|유로파|UEFA|MLS\b|LAFC\b|발롱도르|월드컵|토트넘|맨유|맨시티|맨체스터|아스널|아스톤\s?빌라|애스턴\s?빌라|리버풀|첼시|뉴캐슬|에버턴|본머스|브렌트퍼드|레알\s?마드리드|바르셀로나|아틀레티코|ATM\b|PSG\b|파리\s?생제르맹|바이에른|뮌헨|셀틱|마인츠|모나코|유벤투스|인터\s?밀란|AC\s?밀란|알\s?(?:나스르|힐랄|이티하드|카디시야)|케인|호날두|메시|음바페|홀란|발로군|USMNT|premier league|la\s?liga|bundesliga|serie a|ligue 1|champions league|world cup|tottenham|arsenal|chelsea|liverpool|manchester|real madrid|barcelona|bayern|celtic|messi|ronaldo|mbapp[eé]|haaland|\bkane\b/i;
  const deal = /이적|영입|임대|재계약|계약\s?(?:연장|해지|만료|체결)|자유계약|FA\s?(?:선수|신분|영입)|방출|transfer|sign(?:s|ed|ing)\b|loan|contract (?:extension|renewal|termination)/i;
  const retrospective = /이적\s?당시|회상|재조명|되돌아|돌이켜|이적료.*(?:역대|순위|위엄)|역대.*이적료|이적생.*(?:가성비|평가)/i;
  const activeDeal = /영입\s?(?:확정|완료|발표)|이적\s?(?:확정|합의|임박|협상)|완전\s?이적|임대\s?이적|재계약\s?(?:체결|합의|발표)|계약\s?연장|이적설|영입설/i;
  const commercial = /스폰서|스폰서십|후원\s?계약|중계권|파트너십|공식\s?파트너|광고\s?계약|용품\s?계약|유니폼\s?계약/i;
  const staff = /감독|코치|사령탑|선임|경질/i;
  // Ignore publisher suffixes, editorial prefixes and punctuation, but keep score changes.
  function headline(title) {
    return String(title||'').normalize('NFKC').toLowerCase()
      .replace(/^(?:\s*[\[【](?:속보|종합\d*보?|단독|공식|오피셜|영상|포토|현장|해외축구|스포츠|사진|인터뷰)[\]】])+/gi,'')
      .replace(/\s+[-|｜]\s+[^|]{1,20}$/,'').replace(/([0-9]+)\s*[–\-:]\s*(?=\d)/g,'$1:')
      .replace(/[^\p{Letter}\p{Number}:]+/gu,'')
  }
  function duplicate(seen,title){
    const key=headline(title)
    if(!key||seen.has(key))return true
    seen.add(key);return false
  }
  function bait(title){
    const t=String(title||'').normalize('NFKC').replace(/\s/g,'')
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
    if(competitions.test(title)||sides.test(title)||play.test(title))return true;
    if(koreaTeam(title)&&/소집|발탁|명단|차출|승선|A매치|모레노호|신상우호|아시안컵|친선전|월드컵|평가전|감독|선발|골|U[- ]?\d{2}|football|soccer|world cup/i.test(title))return true;
    const subject=title.replace(/메시지|허리케인|리그\s*1|월드컵|world cup|챔피언스\s*리그|champions league/gi,'');
    if(context.test(title)&&(players.test(subject.replace(/한국\s?선수/g,''))||foreignTopic.test(subject)))return true;
    // Only an explicit football section can disambiguate a generic match headline.
    const url=articleURL(article).split(/[?#]/)[0];
    return context.test(title)&&/\/(?:football|soccer|futbol|calcio|kfootball|wfootball)\//i.test(url);
  }
  function classify(article) {
    if (blocked(article)) return {korean:false, domestic:false, intl:false, transfer:false, national:false};
    const title = String(article.title || article.t || '').normalize('NFKC');
    const summary = String(article.summary || '').normalize('NFKC');
    // A player's friend/replacement is not necessarily a Korean player.
    const subject = title.replace(/[가-힣]{3}\s*(?:의\s*)?(?:절친|동료|대체자|후계자|후임)/g,'');
    const korean = players.test(subject);
    // "한국 축구 역대 최고 이적료" describes nationality, not a domestic competition.
    const domesticTitle = title.replace(/(?:한국|韓)\s?축구(?!\s?(?:대표팀|국가대표))/g,'');
    const f = foreignTopic.test(title);
    const d = domesticTopic.test(domesticTitle) || (!f && /(?:한국|韓)\s?축구/.test(title));
    // Publisher names and membership of a mixed sports feed are not topic evidence.
    const hint = String(article.category || article.tag || '');
    const domestic = d || (!f && (domesticTopic.test(summary) || /^(domestic|국내축구|K리그[12]?)$/.test(hint)));
    const intl = (!d && f) || (!domestic && (foreignTopic.test(summary) || /^(intl|해외축구|유럽축구|EPL)$/.test(hint)));
    const transfer = deal.test(title) && !commercial.test(title) && (!staff.test(title) || /선수.*(?:영입|이적|임대)/.test(title)) && (!retrospective.test(title) || activeDeal.test(title));
    const national = koreaTeam(title)&&football(article)
    // Korean national-team news has a domestic origin and a separate menu.
    return {korean, domestic, intl:intl&&!national, transfer, national};
  }
  function section(type,tags){
    if(tags.national)return 'national'
    if(type!=='national')return type
    return ['korean','domestic','intl','transfer'].find(k=>tags[k])||'intl'
  }
  function select(articles, filter, limit = 4) {
    const seen=new Set();
    const rows = articles.filter(football).map(article => ({...article, topics:classify(article)}));
    return rows.filter(n => filter === 'all' || (n.topics[filter] === true && !(filter === 'domestic' && n.topics.national))).sort((a,b) =>
      (filter === 'all' ? Number(b.topics.korean)-Number(a.topics.korean) : 0) || b.d-a.d || String(a.title||a.t).localeCompare(b.title||b.t,'ko')
    ).filter(n=>!duplicate(seen,n.title||n.t)).slice(0,limit);
  }
  return {classify,select,blocked,football,headline,duplicate,validLink,section,nationalQuery};
});
