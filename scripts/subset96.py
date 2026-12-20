"""Run from the checkout with fonttools[woff]. The original stays unchanged."""
from pathlib import Path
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
out=assets/"Changgo-96.woff2"
font.flavor="woff2"
font.save(out)
check=TTFont(out)
assert 'fvar' in check and all(ord(c) in check.getBestCmap() for c in '축구창고 경기 중계 0123456789')
print(len(check.getBestCmap()),"characters,",out.stat().st_size,"bytes")
