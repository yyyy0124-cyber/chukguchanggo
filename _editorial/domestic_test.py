import unittest
from domestic import parse

class CupTests(unittest.TestCase):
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

if __name__ == '__main__':
    unittest.main()
