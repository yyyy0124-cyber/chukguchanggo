"""Offline regression checks for historical player metrics."""
import json, unittest
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from details157 import CORE,apply,extract,pending,refresh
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
    def test_only_verified_missing_stats_are_returned(self):
        row=self.data['content']['playerStats']['7']['stats'][0]['stats']
        row['rating_title']=dict(key='rating_title',stat=dict(value=7.2))
        game=deepcopy(self.game)
        game['stats'].update(rating=7.1,touches=46)
        self.assertNotIn('touches',extract(self.data,{'pid':'7'},game))
        self.assertNotIn('rating',extract(self.data,{'pid':'7'},game))
        self.assertEqual(extract(self.data,{'pid':'7'},self.game)['rating'],7.2)
        game['stats']['touches']=41
        self.assertFalse(extract(self.data,{'pid':'7'},game))
        row.pop('total_shots')
        row.pop('ShotsOnTarget')
        row.pop('expected_goals')
        values=extract(self.data,{'pid':'7'},self.game)
        self.assertEqual(values['touches'],46)
        self.assertTrue({'shots','onTarget','xg'}.isdisjoint(values))

    def test_rotation_covers_more_than_latest_ten_and_deduplicates(self):
        player=dict(pid='7',games=[dict(self.game,id=str(i)) for i in range(1,14)])
        other=dict(pid='8',games=[self.game,dict(self.game,id='1')])
        with TemporaryDirectory() as root:
            folder=Path(root)
            fixtures=pending([player,other],folder)
            self.assertEqual(list(fixtures)[:3],['1','42','2'])
            self.assertEqual(len(fixtures['1']),2)
            self.assertIn('13',fixtures)
            self.assertNotIn('13',pending([player,other],folder,10))
            self.assertNotIn('42',pending([other],folder,skip={'42'}))
            player['games'][0]['stats']={**self.game['stats'],**dict.fromkeys(CORE,0)}
            self.assertNotIn('1',pending([player],folder))

    @patch('details157.time.sleep')
    @patch('details157.page')
    def test_daily_cap_and_retry_after_publish_conflict(self,page,sleep):
        # A retry re-reads the current archive and rechecks the identity.
        page.return_value=self.data
        games=[self.game]+[dict(self.game,id=str(i)) for i in range(100,112)]
        with TemporaryDirectory() as root:
            root=Path(root)
            state=root/'state.json'
            book=root/'archive.json'
            def save(): book.write_text(json.dumps(dict(players=[dict(pid='7',games=games)])),encoding='utf8')
            def run(): return refresh(book,root,32,state=state,today='2026-12-31')
            save()
            self.assertEqual(run(),1)
            self.assertEqual(page.call_count,8)
            self.assertEqual(run(),0)
            game=json.loads(book.read_bytes())['players'][0]['games'][0]
            self.assertEqual(game['stats']['tackles'],0)
            self.assertNotIn('interceptions',game['stats'])
            self.assertEqual(game['statsSource'],'https://www.fotmob.com/match/42')
            self.assertEqual(json.loads(state.read_bytes())['retry']['100'],'2027-01-30')
            # A newer archive changed the minutes while this job ran.
            state.write_text('{}',encoding='utf8')
            games[0]['stats']['minutes']=87
            save()
            self.assertEqual(run(),0)
            self.assertEqual(page.call_count,8)
            self.assertNotIn('tackles',json.loads(book.read_bytes())['players'][0]['games'][0]['stats'])

    @patch('details157.time.sleep')
    @patch('details157.page',side_effect=TimeoutError)
    def test_transient_error_preserves_current_data_and_retries_later(self,page,sleep):
        with TemporaryDirectory() as root:
            root=Path(root)
            state=root/'state.json'
            book=root/'archive.json'
            book.write_text(json.dumps(dict(players=[dict(pid='7',games=[self.game])])),encoding='utf8')
            before=book.read_bytes()
            for day,calls in [('2026-12-31',1),('2027-01-01',1),('2027-01-02',2)]:
                self.assertEqual(refresh(book,root,state=state,today=day),0)
                self.assertEqual(page.call_count,calls)
                self.assertEqual(book.read_bytes(),before)

    def test_partial_cache_and_conflicting_duplicates_do_not_change_archive(self):
        with TemporaryDirectory() as root:
            folder=Path(root)
            path=folder/'42.json'
            row=['7',self.game['kickoff'],'22','11','0–1',90,{'touches':10}]
            person={'pid':'7','games':[deepcopy(self.game)]}
            for text in ['[','{}',json.dumps([row,row])]:
                path.write_text(text,encoding='utf8')
                self.assertEqual(apply([person],folder),0)
                self.assertEqual(person['games'][0],self.game)

if __name__=='__main__':unittest.main()
