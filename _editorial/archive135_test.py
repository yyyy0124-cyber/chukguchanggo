"""Read-only archive checks. Run from the repository root."""
from copy import deepcopy
import unittest
from unittest.mock import patch

import archive135 as archive

MID='98765'
DAY='2026-10-14'
TEAM='9773'
PLAYER={'id':'striker','checked':DAY,'name':'선수','club':'포르투','league':'포르투갈 1부','games':[]}
ENTRY=[DAY+'T03:30','2026/2027',TEAM,'123','원정 팀','포르투갈 1부',True,2,1,'선발',78,1,0,7.2]
LEDGER={'id':'2323','team':TEAM,'annual':False,'clubs':{TEAM:'포르투'},
        'season':'2026/2027','day':DAY,'games':{MID:ENTRY}}
PLAYER['season']=LEDGER['season']
REPORT={'id':MID,'date':DAY,'score':'2–1','status':'선발','opponent':'원정 팀',
        'competition':'프리메이라리가','stats':{'minutes':78,'rating':7.2,'goals':1,'assists':0},
        'summary':'선발로 출전해 한 골을 넣었다.', 'source':'https://www.fcporto.pt/en/result'}
FEED={'t':DAY+'T03:30','a':TEAM,'b':'123','c':'x1','state':'post','source':'FotMob',
      'u':'/matches/porto-vs-away/ab#'+MID,'score':[2,1],'names':['포르투','원정 팀'],
      'complete':True,'league':'프리메이라리가','kr':[[0,'2323','선수','포르투','striker','선발']],
      'stats':[[0,'2323','선수',7.2,78,85,3,54,1,0,0.72,6,17,20,2,1]]}


def update(reports=(),prior=None,ledger=LEDGER,feed=None,**options):
    return archive.enrich(dict(PLAYER,games=list(reports)),ledger,deepcopy(prior),
                          feed or {},[],**options)


