"""Offline regression checks for historical player metrics."""
import unittest
from copy import deepcopy
from details157 import extract
from reports127 import previous

class Details(unittest.TestCase):
    def setUp(self):
        self.game=dict(id='42',kickoff='2026-12-03T10:30:00+09:00',home=False,team='22',opponentId='11',
                       status='선발',score='0–1',stats=dict(minutes=90,goals=0,assists=0))
        stats={k:dict(key=k,stat=dict(value=v)) for k,v in [
            ('minutes_played',90),('total_shots',1),('ShotsOnTarget',0),('defensive_actions',2),
            ('matchstats.headers.tackles',0),('clearances',2),('recoveries',5),('touches',46),
            ('expected_goals',.05),('accurate_passes',16),('chances_created',1)]}
        stats['accurate_passes']['stat']['total']=25
        player=dict(id=7,name='Player',teamId=22,stats=[dict(stats=stats)])
        self.data=dict(general=dict(matchId=42,matchTimeUTCDate='2026-12-03T01:30:00Z',homeTeam=dict(id=11),awayTeam=dict(id=22)),
            header=dict(status=dict(finished=True,scoreStr='1 - 0')),content=dict(playerStats={'7':player}))
    def test_zero_not_missing(self):
        values=extract(self.data,{'pid':'7'},self.game)
        self.assertEqual(values['onTarget'],0)
        self.assertEqual(values['tackles'],0)
        self.assertEqual(values['passPct'],64)
        self.assertNotIn('interceptions',values)
        self.assertEqual(previous([dict(stats=values,status='선발'),dict(stats={},status='교체')])['recoveries'],{'avg':5,'n':1})
    def test_reject_uncertain(self):
        for change in [dict(team='33'),dict(score='1–0'),dict(status='명단 제외'),dict(id='41'),
                       dict(kickoff='2026-12-03T11:30:00+09:00'),dict(stats=dict(minutes=87))]:
            self.assertFalse(extract(self.data,{'pid':'7'},{**self.game,**change}))
        self.assertFalse(extract(self.data,{'pid':'99'},self.game))
        data=deepcopy(self.data)
        data['header']['status']['finished']=False
        self.assertFalse(extract(data,{'pid':'7'},self.game))

if __name__=='__main__':unittest.main()
