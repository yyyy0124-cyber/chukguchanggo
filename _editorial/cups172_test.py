"""Offline checks for reviewed cup appearances and incomplete provider totals."""
from copy import deepcopy
import unittest

import archive135
import cups172 as cups
from routes135 import season_row


def ledger(pid,team):
    return dict(id=pid,team=team,season=cups.SEASON,annual=False,clubs={team:'구단'},
                games={},day='2026-12-27')


class CupSheets(unittest.TestCase):
    def test_minutes_roles_scores_and_repeated_refresh(self):
        people={pid:ledger(pid,club) for pid,club in [
            ('1107251','10011'),('1149438','10011'),('623698','9773'),('1988738','8687')]}
        forms={'623698':dict(id='623698',team='9773',games=[
            dict(date='2026-11-21',source='https://www.fotmob.com/match/6506251',status='벤치',score='1–1'),
            dict(date='2026-11-21',source='https://www.fotmob.com/match/1234',status='벤치',score='1–1')])}
        cups.apply(people,forms)
        snapshot=deepcopy((people,forms))
        cups.apply(people,forms)
        self.assertEqual((people,forms),snapshot)
        lee=people['1107251']['games']
        self.assertEqual([g[10] for g in lee.values()],[90,76,120])
        self.assertEqual(lee['6171132'][7:13],[1,1,'선발',120,0,0])
        self.assertEqual(people['1149438']['games']['6171132'][9:11],['벤치',0])
        self.assertEqual(people['623698']['games']['6506251'][9:13],['교체',65,0,0])
        p=dict(id='hwang-in-beom',name='황인범',club='FC 포르투',league='프리메이라리가',
               checked='2026-12-27',games=[])
        game,=archive135.enrich(p,people['623698'],None,{},[])['games']
        self.assertIn('승부차기에서 3–1',game['summary'])
        self.assertEqual(game['score'],'1–1')
        self.assertEqual([g['status'] for g in forms['623698']['games']],['교체','벤치'])
        self.assertEqual(people['1988738']['games'],{})

    def test_team_result_and_date_guards(self):
        row=ledger('1107251','10011')
        row['day']='2026-08-01'
        wrong=ledger('1107251','9773')
        cups.apply({'lee':row,'other':wrong},{})
        self.assertEqual(list(row['games']),['5845881'])
        self.assertFalse(wrong['games'])
        row['games']['5845881'][7]=4
        with self.assertRaises(ValueError):cups.apply({'lee':row},{})

    def test_federation_only_game_gets_no_fake_provider_link(self):
        p=dict(id='kim-ye-geon',name='김예건',club='츠르베나 즈베즈다',league='세르비아 1부',
               checked='2026-12-27',games=[])
        data=ledger('1988738','8687')
        first=archive135.enrich(p,data,None,{},[])
        g,=first['games']
        self.assertEqual(g['id'],'2026-10-29')
        self.assertIsNone(g['href'])
        self.assertIn('fss.rs/',g['source'])
        self.assertEqual(season_row(g)[6:13],[False,5,1,'선발',90,0,0])
        data['games']['123456']=season_row(g)
        data['games']['123456'][4]='Jedinstvo Ub'
        merged=archive135.enrich(p,data,first,{},[])
        item,=merged['games']
        self.assertEqual(item['id'],'123456')
        self.assertEqual(item['aliases'],['2026-10-29'])
        self.assertIn('fss.rs/',item['source'])

    def test_assists_never_added_twice_or_carried_to_next_round(self):
        league=dict(leagueId=61,appearances='10',goals='1',assists='1')
        cup=dict(leagueId=186,tournamentId=48771,appearances='2',goals='0',assists=None)
        row=dict(teamId=9773,seasonName=cups.SEASON,appearances='12',goals='1',assists='1',
                 tournamentStats=[league,cup])
        fixed=cups.season_entry('623698',row)
        self.assertEqual(fixed['assists'],'3')
        self.assertEqual(fixed['tournamentStats'][1]['assists'],'2')
        self.assertIsNone(cup['assists'])
        self.assertEqual(cups.season_entry('623698',fixed),fixed)
        for change in [dict(assists='3'),dict(teamId=1),dict(seasonName='2027/2028'),
                       dict(tournamentStats=[league,dict(cup,assists='0')]),
                       dict(appearances='13',tournamentStats=[league,dict(cup,appearances='3')])]:
            changed=dict(row,**change)
            self.assertEqual(cups.season_entry('623698',changed),changed)


if __name__=='__main__':unittest.main()
