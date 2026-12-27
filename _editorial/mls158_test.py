"""MLS Sprint Season rollover and schedules, without network calls."""
import copy
import datetime as dt
import unittest
from unittest.mock import patch
import club_calendar
import season47
import update_leagues as ul


def sprint():
    groups, games = [], []
    for name, members in ul.MLS_CONFERENCES.items():
        ids = sorted(members)
        rows = [dict(id=k, name=k, played=0, pts=0, wins=0, losses=0, draws=0, goalConDiff=0) for k in ids]
        groups.append(dict(leagueName=name+' Conference', table={'all': rows}))
        for i, home in enumerate(ids):
            for j in range(1, 8):
                key = str(len(games)+1)
                games.append(dict(id=key, home=dict(id=home), away=dict(id=ids[(i+j)%15]),
                                  status=dict(utcTime='2027-02-20T01:00:00Z'),
                                  pageUrl='/matches/home-vs-away/abcdef#'+key))
    return dict(details=dict(id=130, selectedSeason='2027', latestSeason='2027'),
                table=[dict(data=dict(tables=groups))], fixtures=dict(allMatches=games))


class Sprint(unittest.TestCase):
    def setUp(self):
        self.data = sprint()
        self.games = self.data['fixtures']['allMatches']
        self.rows = self.data['table'][0]['data']['tables'][0]['table']['all']

    def test_rollover(self):
        with patch.object(ul, 'page', return_value=self.data):
            new = ul.competition(130)
        old = copy.deepcopy(new)
        old['groups'][0][1][0][1] = 34
        with self.assertRaises(ValueError):
            ul.validate_transition(130, old, new)
        old['season'] = '2026'
        ul.validate_transition(130, old, new)
        with self.assertRaises(ValueError):
            ul.validate_transition(130, new, old)
        self.assertEqual(new['games'][0][0], '2027-02-20T10:00')
        self.assertEqual(new['games'][0][4], 'regular')
        cal, leaders = season47.league('130', new['teams'], lambda *_: self.data, None, old)
        self.assertEqual(len(cal['games']), 210)
        self.assertEqual(leaders['season'], '2027')
        self.assertEqual(leaders['boards'], [[] for _ in season47.METRICS])

    def test_reject_invalid_source(self):
        for obj,key,value in [(self.data['details'],'selectedSeason','2026'),
                              (self.data['details'],'latestSeason','2027/2028'),
                              (self.games[0],'id','2'),
                              (self.games[0]['status'],'utcTime','2026-02-20T01:00:00Z'),
                              (self.games[0]['away'],'id',self.games[1]['away']['id']),
                              (self.rows[0],'pts',3), (self.rows[0],'id','999999')]:
            with self.subTest(key=key), patch.dict(obj,{key:value}), self.assertRaises(ValueError):
                ul.validate_mls(self.data)
        self.games.pop()
        with self.assertRaises(ValueError):
            ul.validate_mls(self.data)

    def test_results_must_agree_with_table(self):
        self.games[0]['status'].update(finished=True, scoreStr='2 - 1')
        with self.assertRaises(ValueError):
            ul.validate_mls(self.data)
        self.rows[0].update(played=1, wins=1, pts=3, goalConDiff=1)
        self.rows[1].update(played=1, losses=1, goalConDiff=-1)
        ul.validate_mls(self.data)

    def test_replace_player_placeholder_only_when_fixture_matches(self):
        now = dt.datetime(2026,12,27,tzinfo=ul.KST)
        t = '2027-02-22T09:00'
        old = [t,'867280','','MLS','','LAFC vs 샌디에이고 FC','/match/?player=son-heung-min',0,'20261226T000000Z']
        fixture = [t,'867280','1701119','130','','LAFC vs 샌디에이고','/match/?fixture=6709051']
        other = old.copy()
        other[5] = 'LAFC vs 시애틀'
        events, _ = club_calendar.reconcile({'6709051':fixture}, {'events':{'p1':old,'p2':other}}, now)
        self.assertEqual(set(events), {'6709051','p2'})
        self.assertEqual(events['p2'][4], 'pending')


if __name__=='__main__':
    unittest.main()
