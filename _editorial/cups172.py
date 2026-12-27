"""Cup team sheets missing from player feeds. Dates and kickoffs are KST.

Scores are from the player's side, before shootouts. A federation ID is
evidence, never a substitute for a provider match ID.
"""
from typing import NamedTuple

class Sheet(NamedTuple):
    mid: str
    time: str
    team: str
    opponent_id: str
    opponent: str
    cup: str
    home: bool
    score: tuple
    roles: dict
    source: str
    summary: str = ''

SEASON='2026/2027'
OFB='https://vereine.oefb.at/FK_Austria_Wien/Spielbericht/?'
SHEETS=(
    Sheet('5845881','2026-07-27T01:00','10011','4664','비너 SC','오스트리아컵 1라운드',False,(5,0),
          {'1107251':('선발',90),'1149438':('선발',90)},
          OFB+'Wiener-Sport-Club-vs-FK-Austria-Wien&:s=4072744'),
    # The federation lists Schablas replacing Lee in minute 76 (club report 77).
    Sheet('5980408','2026-09-06T00:30','10011','601761','트라이스키르헨','오스트리아컵 2라운드',False,(6,0),
          {'1107251':('선발',76),'1149438':('선발',90)},
          OFB+'FCM-Traiskirchen-vs-FK-Austria-Wien&:s=4167036'),
    Sheet('6171132','2026-10-28T02:00','10011','10056','하르트베르크','오스트리아컵 16강',True,(1,1),
          {'1107251':('선발',120),'1149438':('벤치',0)},
          OFB+'FK-Austria-Wien-vs-TSV-Egger-Glas-Hartberg&:s=4185029',
          '연장전까지 1–1로 맞섰다. 이태석은 승부차기를 성공시켰지만 아우스트리아 빈은 3–5로 져 16강에서 탈락했다.'),
    # All five goals: https://www.crvenazvezdafk.com/sr-latn/vesti/jedinstvo-ub---crvena-zvezda-1-5-0-2
    Sheet('2026-10-29','2026-10-29T03:00','8687','585084','예딘스트보 우브','세르비아컵 32강',False,(5,1),
          {'1988738':('선발',90)},'https://fss.rs/izvestaj-sa-utakmice/80573305/'),
    Sheet('6506251','2026-11-21T05:45','9773','2503','파레드스','포르투갈컵',True,(1,1),
          {'623698':('교체',120-55)},
          'https://centroderesultados-as-prd.azurewebsites.net/Match/GetMatchInformation?matchId=2719138',
          '황인범은 후반 10분 가브리엘 노바스 대신 들어가 연장전 끝까지 뛰었다. 포르투는 승부차기에서 3–1로 이겨 16강에 올랐다.'),
)

def reviewed(pid,clubs,day):
    for sheet in SHEETS:
        if pid in sheet.roles and sheet.team in clubs and sheet.time[:10]<=day:
            role,minutes=sheet.roles[pid]
            yield sheet,[sheet.time,SEASON,sheet.team,sheet.opponent_id,sheet.opponent,
                         sheet.cup,sheet.home,*sheet.score,role,minutes,0,0,None]

def apply(ledger,history):
    """Persist numbered fixtures and repair a rolling form row only on an exact match."""
    for key,p in ledger.items():
        for sheet,row in reviewed(p['id'],p['clubs'],p['day']):
            if not sheet.mid.isdigit():continue
            old=p['games'].get(sheet.mid)
            if old:
                if old[:4]!=row[:4] or old[6:9]!=row[6:9]:raise ValueError('Check cup fixture '+sheet.mid)
                row[13]=old[13]
            p['games'][sheet.mid]=row
            form=history.get(key,{})
            if (form.get('id'),form.get('team'))!=(p['id'],sheet.team):continue
            for game in form['games']:
                if (game.get('source')=='https://www.fotmob.com/match/'+sheet.mid and
                    game['date']==sheet.time[:10] and game['score']=='–'.join(map(str,sheet.score))):
                    game.update(key=sheet.mid,source=sheet.source,opponent=sheet.opponent,competition=sheet.cup,
                                status=row[9],minutes=row[10],goals=row[11],assists=row[12])

# (player, club, season) -> competition, tournament, goals, assists per fixture.
# Keep verified zeros separate from competitions with no usable assist data.
ASSISTS={
    # Hwang came on after Porto scored against Paredes. Leiria assists at 69' and 78'.
    # https://www.fcporto.pt/pt/noticias/20261217-pt-samu-tinha-a-chave-dos-quartos
    ('623698','9773',SEASON):('186','48771',0,{'6506251':0,'6739518':2}),
    # Lausanne, event 14815135: Lee to Krasniqi.
    # https://www.gcz.ch/news/artikel/1/gc-zuerich-scheidet-aus-dem-cup-aus/
    ('1238478','9956',SEASON):('164','45506',3,{'5960584':0,'6062261':0,'6461133':1}),
    # https://www.crvenazvezdafk.com/sr-latn/vesti/sloven---crvena-zvezda-2-3-0-2
    ('1988738','8687',SEASON):('183','-1',1,{'2026-10-29':0,'2026-12-02':0}),
}

def season_entry(pid,entry):
    """Fill only the reviewed cup while the season total omits its null column."""
    evidence=ASSISTS.get((str(pid),str(entry.get('teamId')),entry.get('seasonName')))
    if not evidence:return entry
    league,tournament,goals,assists=evidence
    parts=entry.get('tournamentStats') or []
    cups=[c for c in parts if str(c.get('leagueId'))==league and not c.get('isFriendly')]
    if len(cups)!=1:return entry
    cup=cups[0]
    if (str(cup.get('tournamentId'))!=tournament or str(cup.get('appearances'))!=str(len(assists))
            or str(cup.get('goals'))!=str(goals) or cup.get('assists') is not None):return entry
    for stat in ('appearances','goals'):
        values=[c.get(stat) for c in parts if not c.get('isFriendly')]
        if not all(str(v).isdigit() for v in values) or str(sum(map(int,values)))!=str(entry.get(stat)):
            return entry
    other=[c.get('assists') for c in parts if c is not cup and not c.get('isFriendly')]
    if not other or not all(str(n).isdigit() for n in other):return entry
    subtotal=sum(map(int,other))
    if str(entry.get('assists'))!=str(subtotal):return entry
    verified=sum(assists.values())
    return dict(entry,assists=str(subtotal+verified),tournamentStats=[
        dict(c,assists=str(verified)) if c is cup else c for c in parts])
