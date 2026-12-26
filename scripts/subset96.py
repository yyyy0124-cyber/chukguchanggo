"""Run from the checkout with fonttools[woff]. The original stays unchanged."""
from pathlib import Path
import json, sys
from fontTools import subset
from fontTools.ttLib import TTFont

assets=Path("assets")
font=TTFont(assets/"PretendardVariable.woff2",recalcTimestamp=False)
chars=set()
for cp in font.getBestCmap():
    if cp<0x300 or 0x2000<=cp<=0x206f or 0x3000<=cp<=0x318f or 0xff00<=cp<=0xffef:
        chars.add(cp)
    elif 0xac00<=cp<=0xd7a3 and len(chr(cp).encode("euc_kr",errors="ignore"))==2:
        chars.add(cp)
chars.update(map(ord,'₩€★☆→←↑↓↗●○✓⚽'))
# The first screen uses a small preload. Preserve its original alphabet and
# include every current overseas player and club, even outside KS X 1001.
home='--home' in sys.argv
if home:
    chars=set(TTFont(assets/'Changgo-home101.woff2').getBestCmap())
    chars.update(map(ord,'각감교급길께녹논디때뛸랙렉뢰변쁜섬셰슛슨온왼웰읽있잡잭질집쪽찰찼천킬톱편함합햄향환'))
for source in ('players/overseas.json','players/atlas/pool.json'):
    for row in json.loads(Path(source).read_text('utf8'))['players']:
        if 'atlas' in source and not row.get('kr'):
            continue
        for field in ('name','club','league'):
            chars.update(map(ord,row[field] or ''))
# Defer the rest of the navigation and below-the-fold copy. Loading the
# 500 KB global file for one missing syllable would undo the smaller preload.
extra='--extra' in sys.argv
if extra:
    chars=set(map(ord,'곧림짐탭돼얀홋힐갔같검겼곳귀균금깊꺾꾸꿉뀌난남났넣녀누눌눠닉닌닥닫당델된됩둘따떤떻뛴랐래랫량러런려련렸례롬류률릅릭립링막맞맥맷먼몹못뭘뮤뮬및받밸벌법벽북붉붙빠살색션셨속숫슬슴신싣싶쏟쓰쓴씩안았액앱없엇었엘역열올옮운율음응잔잘좋좌줍즉즐참책청첼쳤초층칙캉켓켜큐킨택탯튼틸팔팬폰품풋필항핵했허험협홉활횟빅춘퉁흡밤캐딩멀져'))
opts=subset.Options()
opts.name_IDs=['*']
opts.name_languages=['*']
sub=subset.Subsetter(options=opts)
sub.populate(unicodes=chars)
sub.subset(font)
# Use a distinct family and PostScript name for the OFL subset.
for rec in font['name'].names:
    if rec.nameID in (1,3,4,6,16,18,21,25) or rec.nameID>=256:
        name=rec.toUnicode().replace("Pretendard","Changgo").replace("프리텐다드","창고")
        rec.string=name.encode(rec.getEncoding())
out=assets/('Changgo-home101.woff2' if home else 'Changgo-96.woff2')
if extra:out=assets/"Changgo-extra132.woff2"
font.flavor="woff2"
font.save(out)
check=TTFont(out)
sample='검색팬첼곧림짐' if extra else '축구창고 경기 이한범 클럽 브뤼헤 0123456789'
assert 'fvar' in check and all(ord(c) in check.getBestCmap() for c in sample)
print(len(check.getBestCmap()),"characters,",out.stat().st_size,"bytes")
