import json, unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch
from domestic import CUPS, parse, run

class CupTests(unittest.TestCase):
    def test_retired_cup_removed_without_refresh(self):
        self.assertEqual(set(CUPS),{132,133,138,209,141,9551})
        with TemporaryDirectory() as tmp:
            path=Path(tmp)/'domestic.json'
            current={str(k):dict(checked='9999-01-01',decisions={}) for k in CUPS}
            path.write_text(json.dumps({**current,'134':dict(games=[])}))
            source=Mock()
            with patch('domestic.OUT',path):run(source)
            source.assert_not_called()
            self.assertEqual(json.loads(path.read_text()),current)
        self.assertRaises(ValueError,parse,'134',{},{},{})

    def test_teams_and_results(self):
        game = dict(id=123,home=dict(id=9825,name='Arsenal'),away=dict(id=99,name='Visitors'),
                    status=dict(utcTime='2026-12-15T20:00:00Z',finished=True,scoreStr='2 - 1'))
        data = dict(details=dict(id=132,selectedSeason='2026/2027'),
                    fixtures=dict(allMatches=[game,dict(game,id=456,status=dict(postponed=True))]))
        def read(prev=None):
            return parse('132',data,{'9825':'아스널'},prev or {})
        snapshot = read()
        self.assertEqual(snapshot['games'],[['2026-12-16T05:00','9825','99','2-1','123','','']])
        self.assertEqual(snapshot['teams']['9825'],['아스널','arsenal'])
        game['status']['finished'] = False
        self.assertRaises(ValueError,read,snapshot)
        self.assertRaises(ValueError,parse,'133',data,{},{})

    def test_knockout(self):
        from cup_reports import outcome, pair
        self.assertEqual(outcome(dict(reason=dict(short="AET")),[]),dict(extra=True))
        self.assertEqual(outcome(dict(scoreStr="1 - 1"),[dict(penScore=4),dict(penScore=3)]),dict(shootout=True,pens=[4,3]))
        self.assertEqual(outcome(dict(scoreStr="1 - 1"),[]),{})
        self.assertIsNone(pair("1 - 1 (4-3)"))

    def test_extra_time_and_shootout(self):
        from cup_reports import report
        row=['2026-12-16T03:00','1','2','2-2','33','Final','/matches/cup#33']
        meta=dict(matchId=33,homeTeam=dict(id=1),awayTeam=dict(id=2),leagueId=132,matchTimeUTCDate='2026-12-15T18:00:00Z')
        status=dict(reason=dict(short='Pen'),scoreStr='2 - 2',finished=True,penaltyScore='4-3',halfs=dict(firstExtraHalfStarted='yes'))
        goals=[dict(type='Goal',time=minute,overloadTime=added,isHome=home,player=dict(name='Player')) for minute,added,home in [(12,0,True),(90,3,False),(96,0,True),(114,0,False)]]
        d=dict(general=meta,header=dict(status=status),content=dict(matchFacts=dict(events=dict(events=goals))))
        result=report('132',row,d)
        self.assertEqual(result['regular'],[1,1])
        self.assertEqual(result['pens'],[4,3])
        self.assertTrue(result['extra'])
        self.assertRaises(ValueError,report,'133',row,d)

if __name__ == '__main__':
    unittest.main()
