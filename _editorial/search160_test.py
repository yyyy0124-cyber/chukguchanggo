"""Season and match answers must retain the scope of their source records."""
import unittest
from unittest.mock import patch
import search104 as search


class SearchAnswers(unittest.TestCase):
    def test_regular_season_and_all_competitions_are_separate(self):
        day='2026-12-26'
        p=dict(id='one',season='2026',starts=29,subs=2,goals=7,assists=15,minutes=2550,checked=day)
        report=dict(id='one',season='2026',league='MLS',checked=day,games=[],
                    regular=dict(n=31,minutes=82.26,goals=0.23,assists=0.48))
        career=dict(day=day,rows=[['2026','LAFC',45,11,19],['2025/2026','A',8,1,None],
                                  ['2025/2026','B',7,3,1]])
        info=search.search_profile(report,career,p)
        self.assertEqual(info['season'],['2026',45,11,19,day])
        self.assertEqual(info['years'],[['2026',45,11,19],['2025/26',15,4,None]])
        self.assertEqual(info['league'],['2026','MLS',31,7,15,2550,29,day])
        self.assertIsNone(search.regular_totals(dict(p,kr=True),report))
        self.assertIsNone(search.regular_totals(dict(p,season='2025'),report))
        self.assertIsNone(search.regular_totals(dict(p,registration={'since':'2027-01-01'}),report))
        self.assertIsNone(search.regular_totals(p,dict(report,regular=None)))

    def test_supplemental_league_totals_do_not_fill_in_missing_assists(self):
        day='2026-11-30'
        p=dict(id='3',kr=True,season='2026/2027',profile={'starts':5},stats=[9,0,None,520],checked=day)
        report=dict(id='3',season='2026/27',league='독일 2부',checked=day,
                    regular=dict(n=9,goals=0,minutes=57.78))
        self.assertEqual(search.regular_totals(p,report),['2026/27','독일 2부',9,0,None,520,5,day])
        self.assertIsNone(search.regular_totals(dict(p,stats=[10,0,1,600]),report))

    def test_final_scores_reject_stale_or_conflicting_matches(self):
        stamp='2025-01-01T01:00'
        match={'15':[stamp,'홈 vs 원정']}
        raw=dict(names=['홈','원정'],u='/matches/a-vs-b/abc#15',score=[1,0],
                 t=stamp,complete=True,state='post')
        self.assertEqual(search.confirmed_scores(match,{'15':raw}),{'15':[1,0]})
        for changes in (dict(u='/matches/a-vs-b/abc#115'),dict(t=stamp[:-2]+'30'),
                        dict(score=[1]),dict(score=[None,1]),dict(state='in'),
                        dict(complete=False),dict(fastSource=True),dict(names=['원정','홈'])):
            self.assertEqual(search.confirmed_scores(match,{'15':dict(raw,**changes)}),{})
        with patch.object(search.Path,'is_file',return_value=True),patch.object(search,'read',return_value=raw):
            self.assertEqual(search.confirmed_scores(match,{}),{'15':[1,0]})
            self.assertEqual(search.confirmed_scores(match,{'15':dict(raw,state='pre')}),{})

    def test_appearance_score_is_player_oriented_and_zero_is_not_missing(self):
        game=dict(id='20',date='2025-01-01',home=False,score='1–3',status='선발',
                  stats=dict(tackles=0,completed=76,passes=84,interceptions=4,xg=0.03))
        details,scores=search.appearance_details([game,dict(game,id='21',home=None,status='명단 제외'),
                                                  dict(game,id='22',state='in')])
        self.assertEqual(scores,{'20':[1,3,False],'21':[1,3,None]})
        self.assertEqual(set(details),{'20'})
        values=dict(zip(search.STAT_FIELDS,details['20']))
        self.assertEqual(values['tackles'],0)
        self.assertEqual(values['completed'],76)
        self.assertIsNone(values['touches'])
        self.assertEqual(values['xg'],0.03)

    def test_season_start_excludes_unconfirmed_wrong_side_and_friendly(self):
        days=['2027-02-07T08:00','2027-02-14T05:30','2027-02-20T10:00','2027-02-21T07:00']
        calendar={'130':dict(season='2027',games=[[t,1,2,'',i] for i,t in enumerate(days)])}
        feed={'leagues':{'130':'MLS'},'events':{
            '0':[days[0],'1','2','프리시즌',''],
            '1':[days[1],'1','2','130','pending'],
            '2':[days[2],'2','1','130',''],
            '3':[days[3],'1','2','130','']}}
        self.assertEqual(search.competition_seasons(calendar,feed),{'130':['2027',days[3]]})
        del feed['events']['3']
        self.assertIsNone(search.competition_seasons(calendar,feed)['130'][1])


if __name__=='__main__':unittest.main()
