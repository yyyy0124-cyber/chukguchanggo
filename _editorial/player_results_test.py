import unittest
from copy import deepcopy

import matchday as m
import player_results as sync


class PlayerResults(unittest.TestCase):
    def setUp(self):
        self.player=dict(id='test',name='선수',club='포르투',league='프리메이라리가',
                         checked='2026-12-15',season='2026/27',starts=2,subs=8,
                         minutes=368,goals=1,assists=1,form=dict(games=[]))
        self.game=['2026-12-18T04:00','9771','9773','x186']
        self.who=[1,'623698','선수','포르투','test','선발']
        self.stat=[1,'623698','Player',None,90,None,None,None,0,2]
        self.row=dict(t=self.game[0],a='9771',b='9773',c='x186',state='post',
                      league='포르투갈컵',names=['레이리아','포르투'],score=[0,2],
                      u='/matches/leiria-vs-porto/abc#6739518',stats=[self.stat],kr=[self.who])
        self.registry={'623698':['선수','9773','포르투','test']}
        form={'623698':dict(rows={},slug='test',club='포르투')}
        self.feed={'_meta':dict(form=form),'6739518':self.row}

    def run_sync(self):
        m.sync_form(self.feed,self.registry)
        sync.update(self.feed,{'6739518':self.game},self.registry,[self.player],[])

    def test_cup_then_late_rating_and_correction(self):
        self.run_sync()
        p=self.player
        self.assertEqual(p['latest']['score'],'2–0')
        self.assertEqual(p['latest']['status'],'선발 90분 · 2도움')
        self.assertEqual((p['goals'],p['assists'],p['minutes']),(1,1,368))
        self.assertIsNone(p['latest']['review']['rating'])
        p['latest']['review']['summary']='경기 해설'
        for incoming,expected in [(6.7,6.7),(6.6,6.6),(None,6.6)]:
            self.stat[3]=incoming
            self.run_sync()
            self.assertEqual(p['latest']['review']['rating'],expected)
            self.assertEqual(p['form']['games'][0]['rating'],expected)
            self.assertEqual(p['latest']['review']['summary'],'경기 해설')
        before=deepcopy(p)
        self.run_sync()
        self.assertEqual(before,p)
        self.assertEqual(self.feed['_meta']['form']['623698']['rows'],{'6739518':['2026-12-18',90,0,2]})

    def test_not_played_and_unverified(self):
        self.row['stats']=[]
        for status in ['출전 미확인','명단 대기']:
            self.who[-1]=status
            self.run_sync()
            self.assertNotIn('latest',self.player)
        for label,role in [('명단 제외','명단 제외'),('벤치 미출전','벤치')]:
            self.who[-1]=label
            self.run_sync()
            game=self.player['form']['games'][0]
            self.assertEqual((game['status'],game['minutes'],game['rating']),(role,0,None))

    def test_live_or_wrong_team_never_overwrites(self):
        self.row['state']='in'
        self.run_sync()
        self.row['state']='post'
        self.registry['623698'][1]='123'
        self.run_sync()
        self.assertNotIn('latest',self.player)

    def test_keep_five_and_repair_missing_game(self):
        self.who[-1]='교체 출전'
        self.stat[4]=35
        self.player['form']['games']=[dict(date='2026-12-'+str(d)) for d in [19,17,16,15,14]]
        self.player['latest']=dict(date='2026-12-19')
        self.run_sync()
        games=self.player['form']['games']
        self.assertEqual([g['date'][-2:] for g in games],['19','18','17','16','15'])
        self.assertEqual(games[1]['status'],'교체')
        self.assertEqual(self.player['latest']['date'],'2026-12-19')

    def test_atlas_updates_history_and_ratings(self):
        a=dict(self.player,recent=[],profile=dict(ratings={}))
        self.stat[3]=8.3
        for _ in range(2):sync.apply_final(a,'6739518',self.row,self.who,True)
        self.assertEqual(a['recent'],[['2026-12-18','레이리아',[2,0],90,0,2,6739518]])
        self.assertEqual(a['profile']['ratings'],{'6739518':'8.3'})

    def test_only_matching_league_season_totals(self):
        p=self.player
        snap=dict(id=61,date='2026-12-18',season='2026/2027',totals=[11,3,2,3,458])
        for bad in [dict(snap,id=186),dict(snap,season='2025/2026'),dict(snap,totals=[9,3,2,3,458])]:
            sync.league_totals(p,bad,False)
            self.assertEqual(p['minutes'],368)
        for _ in range(2):sync.league_totals(p,snap,False)
        self.assertEqual([p[x] for x in ('starts','subs','goals','assists','minutes')],[3,8,2,3,458])

    def test_recheck_window(self):
        self.assertEqual(m.final_interval(self.row,130),15)
        self.assertEqual(m.final_interval(self.row,400),60)
        self.assertEqual(m.final_interval(self.row,1600),720)
        self.assertIsNone(m.final_interval(self.row,4321))


    def test_offseason_requires_fresh_source_and_no_new_games(self):
        from check41 import season_break
        now=m.datetime.fromisoformat('2026-12-26T12:30+09:00')
        form=dict(at='2026-12-26T12:00+09:00',league=dict(id=130,team='9',season='2026'),rows={})
        player=dict(league='MLS',season='2026',checked='2026-12-18',
            form=dict(games=[dict(date='2026-12-03',competition='MLS컵 플레이오프')]),
            fixtures=[dict(kickoff='2027-02-07T08:00:00+09:00',competition='프리시즌')])
        self.assertTrue(season_break(player,form,'9',now))
        self.assertFalse(season_break(player,dict(form,at='2026-12-25T12:00+09:00'),'9',now))
        self.assertFalse(season_break(player,dict(form,rows={'4':['2026-12-23']}),'9',now))
        self.assertFalse(season_break(player,form,'4',now))
        self.assertFalse(season_break(dict(player,fixtures=[]),form,'9',now))

    def test_confirmed_cup_absence_and_stable_labels(self):
        from korean126 import localize
        self.who[5]='명단 제외'
        self.row.update(stats=[],league='Cup Qualification',c='x151',names=['Eskişehirspor','포르투'],
            krEvidence={'623698':dict(role='명단 제외',date='2026-12-18',
                url='https://www.tff.org/Default.aspx?macId=376883&pageId=528')})
        self.game[3]='x151'
        localize(self.row)
        self.run_sync()
        game=self.player['form']['games'][0]
        self.assertEqual((game['status'],game['opponent'],game['competition']),('명단 제외','에스키셰히르스포르','튀르키예컵 예선'))
        self.assertIn('www.tff.org',game['source'])
        self.assertEqual(localize(dict(league='Cup Qualification',c='x1',names=['A','B']))['league'],'Cup Qualification')


if __name__=='__main__':unittest.main()
