"""Check the actual committed files of a generated batch, including directory adds."""
from io import BytesIO
import json
import re
import subprocess
import sys

PLAYER = r'players/(?:[a-z0-9-]+|atlas/\d+)/index\.html'
CALENDAR = r'teams/data41/subscriptions/(?:(?:index|home|players165)\.json|\d+\.ics)'
SCORES = (
    r'pulse/(?:lineups|quality41|history/absences94|live146/\d{2})\.json',
    r'players/(?:overseas|atlas/pool)\.json',PLAYER,
)
OUTPUTS = {
    'news': (r'news/(?:wire|feed34|blog|youtube)\.json', r'sitemap\.xml',
             r'videos/(?:long|shorts|(?:v_|[a-zA-Z0-9-])[a-zA-Z0-9_-]{10})/index\.html'),
    'broadcast': (r'watch/listings\.json',),
    'backup': SCORES,
    'standby': SCORES,
    'matches': (*SCORES, CALENDAR, r'pulse/history/\d+\.json', r'players/coverage\.json',
                r'_editorial/(?:korean_ids|recovery166)\.json'),
    'clubs': (
        CALENDAR, r'pulse/(?:state\.js|cups\.json)', r'_editorial/reconcile163\.json',
        r'teams/data41/(?:(?:eng|esp|fra|ger|ita|kor)\.1|kor\.2|other|domestic|overseas166)\.json',
        r'teams/data41/(?:cup-reports|players75)/(?:\d+|retry)\.json',
        r'teams/data41/season47/(?:calendar|careers|form99|leaders|ledger106|weekly)\.json',
        r'teams/data41/season47/archive/(?:index|\d+-\d{4}(?:-\d{4})?)\.json',
    ),
    'records': (
        PLAYER, r'sitemap\.xml', r'_editorial/details161\.json',
        r'records/(?:archive|archive135|duels104|finder105|history139|international139|links103|lookup104|'
        r'rematches140|report-links127|reports127|routes104|season135|seasons103)\.json',
        r'records/analysis102/(?:clubs|players)\.json', r'records/players/[a-z0-9-]+/games135\.json',
        r'records/roundups/(?:appearances|articles140)\.json',
        r'records/(?:(?:schedule|appearances|players|duels)/[a-z0-9-]+/|matches/\d+/|'
        r'roundups/(?:(?:month/\d{4}-\d\d|week/\d{4}-\d\d-\d\d)/)?)?index\.html',
    ),
}


def validate(path,raw):
    if not raw.strip():
        raise ValueError('Empty collection output: '+path)
    if path.endswith('.json'):
        data=json.loads(raw)
        if not isinstance(data,(dict,list)):
            raise ValueError('Missing collection data: '+path)
    elif path.endswith('.ics'):
        lines=raw.splitlines()
        if (lines[0]!=b'BEGIN:VCALENDAR' or lines[-1]!=b'END:VCALENDAR'
                or lines.count(b'BEGIN:VEVENT')!=lines.count(b'END:VEVENT')):
            raise ValueError('Incomplete calendar: '+path)
    elif path.endswith('.html') and not raw.rstrip().lower().endswith(b'</html>'):
        raise ValueError('Incomplete page: '+path)
    elif path=='sitemap.xml' and not raw.rstrip().endswith(b'</urlset>'):
        raise ValueError('Incomplete sitemap')


def check(group):
    allowed=re.compile('|'.join(OUTPUTS[group]),re.ASCII)
    diff=subprocess.check_output(['git','diff','--raw','-z','--no-abbrev','--no-renames','HEAD^','HEAD','--'])
    if not diff:
        raise ValueError('Empty collection commit')
    fields=iter(diff.rstrip(b'\0').split(b'\0'))
    blobs=[]
    for change in fields:
        path=next(fields).decode()
        _,mode,_,oid,status=change.split()
        if status not in (b'A',b'M') or mode!=b'100644' or not allowed.fullmatch(path):
            raise ValueError('Unexpected collection output: '+repr(path))
        blobs.append((oid,path))
    # Check the blobs that will be pushed, not files a later job may have changed.
    batch=BytesIO(subprocess.check_output(['git','cat-file','--batch'],input=b''.join(k+b'\n' for k,_ in blobs)))
    for oid,path in blobs:
        key,kind,size=batch.readline().split()
        if key!=oid or kind!=b'blob':
            raise ValueError('Invalid collection object')
        validate(path,batch.read(int(size)))
        if batch.read(1)!=b'\n':
            raise ValueError('Truncated batch')


if __name__=='__main__':
    check(sys.argv[1])
