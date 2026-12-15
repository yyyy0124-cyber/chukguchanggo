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
  function blocked(article) {
    if(bait(article.title||article.t))return true;
    const text = [article.title||article.t,article.category,article.tag,article.summary]
      .join(' ').normalize('NFKC').replace(/[\s\u200b-\u200f\ufeff·‐‑–—-]/g,'');
    return /토토티비|비치발리볼|한국배구연맹|정관장레드|우리카드한성정|프로야구|메이저리그야구|MLB리그|메이저리거|홈런|선발투수|마운드|3점슛|덩크슛|NBA리그|프로당구|배드민턴|아이스하키|핸드볼리그|테니스대회|격투기|UFC대회|배구|브이리그|V리그|KOVO|FIVB|volleyball|VNL대회|세트스코어|세트포인트|서브에이스|블로킹|아웃사이드히터|아포짓|미들블로커|풀세트|김연경|허수봉|모마바소코|빅스톰|우리카드우리WON|도로공사하이패스|스파이크서브|세터진|서브득점|흥국생명|현대캐피탈|페퍼저축은행|OK저축은행|OK금융그룹|KB손해보험|대한항공점보스|한국전력빅스톰|정관장레드스파크스|GS칼텍스|IBK기업은행|현대건설힐스테이트|핑크스파이더스|야구|농구|골프|프로농구|KBO리그|WKBL|프로테니스/i.test(text)
      || /\/(?:volley(?:ball)?|baseball|basketball|kovo|v-league)(?:[/?#.]|$)/i.test(article.url||article.l||article.href||article.link||'');
  }
  function football(article) {
    if (blocked(article)) return false;
    const title = String(article.title||article.t||'').normalize('NFKC').replace(/ - [^-]+$/,'');
    return foreignTopic.test(title.replace(/월드컵|world cup|메시지|허리케인/gi,"")) || /축구|K\s?리그|J\s?리그|프리메라리가|챔스|유로파리그|FC서울|울산HD|득점왕.*골|골키퍼|멀티골|해트트릭|프리킥|페널티킥|결승골|동점골|선제골|이적료.*유로|손흥민|이강인|오현규|황희찬|음바페|홀란드|비니시우스|벨링엄|살라흐|해리\s?케인|아스널|맨체스터|리버풀|바이에른|도르트문트|인터밀란|유벤투스|AC밀란|나폴리|아틀레티코|브라이턴|뉴캐슬|프리미어리그|soccer|football|premier league|bundesliga|laliga/i.test(title);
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
    const national = /(?:대한민국|한국|韓|여자|남자|올림픽|연령별|축구)\s*(?:여자|남자)?\s*(?:축구)?\s*(?:국가)?대표팀|태극(?:전사|낭자)|축구\s*국가대표|KFA\b|월드컵.*한국|한국.*월드컵|모레노호|신상우호/i.test(title) &&
      !/(?:일본|영국|프랑스|독일|브라질|아르헨티나|포르투갈|스페인|잉글랜드|중국|미국)\s*(?:여자|남자)?\s*축구\s*(?:국가)?대표팀/.test(title.replace(/(?:한국|대한민국).*?대표팀/g,''))
    // Korean national-team news has a domestic origin and a separate menu.
    return {korean, domestic, intl:intl&&!national, transfer, national};
  }
  function select(articles, filter, limit = 4) {
    const seen=new Set();
    const rows = articles.filter(n=>!blocked(n)).map(article => ({...article, topics:classify(article)}));
    return rows.filter(n => filter === 'all' || (n.topics[filter] === true && !(filter === 'domestic' && n.topics.national))).sort((a,b) =>
      (filter === 'all' ? Number(b.topics.korean)-Number(a.topics.korean) : 0) || b.d-a.d || a.title.localeCompare(b.title,'ko')
    ).filter(n=>!duplicate(seen,n.title||n.t)).slice(0,limit);
  }
  return {classify,select,blocked,football,headline,duplicate};
});