class ArchiveTests(unittest.TestCase):
    def test_history_day_link_requires_usable_matching_archive(self):
        from routes135 import for_player
        entry=dict(FEED,events=[],out=[])
        original=update(feed={MID:entry})
        self.assertEqual(for_player(original,{})['games'][0]['href'],'/match/?day='+MID)
        for change in (dict(complete=False),dict(u='/matches/one#2'),dict(b='456'),
                       dict(t=DAY+'T04:30'),dict(score=[5,0]),dict(out=None),dict(l=[[],[]])):
            with self.subTest(change=change):
                updated=update(prior=original,feed={MID:dict(entry,**change)})
                self.assertNotIn('href',for_player(updated,{})['games'][0])
        self.assertNotIn('href',for_player(update(prior=original),{})['games'][0])

    def test_reports_and_history_survive_retention_window(self):
        original=update([REPORT],feed={MID:FEED})
        saved=update(prior=original,ledger=dict(LEDGER,games={}))
        self.assertEqual(saved,original)
        rolled=update(prior=saved)
        game=rolled['games'][0]
        self.assertEqual((game['stats']['shots'],game['stats']['xg']),(3,0.72))
        self.assertEqual(game['summary'],REPORT['summary'])
        self.assertEqual(game['source'],REPORT['source'])
        self.assertEqual(game['statsSource'],'https://www.fotmob.com'+FEED['u'])

    def test_non_appearance_correction_drops_stats_without_restoring_older_provider_copy(self):
        previous=update([REPORT])
        new=dict(REPORT,status='명단 제외',stats={},summary='')
        corrected=update([new],previous)
        row=corrected['games'][0]
        self.assertEqual(row['status'],'명단 제외')
        self.assertNotIn('summary',row)
        self.assertEqual(row['stats'],{})
        self.assertIsNone(row['statsSource'])
        again=update(prior=corrected)
        self.assertEqual(again,corrected)
        self.assertEqual(update([REPORT],again)['games'][0]['status'],'선발')

    def test_goal_can_be_corrected_to_assist_without_erasing_unknown_fields(self):
        prior=update([REPORT],feed={MID:FEED})
        revised=dict(REPORT,stats={'minutes':80,'goals':0,'assists':1,'rating':None},summary='')
        row=update([revised],prior)['games'][0]
        self.assertEqual([row['stats'][k] for k in ('minutes','goals','assists','rating','shots')],[80,0,1,7.2,3])
        self.assertNotIn('summary',row)

    def test_stable_id_with_date_only_source(self):
        note=dict(REPORT,id=DAY)
        prev=update([note],ledger=dict(LEDGER,games={}))
        self.assertEqual(prev['games'][0]['id'],DAY)
        now=update([note],prev)
        self.assertEqual(len(now['games']),1)
        self.assertEqual(now['games'][0]['aliases'],[DAY])
        self.assertEqual(now['games'][0]['id'],MID)
        self.assertEqual(update([note],now),now)

    def test_date_is_not_identity(self):
        other=[*ENTRY[:3],'111','다른 상대',*ENTRY[5:]]
        p=update(ledger=dict(LEDGER,games={MID:ENTRY,'888':other}))
        self.assertEqual({g['id'] for g in p['games']},{MID,'888'})
        with self.assertRaises(ValueError):
            update(prior=p,ledger=dict(LEDGER,games={MID:other}))

    def test_transfers_do_not_reassign_history(self):
        old=update([REPORT])
        person=dict(PLAYER,club='새 구단',games=[REPORT])
        p=archive.enrich(person,LEDGER,old,{},[],registered=('2323','867280'))
        self.assertEqual((p['club'],p['team'],p['season']),('새 구단','867280','2026'))
        row=p['games'][0]
        self.assertEqual((row['club'],row['team'],row['season']),('포르투',TEAM,'2026/2027'))

    def test_disallow_registration_swap_or_stale_data(self):
        prior=update()
        with self.assertRaises(ValueError):
            update(prior=prior,registered=('999',TEAM))
        with self.assertRaises(ValueError):
            update(prior=prior,ledger=dict(LEDGER,day='2026-01-01'))

    def test_only_confirmed_club_results_with_matching_evidence(self):
        empty=dict(LEDGER,games={})
        for change in [{'id':'wrong'}, {'status':'예정'}, {'fastSource':True}, {'complete':False},
                        {'competition':'국가대표 친선전'}, {'score':'0–0'}, {'state':'in'},
                        {'source':'https://www.fotmob.com/match/12345'}, {'source':'javascript:alert(1)'}]:
            with self.subTest(change=change):
                self.assertFalse(update([dict(REPORT,**change)],ledger=empty)['games'])
        for change in [{'source':'other'}, {'u':'/matches/foo#12345'}, {'a':'231'},
                       {'kr':[[0,'33','선수','포르투','striker','선발']]}, {'complete':False}, {'state':'in'}]:
            self.assertFalse(update(ledger=empty,feed={MID:dict(FEED,**change)})['games'])

    def test_stale_match_details_cannot_override_corrected_ledger(self):
        row=update(feed={MID:dict(FEED,score=[1,1])})['games'][0]
        self.assertEqual(row['score'],'2–1')
        self.assertNotIn('shots',row['stats'])

    def test_latest_five_and_roundup_have_archive_destinations(self):
        # Never touch production files during a test. Feed the output of one
        # build into the next and require byte-for-byte reproducibility.
        original=archive.read
        with patch.object(archive,'write') as write:
            one=archive.build()
            first=write.call_args.args[1]
            with patch.object(archive,'read',side_effect=lambda k:deepcopy(one) if k==archive.OUT else original(k)):
                archive.build()
            self.assertEqual(first,write.call_args.args[1])
        players={p['id']:p for p in one['players']}
        source=archive.read('records/roundups/appearances.json')
        for recent in archive.read('records/reports127.json')['players']:
            key=recent['id']
            games=players[key]['games']
            ids={v for g in games for v in [g['id'],*g.get('aliases',[])]}
            self.assertEqual(len(games),len({g['id'] for g in games}))
            self.assertTrue({g['id'] for g in recent['games']}.issubset(ids),key)
            self.assertTrue({g['match'] for g in source.get(key,[])}.issubset(ids),key)
            for r in games:
                if r['status'] not in archive.ACTIVE:
                    self.assertEqual(r['stats'],{})
                self.assertEqual(archive.evidence(r['source'],r['id']),r['source'])


if __name__=='__main__':
    unittest.main()
