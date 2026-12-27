import unittest
from matchday import timeline, player_rows, participation, roster, parse, fixtures

class MatchTests(unittest.TestCase):
    def test_archive_retains_departed_players_and_recovers_broken_files(self):
        import json, tempfile, matchday as m
        from pathlib import Path
        from unittest.mock import patch
        row=dict(t='2026-12-01T00:00',a='a',b='b',c='x1',state='post',source='FotMob',
                 names=['서울','제주'],u='/matches/seoul-vs-jeju/abc#12',score=[1,0],
                 kr=[[0,'33','선수','서울','player','선발']],events=[[12,0,0,'득점']],out=[],stats=[[0,'33','선수',8.2]])
        feed={'12':dict(row),'13':dict(row,state='in')}
        frozen=m.finished_rows(feed)
        feed['12']['kr']=[]
        assert frozen=={'12':row}
        with tempfile.TemporaryDirectory() as temp,patch.object(m,'TARGET',Path(temp)/'lineups.json'):
            file=Path(temp)/'history/12.json'
            m.archive_final('12',dict(row,stats=[]))
            m.archive_final('12',row)
            m.archive_final('12',dict(row,events=[],kr=[]))
            self.assertEqual(json.loads(file.read_bytes()),row)
            with self.assertRaises(ValueError):m.archive_final('12',dict(row,score=[0,1]))
            with self.assertRaises(ValueError):m.archive_final('13',row)
            file.write_text('{')
            m.archive_final('12',row)
            self.assertEqual(json.loads(file.read_bytes()),row)

    def test_club_only_fixture_recovery(self):
        import matchday as m,tracking97 as tr
        now=m.moment('2026-12-17T12:00')
        game=dict(id=6739518,home=dict(id=9771,name='Leiria'),away=dict(id=9773,name='Porto'),
                  pageUrl='/matches/leiria-vs-porto/abc#6739518',tournament=dict(leagueId=186,name='Cup'),
                  status=dict(utcTime='2026-12-17T19:00:00.000Z'))
        def team(games):return dict(details=dict(id=9773),fixtures=dict(allFixtures=dict(fixtures=games)))
        rows,blocked=tr.schedule('9773',team([game,game]),now)
        extra=tr.reconcile({}, {},rows,blocked,m.clubids)
        self.assertEqual(list(extra),['6739518'])
        self.assertEqual(extra['6739518'][:4],['2026-12-18T04:00','9771','9773','x186'])
        self.assertFalse(tr.reconcile(extra,{},rows,blocked,m.clubids))
        moved=dict(game,status=dict(utcTime='2026-12-17T20:00:00.000Z'))
        self.assertEqual(tr.schedule('9773',team([moved]),now)[0]['6739518'][0],'2026-12-18T05:00')
        for flag in tr.BLOCKED:
            cancelled=dict(game,status=dict(game['status'],**{flag:True}))
            data,skip=tr.schedule('9773',team([cancelled]),now)
            self.assertFalse(tr.reconcile({},extra.copy(),data,skip,m.clubids))
        with self.assertRaises(ValueError):tr.schedule('1',team([game]),now)
        self.assertFalse(tr.schedule('9773',team([dict(game,pageUrl='/matches/x#9')]),now)[0])

    def test_korea_team_requires_individual_evidence(self):
        import matchday as m
        players={'7':['선수','99','소속팀','player'],'9':['다른 선수','87','구단','other']}
        team=dict(id=7804,starters=[dict(id=7)],subs=[])
        c=dict(lineup=dict(homeTeam=team))
        roles,_=m.participation(c,['7804','10'],players,[True,False],[],'in')
        self.assertEqual(roles,[[0,'7','선수','대한민국','player','선발']])
        self.assertEqual(m.participation(c,['7804','10'],players,False,[],'pre')[0],[])
        rows={'_meta':{'form':{'7':dict(slug='player',club='소속팀',rows={})}},
              '77':dict(state='post',kr=roles,stats=[[0,'7','player',8,90,None,None,None,1,0]],score=[1,0],t='2026-12-19T00:00',c='x1',a='7804',b='10')}
        m.sync_form(rows,players)
        self.assertEqual(rows['_meta']['form']['7']['rows'],{})
        team.update(id=99,starters=[],unavailable=[dict(id=7,name='p',unavailability={'type':'rest'})])
        self.assertEqual(m.participation(c,['99','10'],players,False,[],'pre')[1][0][3],'휴식')

    def test_registration_changes_and_official_videos(self):
        import tracking97 as tr
        from unittest.mock import patch
        p=['선수','12','팀','slug']
        data=dict(id=1,primaryTeam=dict(teamId=13,onLoan=True))
        with patch('builtins.print') as warn:
            reg=tr.registration('1',p,data,None)
            self.assertTrue(reg['changed'] and reg['loan'] and warn.called)
            data['primaryTeam']=dict(teamId=12,onLoan=False)
            self.assertFalse(tr.registration('1',p,data,reg)['changed'])
            self.assertEqual(warn.call_count,2)
        with self.assertRaises(ValueError):tr.registration('7',p,data,None)
        content={'highlights':{'url':'https://www.youtube.com/watch?v=AQIZOXaqyMU'}}
        with patch('tracking97.urlopen') as open_url:
            res=open_url.return_value.__enter__.return_value
            res.read.return_value=b'{"author_url":"https://www.youtube.com/@unofficial"}'
            self.assertIsNone(tr.official_video(content,'ger.1'))
            res.read.return_value=b'{"author_url":"https://www.youtube.com/@bundesliga"}'
            self.assertEqual(tr.official_video(content,'ger.1'),'AQIZOXaqyMU')
            self.assertIsNone(tr.official_video(content,'eng.1'))
            self.assertIsNone(tr.official_video({'highlights':{'url':'https://example.org/'}},'ger.1'))
            self.assertEqual(open_url.call_count,3)

    def test_event_identity_and_corrections(self):
        import matchday as m
        at='2030-05-02T02:44:00+09:00'
        goal=[40,0,0,'득점','Christian Pulisic','']
        assist=goal[:5]+['Fikayo Tomori']
        sub=[40,0,0,'교체','A','B']
        red=[42,0,1,'퇴장','C','']
        def sample(events,**fields):
            return dict(state='in',score=[1,0],checked='2030-05-02T02:43+09:00',events=events,**fields)
        first=sample([goal,sub,red])
        history=m.changes({},first,at)
        prior=sample([assist,sub,red],observations=history)
        self.assertEqual(m.changes(dict(first,observations=history),prior,at),history)
        missing=sample([],complete=False,verifiedGoals=[assist],observations=history)
        self.assertEqual(m.changes(prior,missing,at),history)
        self.assertEqual(m.changes(missing,prior,at),history)
        corrected=[41,0,0,'득점','Other','']
        self.assertEqual(m.changes(prior,sample([corrected]),at)[-1][1],'득점 정정')
        zero=dict(sample([],complete=True),score=[0,0])
        self.assertEqual(m.changes(prior,zero,at)[-1][1],'득점 취소')
        self.assertEqual(m.changes(zero,prior,at)[0][1],'득점')
        self.assertEqual(m.changes(first,sample([goal,[41,0,0,'득점',goal[4],'']]),at)[0][2],'41′')

    def test_disallowed_and_updated_goals(self):
        goal=dict(type='Goal',isHome=True,time=40,player=dict(name='P'))
        entries=[goal,dict(goal,assistInput='T'),dict(goal,time=47,isCancelled=True),
                 dict(goal,time=60,isOverturned=True),dict(goal,isPenaltyShootoutEvent=True)]
        events,ok=timeline(dict(matchFacts=dict(events=dict(events=entries))),[1,0])
        self.assertTrue(ok)
        self.assertEqual(events,[[40,0,0,'득점','P','T']])

    def test_confirm_score_reduction(self):
        import matchday as m
        from unittest.mock import patch
        g=['2030-05-02T02:00','1','2','eng.1','/matches/one-vs-two/demo#7',[]]
        prev=dict(state='in',score=[1,0],complete=True,events=[[40,0,0,'득점','A','']])
        zero=dict(state='in',score=[0,0],complete=True,events=[])
        at=m.moment('2030-05-02T02:44')
        with patch.object(m,'page',return_value={}),patch.object(m,'parse',side_effect=[prev,None,dict(zero,complete=False),zero]):
            for i in range(3):
                with self.assertRaisesRegex(ValueError,'correction'):
                    m.verify_reduction('7',g,{},prev,zero,at)
            m.verify_reduction('7',g,{},prev,zero,at)

    def test_cup_schedule_and_event_recovery(self):
        import matchday as m, match_window as w
        t='2030-05-02T02:00'
        rows=[[t,'1','2','',key,'1','/matches/arsenal-vs-chelsea/abc#'+key] for key in ['40','41','42']]
        rows[-1][-1]='/matches/arsenal-vs-chelsea/abc#400'
        book={'132':dict(teams={'1':['Arsenal'],'2':['Chelsea']},games=rows,interruptions={'41':['cancelled']}),
              '134':dict(teams={'1':['Nice'],'2':['Toulouse']},games=[[t,'1','2','','43','1','/matches/nice-vs-toulouse/abc#43']])}
        games=dict(m.domestic_fixtures(book,{'Arsenal':'아스널'}))
        self.assertEqual(list(games),['40'])
        self.assertEqual(games['40'][3],'x132')
        self.assertEqual(games['40'][6][0],'아스널')
        self.assertEqual(w.check(m.moment('2030-05-02T00:00'),games,{},'backup'),'collect')
        self.assertEqual(w.check(m.moment('2030-05-01T23:59'),games,{},'backup'),'closed')
        at='2030-05-02T02:30+09:00'
        prev=dict(state='in',clockDelayed=True,checked='2030-05-02T02:26+09:00')
        new=dict(state='in',events=[[27,0,0,'득점','A',''],[28,0,0,'교체','B','C'],[29,0,1,'퇴장','D','']])
        log=m.changes(prev,new,at,'2030-05-02T02:28+09:00')
        self.assertEqual([x[1] for x in log],['재시도 성공','시계 복구','득점','교체','퇴장'])
        self.assertEqual(log[-1][-1],4)
        self.assertEqual(m.changes(dict(new,observations=log),new,at),log)

    def test_retired_fixture_discovery_and_backup(self):
        import matchday as m
        from unittest.mock import patch
        person=['A','134','Club','a']
        now=m.moment('2030-01-10T02:00')
        utc='2030-01-09T17:00:00Z'
        fixture=dict(venue='홈',kickoff='2030-01-10T02:00:00+09:00',competition='프랑스컵')
        with patch.object(m,'read',return_value=dict(players=[dict(id='a',fixtures=[fixture])])):
            self.assertFalse(m.pending_fixtures(now,{}, {'9':person},backup=True))
        event=dict(id=33,home=dict(id=134,name='Club'),away=dict(id=2,name='B'),pageUrl='/matches/a#33',
                   status=dict(utcTime=utc),tournament=dict(name='Coupe de France',leagueId=134))
        self.assertIsNone(m.club_match('134',dict(fixture,competition=''),[event]))
        profile=dict(id=9,primaryTeam=dict(teamId=134),recentMatches=[dict(leagueId=134)],
                     nextMatch=dict(matchId=33,homeId=134,awayId=2,homeName='Club',awayName='B',leagueId=134,
                                    leagueName='Coupe de France',matchUrl=event['pageUrl'],status=event['status']))
        self.assertEqual(m.discover('9',person,now,profile),({},{}))
        profile['nextMatch'].update(leagueId=53,leagueName='Ligue 1')
        self.assertEqual(m.discover('9',person,now,profile)[0]['33'][3],'x53')

    def test_retired_live_cache_not_reactivated(self):
        import matchday as m
        from tempfile import TemporaryDirectory
        from unittest.mock import patch
        cup=['2030-01-10T02:00','134','2','x134','/matches/cup#11',[],['A','B'],'Coupe de France']
        ligue=[*cup[:3],'x53','/matches/league#12',[],['A','B'],'Ligue 1']
        meta=dict(extra={'11':cup,'12':ligue},clubGames={'11':cup},retry={'11':'2030-01-10T01:56+09:00'},
                  form={'9':dict(rows={'11':['2030-01-10',90,0,0],'12':['2030-01-10',90,1,0]})})
        row=dict(t=cup[0],a='134',b='2',c='x134',kr=[],state='post')
        with TemporaryDirectory() as tmp,patch.object(m,'TARGET',m.Path(tmp)/'feed.json'), \
             patch.object(m,'fetch') as fetch,patch('builtins.print'),patch.dict('os.environ',{'GITHUB_STEP_SUMMARY':''}):
            m.TARGET.write_text(m.compact({'11':row,'_meta':meta}))
            self.assertEqual(set(m.read(m.TARGET)['_meta']['extra']),{'12'})
            m.run(m.moment('2030-01-10T02:00'),only={'11'},supplement={'11':cup})
            fetch.assert_not_called()
            saved=m.json.loads(m.TARGET.read_text())
            self.assertNotIn('11',saved)
            for key in ('extra','clubGames','retry'):
                self.assertNotIn('11',saved['_meta'][key])
            self.assertEqual(saved['_meta']['extra'],{'12':ligue})
            self.assertEqual(set(saved['_meta']['form']['9']['rows']),{'12'})

    def test_porto_cup_missing_from_player_schedule(self):
        import matchday as m
        from unittest.mock import patch
        now=m.moment('2026-12-18T04:00')
        t='2026-12-17T19:00:00.000Z'
        link='/matches/uniao-de-leiria-vs-fc-porto/35pv95#6739518'
        entry=dict(id=6739518,pageUrl=link,status=dict(utcTime=t),
                   home=dict(id=9771,name='Leiria'),away=dict(id=9773,name='Porto'),
                   tournament=dict(name='Cup',leagueId=186,parentLeagueId=-1))
        fixture=dict(kickoff='2026-12-18T04:00:00+09:00',venue='원정')
        team=dict(details=dict(id=9773),fixtures=dict(allFixtures=dict(fixtures=[entry])))
        players={'623698':['황인범','9773','FC 포르투','hwang-in-beom']}
        profile=dict(id='hwang-in-beom',fixtures=[fixture])
        with patch.object(m,'page',return_value={'fallback':{'team-9773':team}}) as get, patch.object(m,'read',return_value={'players':[profile]}):
            extra=m.missing_fixtures(now,{},players,backup=True)
            self.assertEqual(extra['6739518'][:4],['2026-12-18T04:00','9771','9773','x186'])
            self.assertEqual(m.missing_fixtures(now,extra,players),{})
            get.assert_called_once()
        for bad in [dict(fixture,venue='홈'),dict(fixture,key=123),dict(fixture,kickoff='2026-12-18T05:00:00+09:00')]:
            self.assertIsNone(m.club_match('9773',bad,[entry]))
        self.assertIsNone(m.club_match('9773',fixture,[entry,dict(entry,id=123,pageUrl='/matches/a#123')]))
        self.assertIsNone(m.club_match('9773',fixture,[dict(entry,status=dict(utcTime=t,postponed=True))]))
        self.assertEqual(m.league_id(dict(parentLeagueId=-1,leagueId=61)),'61')
        self.assertEqual(m.league_id(dict(parentLeagueId=42,leagueId=61)),'42')

    def test_cup_stats_require_matching_result(self):
        from matchday import appearance
        g=['2026-12-18T04:00','9771','9773','x186']
        entry=dict(id=6739518,teamId=9773,opponentTeamId=9771,isHomeTeam=False,homeScore=0,awayScore=2,
                   playedInMatch=True,matchDate=dict(utcTime='2026-12-17T19:00:00Z'),minutesPlayed=90,
                   goals=0,assists=2,ratingProps=dict(rating=0))
        def load(**changes):
            data=dict(id=623698,name='In-Beom Hwang',primaryTeam=dict(teamId=9773),recentMatches=[dict(entry,**changes)])
            return appearance('6739518',g,[0,2],1,'623698',data)
        self.assertEqual(load()[3:10],[None,90,None,None,None,0,2])
        for bad in [dict(id=1),dict(awayScore=3),dict(assists=3),dict(isHomeTeam=True),dict(opponentTeamId=1),dict(playedInMatch=False)]:
            self.assertIsNone(load(**bad))

    def test_confirmed_appearance_requires_the_same_cup_match(self):
        import matchday as m
        from copy import deepcopy
        from unittest.mock import patch
        key='6844215'
        proof=m.read('_editorial/appearance_reviews.json')
        row=dict(t='2026-12-24T01:00',a='4678',b='468166',c='x151',score=[3,2],state='post',
                 u='/matches/alanyaspor-vs-duzyurtspor/1fctqahg#6844215',
                 kr=[[0,'433677','황의조','알라니아스포르','atlas/433677','출전 미확인']])
        def reviewed(reviews=proof,**changes):
            record=dict(deepcopy(row),**changes)
            m.apply_review(key,record,reviews)
            return record
        good=reviewed()
        self.assertEqual(good['kr'][0][-1],'명단 제외')
        self.assertIn('macId=376883',good['krEvidence']['433677']['url'])
        goals=[[29,0,1,'득점','Naim Doenmez','']]+[[t,0,i,'득점','',''] for t,i in [(50,0),(59,0),(61,0),(69,1)]]
        fixed=reviewed(events=deepcopy(goals),complete=True)
        self.assertEqual(fixed['events'][0][0],30)
        m.apply_review(key,fixed,proof)
        self.assertEqual(fixed['events'][0][0],30)
        self.assertEqual(reviewed(events=deepcopy(goals),complete=False)['events'][0][0],29)
        goals[0][4]='Another player'
        self.assertEqual(reviewed(events=goals,complete=True)['events'][0][0],29)
        for mutation in (dict(a='123'),dict(b='456'),dict(c='x71'),dict(t='2026-12-25T01:00'),
                         dict(u='/matches/a#999'),dict(score=[3,1]),dict(state='in')):
            self.assertNotIn('krEvidence',reviewed(**mutation))
        bad=deepcopy(proof)
        bad[key]['players']['433677']['url']='https://example.org/Default.aspx?macId=376883&pageId=528'
        self.assertNotIn('krEvidence',reviewed(bad))
        with patch('builtins.print') as warn:
            self.assertNotIn('krEvidence',reviewed(stats=[[0,'433677','A',7.1,42]]))
            self.assertTrue(warn.called)
        row['kr'][0][-1]='교체 출전'
        with patch('builtins.print'):
            self.assertEqual(reviewed()['kr'][0][-1],'교체 출전')

    def test_korean_bench_with_missing_substitute_or_other_team_event(self):
        players={'77':['선수','1','팀','slug']}
        home=dict(id=1,starters=[dict(id=i) for i in range(100,111)])
        swap=dict(type='Substitution',isHome=True,swap=[{'id':77},{'id':100}])
        def role(subs,events=()):
            team=dict(home,subs=[dict(id=s) for s in subs])
            content=dict(lineup=dict(homeTeam=team),matchFacts=dict(events=dict(events=events)))
            return participation(content,['1','2'],players,[True,False],[],'post')[0][0][5]
        self.assertEqual(role([]),'출전 미확인')
        self.assertEqual(role([1,2,3,4,5]),'명단 제외')
        self.assertEqual(role([1,2,3,4,77]),'벤치 미출전')
        self.assertEqual(role([1,2,3,4,77],[swap]),'교체 출전')
        self.assertEqual(role([1,2,3,4,5],[dict(swap,swap=[{'id':99},{'id':101}])]),'출전 미확인')
        self.assertEqual(role([],[dict(swap,isHome=False)]),'출전 미확인')
        self.assertEqual(role([],[dict(swap,isCancelled=True)]),'출전 미확인')

    def test_delayed_player_confirmation_and_incomplete_rechecks(self):
        import matchday as m
        from unittest.mock import patch
        key='6739518'
        g=['2026-12-18T04:00','9771','9773','x186','/matches/cup#6739518',[]]
        players={'623698':['황인범','9773','팀','hwang-in-beom']}
        when='2026-12-17T19:00:00Z'
        match=dict(general=dict(matchId=key,matchTimeUTCDate=when,leagueId=186,
                   homeTeam=dict(id=9771),awayTeam=dict(id=9773)),
                   header=dict(status=dict(finished=True,scoreStr='0 - 2')),content={})
        entry=dict(id=6739518,teamId=9773,opponentTeamId=9771,isHomeTeam=False,homeScore=0,awayScore=2,
                   playedInMatch=True,matchDate=dict(utcTime=when),minutesPlayed=54,
                   goals=0,assists=1,ratingProps=dict(rating=7.1))
        def refresh(previous,**changes):
            player=dict(data=dict(id=623698,name='In-Beom Hwang',primaryTeam=dict(teamId=9773),
                                 recentMatches=[dict(entry,**changes)]))
            with patch('matchday.page',side_effect=[match,player]):
                return m.fetch(key,g,players,previous,now=m.moment('2026-12-18T07:01'))
        pending=refresh(None,playedInMatch=False)
        self.assertEqual(pending['kr'][0][5],'출전 미확인')
        self.assertEqual([m.final_interval(pending,t) for t in (180,500,1200,5000,5800)],[10,30,90,360,None])
        bench=dict(pending,state='in',partialXI=[None,['team']],kr=[[1,'623698','황인범','팀','hwang-in-beom','벤치']])
        self.assertEqual(refresh(bench,playedInMatch=False)['kr'][0][5],'출전 미확인')
        for invalid in (dict(playedInMatch='false'),dict(minutesPlayed=0),dict(id=12),dict(isHomeTeam=True)):
            self.assertEqual(refresh(pending,**invalid)['kr'][0][5],'출전 미확인')
        verified=refresh(pending)
        self.assertEqual(verified['kr'][0][5],'출전')
        self.assertEqual(verified['stats'][0][4],54)
        partial=dict(pending,stats=[[0,'10','Other',7.5,90]])
        m.retain_final_players(verified,partial)
        self.assertEqual(partial['kr'][0][5],'출전')
        self.assertEqual(partial['stats'][1][4],54)
        mismatch=dict(partial,kr=[[1,'623698','황인범','팀','hwang-in-beom','명단 제외']])
        with patch('builtins.print') as warn:
            m.retain_final_players(verified,mismatch)
            self.assertTrue(warn.called)
            self.assertEqual(mismatch['kr'][0][5],'출전')
        starter=dict(mismatch,kr=[[1,'623698','황인범','팀','hwang-in-beom','선발']],stats=[])
        self.assertEqual(m.final_interval(starter,600),30)
        starter['stats']=verified['stats']
        self.assertEqual(m.final_interval(starter,600),180)

    def test_simultaneous_j1_kickoffs(self):
        from matchday import collection_order, all_active_failed, retry_delay, moment
        now=moment('2026-12-16T18:00')
        games={'other':['2026-12-17T08:00'],
               '5803705':['2026-12-16T19:00','6582','8699','223'],
               '5803706':['2026-12-16T19:00','4397','194011','223']}
        self.assertEqual(collection_order(now,games),['5803705','5803706','other'])
        self.assertTrue(all_active_failed(now,games,{'5803705','5803706'}))
        self.assertFalse(all_active_failed(now,games,{'5803705','other'}))
        self.assertFalse(all_active_failed(now,{'other':games['other']},{'other'}))
        for time,delay in [('16T16:59',90),('16T17:00',5),('16T19:00',1),('17T00:00',1),('17T00:01',90)]:
            self.assertEqual(retry_delay(moment('2026-12-'+time),games['5803705']),delay)

    def test_backup_window(self):
        from matchday import moment
        from match_window import check
        g=['2026-12-16T19:00','6582','8699','223','',[]]
        h=[g[0],'4397','194011','223','',[]]
        games={'1':g,'2':h}
        rows={k:dict(t=v[0],a=v[1],b=v[2],c=v[3],state='pre',checked='2026-12-16T18:00+09:00') for k,v in games.items()}
        def test(time,trigger='backup'):
            return check(moment('2026-12-16T'+time),games,rows,trigger)
        self.assertEqual(test('16:59'),'closed')
        self.assertEqual(test('17:00'),'collect')
        self.assertEqual(test('18:04'),'fresh')
        self.assertEqual(test('18:05'),'collect')
        self.assertEqual(test('18:05','schedule'),'fresh')
        self.assertEqual(test('18:15','schedule'),'watch')
        self.assertEqual(test('18:05','push'),'watch')
        rows['1']['state']='post'
        self.assertEqual(test('19:20'),'collect')
        self.assertEqual(test('21:31'),'closed')
        rows['2']['state']='in'
        self.assertEqual(test('21:31'),'collect')
        rows['2']['checked']='2026-12-16T21:30+09:00'
        self.assertEqual(test('21:30'),'fresh')
        self.assertEqual(test('21:31'),'collect')
        rows['2']['state']='post'
        self.assertEqual(test('20:56'),'closed')

    def test_one_fresh_schedule_does_not_disable_watchdog(self):
        import match_window as w
        import tempfile
        from pathlib import Path
        from unittest.mock import patch
        game=['2026-12-17T05:00','474525','9906','x138','',[]]
        data={'_meta':{},'7':dict(t=game[0],a=game[1],b=game[2],c=game[3],state='in',checked='2026-12-17T06:32+09:00')}
        with tempfile.TemporaryDirectory() as folder,patch.object(w,'datetime') as clock,patch.object(w,'read',return_value=data),patch.object(w,'fixtures',return_value={'7':game}):
            clock.now.return_value=w.moment('2026-12-17T06:36')
            out=Path(folder)/'outputs'
            with patch.dict(w.os.environ,{'GITHUB_EVENT_NAME':'schedule','GITHUB_OUTPUT':str(out)}):
                w.main()
                self.assertEqual(out.read_text().strip(),'watch=true')
                data['7']['state']='post'
                w.main()
                self.assertEqual(out.read_text().strip(),'watch=true')

    def test_overnight_standby_and_extra_time(self):
        from matchday import moment
        from match_window import check
        game=['2026-12-17T05:00','474525','9906','x138','',[]]
        row=dict(t=game[0],a=game[1],b=game[2],c=game[3],state='pre')
        def tick(time):
            return check(moment('2026-12-17T'+time),{'1':game},{'1':row},'standby')
        self.assertEqual(tick('02:59'),'closed')
        self.assertEqual(tick('03:00'),'collect')
        row['checked']='2026-12-17T04:59+09:00'
        self.assertEqual(tick('04:59'),'fresh')
        self.assertEqual(tick('05:00'),'collect')
        row['state']='in'
        self.assertEqual(tick('05:00'),'collect')
        self.assertEqual(tick('05:01'),'collect')
        self.assertEqual(tick('05:04'),'collect')
        for stamp in (None,'not-a-date','2026-12-17T05:20+09:00'):
            row['checked']=stamp
            self.assertEqual(tick('05:09'),'collect')
        row['checked']='2026-12-17T07:52+09:00'
        self.assertEqual(tick('08:05'),'collect')
        game[5]=[1,2]
        self.assertEqual(tick('08:06'),'collect')
        row['state']='post'
        self.assertEqual(tick('08:07'),'closed')
        game[5]=[]
        row['t']='2026-12-16T05:00'
        self.assertEqual(tick('05:10'),'collect')
        row['state']='in'
        row['t']=game[0]
        self.assertEqual(tick('10:01'),'closed')

    def test_slow_provider_does_not_block_ready_games(self):
        import matchday as m
        from unittest.mock import Mock,patch
        slow,fast=m.cf.Future(),m.cf.Future()
        fast.set_result('ready')
        preview=Mock()
        tasks={'2':slow,'1':fast}
        with patch.object(m.cf,'wait',side_effect=[({fast},{slow}),({fast},{slow})]):
            batch=m.ready_first(tasks,preview)
            self.assertEqual(next(batch),('1',fast))
            preview.assert_not_called()
            self.assertEqual(next(batch),('2',slow))
            preview.assert_called_once_with(['1'])
        slow.set_result('later')
        preview.reset_mock()
        self.assertEqual(list(m.ready_first(tasks,preview)),list(tasks.items()))
        preview.assert_not_called()

    def test_three_groups_do_not_wait_for_the_last_match(self):
        import matchday as m
        from unittest.mock import patch
        one,two,three=m.cf.Future(),m.cf.Future(),m.cf.Future()
        one.set_result('first')
        snapshots=[]
        def preview(keys):
            snapshots.append(keys)
            (two if len(keys)==1 else three).set_result('done')
        tasks={'3':three,'2':two,'1':one}
        with patch.object(m.cf,'wait',side_effect=[({one},{two,three}),({one},{two,three}),({two},{three})]):
            self.assertEqual([k for k,_ in m.ready_first(tasks,preview)],['1','2','3'])
        self.assertEqual(snapshots,[['1'],['1','2']])

    def test_early_scores_require_a_verified_live_update(self):
        import matchday as m
        from unittest.mock import patch
        now=m.moment('2030-06-01T05:14')
        row=dict(t='2030-06-01T05:00',a='1',b='2',c='3',state='in',score=[0,0],
                 collectedAt='2030-06-01T05:13:45+09:00')
        original=m.compact({'1':row,'2':dict(row,b='3'),'_meta':{}})
        goal=dict(row,collectedAt=now.isoformat(),score=[0,1])
        with patch.object(m.subprocess,'run') as send:
            for r in (row,dict(goal,clockDelayed=True),dict(goal,state='post'),dict(goal,b='4')):
                m.preview_live(now,original,{'1':r},['1'])
            send.assert_not_called()
            m.preview_live(now,original,{'1':goal},['1'])
            self.assertEqual(send.call_args.args[0][-2:],['partial','2'])
            snapshot=m.json.loads(send.call_args.kwargs['input'])
            self.assertEqual(snapshot['1'],goal)
            self.assertEqual(snapshot['2'],dict(row,b='3'))
            send.side_effect=m.subprocess.CalledProcessError(1,['bash'])
            m.preview_live(now,original,{'1':goal},['1'])

    def test_worker_first_tick_after_regular_collector(self):
        import matchday as m,match_window as w
        game=['2030-06-01T05:00','474525','9906','x138','',[]]
        row=dict(t=game[0],a=game[1],b=game[2],c=game[3],state='in',clock="15′",
                 checked='2030-06-01T05:14+09:00',collectedAt='2030-06-01T05:14:06+09:00')
        now=m.moment('2030-06-01T05:14')+m.timedelta(seconds=39)
        def check(at,record,trigger='backup'):
            return w.check(at,{'1':game},{'1':record},trigger)
        self.assertEqual(check(now,row),'collect')
        self.assertEqual(check(now,row,'standby'),'fresh')
        self.assertEqual(check(now,row,'schedule'),'fresh')
        for fields in [dict(clock='HT'),dict(clockDelayed=True),dict(lastAttempt=row['checked'])]:
            self.assertEqual(check(now,dict(row,**fields)),'fresh')
        row['collectedAt']='2030-06-01T05:14:56+09:00'
        self.assertEqual(check(now+m.timedelta(seconds=23),row),'fresh')
        self.assertEqual(check(now+m.timedelta(seconds=32),row),'collect')

    def test_extra_pass_only_reads_healthy_in_play_fixtures(self):
        import matchday as m,match_window as w
        from unittest.mock import patch
        now=m.moment('2030-06-01T05:15')+m.timedelta(seconds=10)
        game=['2030-06-01T05:00','474525','9906','x138','',[]]
        row=dict(t=game[0],a=game[1],b=game[2],c=game[3],state='in',clock="15′",
                 checked='2030-06-01T05:14+09:00',collectedAt='2030-06-01T05:14:56+09:00',
                 timing101={'requestMs':1100})
        # Ten-second request starts allow two seconds for worker jitter.
        completed=m.datetime.fromisoformat(row['collectedAt'])
        self.assertEqual(m.LIVE_INTERVAL,10)
        self.assertTrue(m.midpoint_due(now,row))
        for elapsed,latency,expected in [(9,1100,True),(7,1100,True),(7,250,False),
                                         (6,1100,False),(5,4937,True),(3,15000,False)]:
            with self.subTest(elapsed=elapsed,latency=latency):
                self.assertEqual(m.midpoint_due(completed+m.timedelta(seconds=elapsed),
                    dict(row,timing101={'requestMs':latency})),expected)
        self.assertFalse(m.midpoint_due(now+m.timedelta(minutes=5),row))
        self.assertFalse(m.midpoint_due(now,dict(row,collectedAt='invalid')))
        self.assertFalse(m.midpoint_due(now,dict(row,collectedAt='2030-06-01T05:16:00+09:00')))
        data={'1':row,'2':dict(row,clock='HT'),'3':dict(row,state='pre'),
              '4':dict(row,state='post'),'5':dict(row,clockDelayed=True),
              '6':dict(row,lastAttempt=row['checked']),'7':dict(row,b='other'),
              '8':row,'9':row,'_meta':{'retry':{'8':row['checked']},'extra':{'9':game}}}
        self.assertEqual(w.live_pass(data,now),'playing')
        self.assertEqual(w.live_pass({'2':data['2'],'4':data['4']},now),'pause')
        self.assertEqual(w.live_pass({'3':data['3']},now),'idle')
        with patch.object(w,'fixtures',return_value={str(i):game for i in range(1,9)}), \
             patch.object(w,'schedule_gaps',side_effect=AssertionError),patch.object(w,'run') as collect:
            w.collect_midpoint(now,data)
            collect.assert_called_once_with(now,only={'1','9'},midpoint=True)

    def test_first_live_read_does_not_wait_for_the_next_full_minute(self):
        import matchday as m, match_window as w
        from unittest.mock import patch
        key='99988007001'
        game=['2030-06-01T05:00','474525','9906','x138','/matches/example#'+key,[]]
        row=dict(t=game[0],a=game[1],b=game[2],c=game[3],state='pre',
                 checked='2030-06-01T04:59+09:00',score=[])
        at=lambda s:m.moment(game[0])+m.timedelta(seconds=s)
        data={key:row}
        self.assertEqual(w.live_pass(data,at(-61)),'idle')
        self.assertEqual(w.live_pass(data,at(-15)),'playing')
        self.assertFalse(m.midpoint_due(at(-1),row))
        self.assertTrue(m.midpoint_due(at(0),row))
        self.assertTrue(m.midpoint_due(at(599),row))
        self.assertFalse(m.midpoint_due(at(600),row))
        self.assertEqual(w.live_pass(data,at(600)),'idle')
        self.assertFalse(m.midpoint_due(at(10),dict(row,lastAttempt=row['checked'])))
        self.assertFalse(m.midpoint_due(at(10),dict(row,clockDelayed=True)))
        with patch.object(w,'fixtures',return_value={key:game}),patch.object(w,'run') as collect:
            w.collect_midpoint(at(-5),data)
            w.collect_midpoint(at(5),{key:row,'_meta':{'retry':{key:row['checked']}}})
            collect.assert_not_called()
            w.collect_midpoint(at(15),data)
            collect.assert_called_once_with(at(15),only={key},midpoint=True)
        with patch.object(m,'page',return_value={}) as get,patch.object(m,'parse',return_value=None):
            for tick in [10,20]:
                m.fetch(key,game,{},row,at(tick))
                self.assertIn('?live='+str(int(at(tick).timestamp()//10))+'#',get.call_args[0][0])

    def test_standby_updates_only_the_due_match_and_preserves_final(self):
        import matchday as m
        from tempfile import TemporaryDirectory
        from unittest.mock import patch
        key='99988007001'
        game=['2030-06-01T05:00','474525','9906','x138','/matches/example#'+key,[],
              ['Arosa SC','Atletico Madrid'],'Copa del Rey']
        meta=dict(extra={key:game},form={},retry={},discovered='2030-06-01T02:00+09:00')
        row=dict(t=game[0],a=game[1],b=game[2],c=game[3],kr=[],complete=True,
                 state='pre',score=[],checked='2030-06-01T04:59+09:00')
        other=dict(row,state='post',score=[2,0])
        def load(now):
            return m.run(m.moment('2030-06-01T'+now),only={key})
        with TemporaryDirectory() as folder, patch.object(m,'TARGET',m.Path(folder)/'feed.json'), \
             patch.object(m,'fetch') as get, patch.object(m,'roster',return_value={'9':['A','9906','Team','a']}), \
             patch('builtins.print'), patch.dict('os.environ',{'GITHUB_STEP_SUMMARY':''}):
            m.TARGET.write_text(m.compact({key:row,'99988007002':other,'_meta':meta}))
            get.return_value=dict(row,state='in',score=[0,0])
            self.assertEqual(load('05:00')[key]['state'],'in')
            get.return_value=dict(row,state='in',score=[0,1])
            self.assertEqual(load('05:00')[key]['score'],[0,0])
            base=m.moment('2030-06-01T05:00')
            self.assertEqual(m.run(base+m.timedelta(seconds=5),only={key},midpoint=True)[key]['score'],[0,0])
            for step in (10,20,30,40,50):
                # Simulate a regular update on main just before the first worker tick.
                refreshed=m.run(base+m.timedelta(seconds=step),only={key},backup=step==10,midpoint=step!=10)[key]
                self.assertEqual(refreshed['score'],[0,1])
                self.assertRegex(refreshed['collectedAt'],r'\.\d{3}\+09:00$')
                self.assertEqual(m.datetime.fromisoformat(refreshed['collectedAt']).second,step)
            self.assertEqual(get.call_count,6)
            self.assertEqual(load('05:01')[key]['score'],[0,1])
            self.assertEqual(load('05:01')[key]['score'],[0,1])
            get.return_value=dict(row,state='post',score=[1,2])
            self.assertEqual(load('07:50')[key]['state'],'post')
            data=load('07:55')
            self.assertEqual(get.call_count,9)
            self.assertEqual(data[key]['finalChecked'],'2030-06-01T07:55+09:00')
            self.assertEqual(load('08:00')[key]['score'],[1,2])
            self.assertEqual(get.call_count,9)
            self.assertEqual(data[key]['finishedAt'],'2030-06-01T07:50+09:00')
            self.assertEqual(data['99988007002'],other)
            self.assertEqual(data['_meta'],meta)

    def test_verified_final_is_not_erased_by_withdrawal(self):
        from matchday import fetch
        from unittest.mock import patch
        g=['2026-12-15T18:00','1','2','x7','/matches/example#3',[]]
        with patch('matchday.page',return_value={}), patch('matchday.parse',return_value=None):
            self.assertIsNone(fetch('3',g,{},dict(state='pre')))
            with self.assertRaisesRegex(ValueError,'verified final'):
                fetch('3',g,{},dict(state='post',score=[2,1]))

    def test_j1_lineup_requires_review_and_same_match(self):
        from lineups import reviewed_j1,moment
        from copy import deepcopy
        g=['2026-12-16T19:00','6582','8699','223']
        row=dict(kickoff=g[0],home=g[1],away=g[2],url='https://www.jleague.jp/match/j1/2026/121602/',
                 checked='2026-12-16T18:02+09:00',starters=[[[str(i),side+str(i)] for i in range(1,12)] for side in 'AB'])
        def check(r):return reviewed_j1('1',g,moment('2026-12-16T18:05'),{'1':r})
        self.assertTrue(check(row))
        for change in [dict(away='3'),dict(home='8699',away='6582'),dict(kickoff='2026-12-16T18:00'),
                       dict(url=row['url'].replace('121602','121502')),dict(url='https://example.org/'),
                       dict(checked='2026-12-16T18:10+09:00'),dict(checked='2026-12-15T18:01+09:00')]:
            self.assertIsNone(check(dict(row,**change)))
        dup=deepcopy(row);dup['starters'][1][3]=dup['starters'][1][4]
        self.assertIsNone(check(dup))
        dup['starters'][1].pop()
        self.assertIsNone(check(dup))

    def test_french_cup_legacy_opta(self):
        from lineups import extract
        for key,home,away,unknown in [('6839081',9831,9941,None),
                                      ('6839084',6394,7826,'homeTeam'),
                                      ('6839099',9837,8582,'awayTeam')]:
            def team(tid):
                return dict(id=tid, starters=[dict(id=tid*100+i, name='Player '+str(i),
                                                   shirtNumber=i) for i in range(1,12)])
            game=('2026-12-19T02:00',str(home),str(away),'x134','',[])
            line=dict(matchId=int(key), source='optaSdapiLegacyIntegration',
                      lineupType='standard', homeTeam=team(home), awayTeam=team(away))
            data=dict(general=dict(matchId=key,matchTimeUTCDate='2026-12-18T17:00:00Z',
                      leagueId=134,homeTeam={'id':home},awayTeam={'id':away}),
                      header={'status':{}},content={'lineup':line})
            if unknown:
                line[unknown]['starters'][0]['id']=0
                sides=extract(key,game,data)['partialXI']
                self.assertIsNone(sides[int(unknown=='awayTeam')])
                self.assertEqual(len(sides[int(unknown=='homeTeam')][1]),11)
            else:
                self.assertEqual([len(s[1]) for s in extract(key,game,data)['l']],[11,11])
            line['lineupType']='predicted'
            self.assertIsNone(extract(key,game,data))
            line.update(lineupType='standard', source='unverified')
            self.assertIsNone(extract(key,game,data))

    def test_starting_eleven_validation(self):
        from copy import deepcopy
        from lineups import extract
        def team(i):
            return dict(id=i, formation='4-3-3', starters=[
                dict(id=i*100+j, name='Player '+str(j), shirtNumber=j) for j in range(1,12)])
        game=('2026-12-15T21:00','10','20','223','',[])
        line=dict(matchId=7, source='opta', lineupType='standard', homeTeam=team(10), awayTeam=team(20))
        data=dict(general=dict(matchId=7,matchTimeUTCDate='2026-12-15T12:00:00Z',
                 leagueId=223,homeTeam={'id':10},awayTeam={'id':20}),
                 header={'status':{}},content={'lineup':line})
        self.assertEqual([len(s[1]) for s in extract('7',game,data)['l']], [11,11])
        for case in ('preview','incomplete','duplicate','opponent','clock','postponed'):
            sample=deepcopy(data)
            squad=sample['content']['lineup']
            if case=='preview': squad['isPredicted']=True
            if case=='incomplete': squad['awayTeam']['starters'].pop()
            if case=='duplicate': squad['awayTeam']['starters'][0]['id']=1001
            if case=='opponent': squad['awayTeam']['id']=30
            if case=='clock': sample['general']['matchTimeUTCDate']='2026-12-15T13:00:00Z'
            if case=='postponed': sample['header']['status']['postponed']=True
            with self.subTest(case=case):
                if case=='incomplete':
                    self.assertEqual(extract('7',game,sample)['partialXI'],[extract('7',game,data)['l'][0],None])
                else:self.assertEqual(extract('7',game,sample),'withdraw' if case=='postponed' else None)

    def test_arosa_starters_with_unknown_opponents(self):
        from matchday import fetch
        from unittest.mock import patch
        k='1000025096'
        game=['2026-12-17T05:00','474525','9906','x138','/matches/atletico-madrid-vs-arosa-sc/1hwje1ai#'+k,[]]
        def team(tid,base):
            return dict(id=tid,formation='4-4-2',starters=[dict(id=base+i,name='P'+str(i)) for i in range(11)])
        home=team(474525,10);away=team(9906,50)
        home['starters'][0]['id']=home['starters'][1]['id']=0
        away['starters'][7]=dict(id=940976,name='Lee Kang-In',shirtNumber=7)
        line=dict(matchId=k,source='optaSdapi',lineupType='standard',homeTeam=home,awayTeam=away)
        d=dict(general=dict(matchId=k,matchTimeUTCDate='2026-12-16T20:00:00Z',leagueId=138,
               homeTeam={'id':474525},awayTeam={'id':9906}),header={'status':{}},content={'lineup':line})
        players={'940976':['이강인','9906','아틀레티코','lee-kang-in'],'12':['A','474525','Home','a']}
        for state in ('pre','in','post'):
            d['header']['status']=dict(started=state!='pre',finished=state=='post',scoreStr='0 - 0')
            row=parse(k,game,d,players)
            self.assertNotIn('l',row)
            self.assertIsNone(row['partialXI'][0])
            self.assertEqual(len(row['partialXI'][1][1]),11)
            self.assertEqual([p[-1] for p in row['kr']],['명단 대기' if state=='pre' else '출전 미확인','선발'])
        from cup_reports import report
        fixture=game[:3]+['0-0',k,'16',game[4]]
        cup=report('138',fixture,d)
        self.assertEqual(cup['partialXI'],row['partialXI'])
        self.assertEqual(cup['fixture'],fixture[:4])
        self.assertNotIn('lineup',cup)
        line['isPredicted']=True
        self.assertNotIn('partialXI',parse(k,game,d,players))
        with patch('matchday.page',return_value=d):
            kept=fetch(k,game,players,row)
            self.assertEqual(kept['kr'][1][-1],'선발')
            self.assertEqual(kept['partialXI'],row['partialXI'])

    def test_dec19_fresh_prematch_xi(self):
        from matchday import fetch,moment
        from unittest.mock import patch
        g=['2026-12-19T04:30','bayern-munich','werder-bremen','ger.1','/matches/werder-bremen-vs-bayern-munchen/2u459n#5881262',[]]
        def side(tid,start):
            return dict(id=tid,starters=[dict(id=start+i,name='Player '+str(i)) for i in range(11)])
        home,away=side(9823,828159),side(8697,1100)
        def read(url,key):
            live='?live=' in url
            return dict(general=dict(matchId=5881262,leagueId=54,homeTeam=home,awayTeam=away,
                matchTimeUTCDate='2026-12-18T19:30:00Z'),header=dict(status={}),content=dict(lineup=dict(
                source='optaSdapi' if live else 'enetpulse',lineupType='standard' if live else 'predicted',
                matchId=5881262,homeTeam=home,awayTeam=away)))
        players={'828159':('김민재','9823','바이에른 뮌헨','kim-min-jae')}
        with patch('matchday.page',side_effect=read):
            for hm,role in [('01:30','명단 대기'),('03:55','선발')]:
                row=fetch('5881262',g,players,{},moment('2026-12-19T'+hm))
                self.assertEqual(row['kr'][0][-1],role)
                self.assertEqual(bool(row.get('l')),role=='선발')

    def test_reims_separate_penalties_from_regulation(self):
        import cup_reports
        k='6839099'
        g=['2026-12-19T02:00','9837','8582','x134','/matches/rouen-vs-reims/2t05vf#6839099',[]]
        status=dict(started=True,scoreStr='2 - 2',liveTime=dict(short='Pen',penalties=[1,1]))
        data=dict(general=dict(matchId=6839099,leagueId=134,homeTeam=dict(id=9837),awayTeam=dict(id=8582),
                  matchTimeUTCDate='2026-12-18T17:00:00Z'),header=dict(status=status),content={})
        live=parse(k,g,data,{})
        self.assertEqual(live['score'],[2,2])
        self.assertEqual(live['livePens'],[1,1])
        self.assertNotIn('decision',live)
        status.update(finished=True,reason=dict(short='Pen',penalties=[5,3]))
        final=parse(k,g,data,{})
        self.assertNotIn('livePens',final)
        self.assertEqual(final['score'],[2,2])
        self.assertEqual(final['decision'],dict(shootout=True,pens=[5,3]))
        self.assertEqual(cup_reports.outcome(status,[]),final['decision'])
        for bad in ([3,3],[-1,3],[5],None):
            status['reason']['penalties']=bad
            self.assertEqual(parse(k,g,data,{})['decision'],dict(shootout=True))

    def test_nice_first_half_stoppage(self):
        from matchday import fetch,moment
        from unittest.mock import patch
        g=['2026-12-19T02:00','9831','9941','x134','/matches/nice-vs-toulouse/38dxtn#6839081',[]]
        halves=dict(firstHalfStarted='18.12.2026 18:00:42',firstHalfEnded='',secondHalfStarted='')
        def read(clock,prev,hm,period=45):
            status=dict(started=True,scoreStr='1 - 0',liveTime=dict(short=clock,basePeriod=period),halfs=halves)
            data=dict(general=dict(matchId=6839081,leagueId=134,homeTeam=dict(id=9831),awayTeam=dict(id=9941),
                      matchTimeUTCDate='2026-12-18T17:00:00Z'),header=dict(status=status),content={})
            with patch('matchday.page',return_value=data):
                return fetch('6839081',g,{},prev,moment('2026-12-19T'+hm))
        first=read('47′',{},'02:46')
        self.assertEqual(first['clock'],'45+2′')
        halves['firstHalfEnded']='18.12.2026 18:47:09'
        self.assertEqual(read('HT',first,'02:48')['clock'],'HT')
        old=dict(first,clock='47′',clockDelayed=True,checked='2026-12-19T02:46+09:00')
        pause=read('HT',old,'02:54')
        self.assertEqual(pause['clock'],'HT')
        self.assertEqual(read('HT',dict(old,period=2),'02:54')['clock'],'47′')
        halves['secondHalfStarted']='18.12.2026 19:03:15'
        self.assertEqual(read('46′',pause,'03:04',90)['clock'],'46′')
        self.assertEqual(read('92′',{},'03:49',90)['clock'],'90+2′')

    def test_conference_replay(self):
        from matchday import fetch, moment, refresh_due
        from unittest.mock import patch
        def at(hm):return moment('2026-12-18T'+hm)
        for key,a,b,slug,score in [
            ('6112407','8113','10154','fc-midtjylland-vs-hajduk-split/2rcd57','0 - 0'),
            ('6112409','8687','9752','fk-crvena-zvezda-vs-trabzonspor/2t827o','0 - 1')]:
            g=['2026-12-18T05:00',a,b,'x10216','/matches/'+slug+'#'+key,[]]
            def snapshot(clock,goals=score):
                halves=dict(firstHalfStarted='17.12.2026 21:00:47',
                            secondHalfStarted='17.12.2026 22:05:50' if clock and clock!='HT' else '')
                status=dict(started=bool(clock),scoreStr=goals,liveTime=dict(short=clock),halfs=halves)
                return dict(general=dict(matchId=key,leagueId=10216,homeTeam=dict(id=a),
                            awayTeam=dict(id=b),matchTimeUTCDate='2026-12-17T20:00:00Z'),
                            header=dict(status=status),content={})
            if key=='6112407':
                with patch('matchday.page',side_effect=[snapshot(''),snapshot('5′')]) as read:
                    self.assertEqual(fetch(key,g,{},None,at('05:05'))['clock'],'5′')
                    self.assertNotEqual(read.call_args_list[0].args[0],read.call_args_list[1].args[0])
                ht=dict(state='in',clock='HT',checked=at('06:08').isoformat(),
                        htSince=at('05:50').isoformat(),score=[0,0])
                with patch('matchday.page',side_effect=[snapshot('HT'),snapshot('HT')]):
                    stuck=fetch(key,g,{},ht,at('06:10'))
                    self.assertTrue(stuck['clockDelayed'])
                    stuck['checked']=at('06:10').isoformat()
                    self.assertFalse(refresh_due(at('06:10'),g,stuck))
                    self.assertTrue(refresh_due(at('06:11'),g,stuck))
                    self.assertTrue(refresh_due(at('06:12'),g,stuck))
                with patch('matchday.page',side_effect=[snapshot('HT'),snapshot('52′')]):
                    self.assertEqual(fetch(key,g,{},stuck,at('06:12'))['clock'],'52′')
                with patch('matchday.page',side_effect=[snapshot('55′'),snapshot('60′')]):
                    self.assertEqual(fetch(key,g,{},ht,at('06:20'))['clock'],'60′')
            else:
                prev=dict(state='in',clock='61′',checked=at('06:20').isoformat(),score=[0,1])
                self.assertTrue(refresh_due(at('06:22'),g,prev))
                with patch('matchday.page',side_effect=[snapshot('56′'),snapshot('66′','1 - 1')]):
                    new=fetch(key,g,{},prev,at('06:25'))
                    self.assertEqual((new['clock'],new['score']),('66′',[1,1]))
                    self.assertFalse(new.get('clockDelayed'))

    def test_nimes_delayed_start_is_not_a_stale_feed(self):
        from matchday import fetch,moment
        from unittest.mock import patch
        game=['2026-12-19T02:00','6394','7826','x134','/matches/nimes-vs-cannes/1o7c0w#6839084',[]]
        def snap(start,long,short='13′',second=''):
            return dict(general=dict(matchId=6839084,leagueId=134,homeTeam=dict(id=6394),
                awayTeam=dict(id=7826),matchTimeUTCDate='2026-12-18T17:00:00Z'),
                header=dict(status=dict(started=True,scoreStr='1 - 0',
                    halfs=dict(firstHalfStarted='18.12.2026 '+start,secondHalfStarted=second),
                    liveTime=dict(short=short,long=long))),content={})
        def replay(first,retry,at='02:17',prev=None):
            with patch('matchday.page',side_effect=[first,retry]) as get:
                result=fetch('6839084',game,{},prev,moment('2026-12-19T'+at))
                self.assertEqual(get.call_count,2)
                self.assertFalse(any(k.startswith('_') for k in result))
                return result
        current=snap('18:04:43','12:17')
        self.assertFalse(replay(current,current).get('clockDelayed'))
        for bad in (snap('18:00:00','12:17'),snap('18:04:43','10:17'),snap('18:04:43','')):
            self.assertTrue(replay(current,bad).get('clockDelayed'))
        self.assertTrue(replay(current,current,prev=dict(state='in',clock='13′',
            checked='2026-12-19T02:14+09:00')).get('clockDelayed'))
        second=snap('18:04:43','57:17','58′','18.12.2026 19:04:43')
        self.assertFalse(replay(second,second,'03:17').get('clockDelayed'))

    def test_nimes_corrected_kickoff_goal(self):
        from matchday import refresh_clock,moment
        from unittest.mock import patch
        game=['2026-12-19T02:00','6394','7826','x134','/matches/nimes-vs-cannes/1o7c0w#6839084',[]]
        now=moment('2026-12-19T02:06')
        prev=dict(state='in',clock='5′',score=[0,0],checked='2026-12-19T02:04+09:00',
                  lastAttempt='2026-12-19T02:05+09:00',clockDelayed=True,events=[])
        first=dict(state='in',clock='2′',score=[1,0],complete=True,events=[[1,0,0,'득점','<TBD>','']])
        second=dict(first,events=[[1,0,0,'득점','Najib Bennour','']])
        def replay(retry):
            with patch('matchday.page',return_value={}) as get,patch('matchday.parse',return_value=retry):
                row=refresh_clock('6839084',game,{},prev,first,now)
                get.assert_called_once()
                return row
        row=replay(second)
        self.assertEqual((row['clock'],row['score'],row['events']),('5′',[1,0],second['events']))
        self.assertTrue(row['clockDelayed'])
        self.assertNotIn('lastAttempt',row)
        for retry in (None,dict(second,complete=False),dict(second,score=[0,0],events=[]),
                      dict(second,events=[[2,0,0,'득점','Other','']])):
            self.assertEqual(replay(retry)['score'],[0,0])

    def test_clock_recheck(self):
        from matchday import refresh_clock,moment,refresh_due
        from unittest.mock import patch
        game=['2026-12-17T05:00','474525','9906','x138','/matches/example#7',[]]
        now=moment('2026-12-17T06:36')
        prev=dict(state='in',clock='76‎’‎',score=[0,4],checked='2026-12-17T06:32+09:00')
        older=dict(state='in',clock='69′',score=[0,3])
        with patch('matchday.page',return_value={}) as get,patch('matchday.parse',return_value=older):
            kept=refresh_clock('7',game,{},prev,older,now)
            self.assertTrue(kept['clockDelayed'])
            self.assertEqual(kept['score'],[0,4])
            self.assertEqual(kept['checked'],prev['checked'])
            self.assertFalse(refresh_due(moment('2026-12-17T06:36'),game,kept))
            self.assertTrue(refresh_due(moment('2026-12-17T06:37'),game,kept))
            self.assertTrue(refresh_due(moment('2026-12-17T06:38'),game,kept))
            self.assertEqual(get.call_count,1)
        from matchday import clock_issue
        from datetime import timedelta
        for seconds,expected in [(89,''),(90,'stopped')]:
            since=(now-timedelta(seconds=seconds)).isoformat(timespec='seconds')
            self.assertEqual(clock_issue(now,dict(prev,clockSince=since),prev),expected)
        prev['clockSince']='2026-12-17T06:27+09:00'
        corrected=dict(state='in',clock='79′',score=[0,3])
        with patch('matchday.page',return_value={}) as get,patch('matchday.parse',return_value=corrected):
            self.assertEqual(refresh_clock('7',game,{},prev,dict(prev),now)['clock'],'79′')
            self.assertEqual(get.call_count,1)
            for prior,clock in [('45+1′','HT'),('HT','HT'),('HT','46′'),('90′','90+3′')]:
                self.assertFalse(refresh_clock('7',game,{},dict(prev,clock=prior),dict(prev,clock=clock),now).get('clockDelayed'))
            self.assertEqual(get.call_count,1)
            self.assertEqual(refresh_clock('7',game,{},prev,dict(prev,clock='HT'),now)['clock'],'79′')
            self.assertEqual(get.call_count,2)
        with patch('matchday.page',side_effect=TimeoutError):
            self.assertTrue(refresh_clock('7',game,{},prev,dict(prev),now)['clockDelayed'])
        with patch('matchday.page',return_value={}),patch('matchday.parse',return_value=dict(state='post',score=[0,5])):
            self.assertEqual(refresh_clock('7',game,{},prev,older,now)['state'],'post')

    def test_rounding_and_bench(self):
        for value,expected in [(8.45,8.5),(6.05,6.1),(6.86,6.9)]:
            p=dict(name='A',id=9,teamId=1,stats=[dict(stats={'rating':dict(key='rating_title',stat=dict(value=value))})])
            self.assertEqual(player_rows({'playerStats':{'9':p}},['1','2'])[0][3],expected)
        c={'lineup':{'homeTeam':{'id':1,'subs':[{'id':9}]}}}
        for state,label in [('pre','벤치'),('in','벤치'),('post','벤치 미출전')]:
            self.assertEqual(participation(c,['1','2'],{'9':['A','1','team','slug']},True,[],state)[0][0][-1],label)

    def test_focus_checks_only_the_correct_side(self):
        import matchday as m, match_window as w
        game=['2030-01-02T01:00','123','456','x88','',[]]
        other=[game[0],'111','222','x88','',[]]
        row=dict(t=game[0],a='123',b='456',c='x88',state='pre',
                 kr=[[1,'88','선수','구단','sample','명단 대기']],partialXI=[['home'],None])
        def action(stamp,clubs):
            at=m.moment(stamp)
            row['checked']=(at-m.timedelta(minutes=1)).isoformat()
            return w.check(at,{'10':game},{'10':row},'backup',clubs)
        self.assertEqual(action('2030-01-01T23:44',{'456'}),'fresh')
        self.assertEqual(action('2030-01-01T23:45',{'456'}),'collect')
        self.assertEqual(action('2030-01-02T00:52',{'111'}),'fresh')
        row['partialXI']=[None,['away']]
        self.assertEqual(action('2030-01-02T00:52',{'456'}),'fresh')
        self.assertEqual(action('2030-01-02T00:52',{'123','456'}),'collect')
        self.assertEqual(action('2030-01-02T01:00',{'456'}),'collect')
        now=m.moment('2030-01-02T01:10')
        self.assertEqual(m.collection_order(now,{'11':other,'10':game},{'456'}),['10','11'])
        game[5]=[1,0]
        self.assertEqual(w.check(now,{'10':game},{},'standby',{'456'}),'collect')
        self.assertEqual(w.check(now,{'10':game},{},'standby',set()),'closed')

    def test_missing_korean_match_and_player_are_distinct(self):
        import matchday as m
        from unittest.mock import patch
        now=m.moment('2030-01-02T01:10')
        games={'10':['2030-01-02T01:00','123','456','x88','',[]]}
        players={'88':['선수','456','구단','sample'],'89':['동료','456','구단','atlas/89']}
        row=dict(t=games['10'][0],a='123',b='456',c='x88',state='in',
                 checked='2030-01-02T01:07+09:00',partialXI=[['home'],None],
                 kr=[[1,'88','선수','구단','sample','명단 제외']])
        with patch.object(m,'read',return_value={'players':[]}):
            self.assertEqual(m.overseas_audit(now,games,{},players)['해외파 경기 누락'],['10'])
            audit=m.overseas_audit(now,games,{'10':row},players)
            for label in ['해외파 기록 누락','해외파 명단 확인 대기','해외파 실시간 확인 3분 지연']:
                self.assertEqual(audit[label],['10'])
            row['kr'].append([1,'89','동료','구단','atlas/89','벤치'])
            row['state']='post'
            self.assertFalse(any(m.overseas_audit(now,games,{'10':row},players).values()))

    def test_unresolved_fixture_does_not_stop_only_watchdog(self):
        import matchday as m,match_window as w
        from unittest.mock import patch
        now=m.moment('2030-01-02T01:10')
        players={'88':['선수','456','구단','sample']}
        f=dict(kickoff='2030-01-02T01:00:00+09:00',venue='원정',key='42')
        book={'players':[{'id':'sample','fixtures':[f]}]}
        with patch.object(m,'read',return_value=book):
            self.assertEqual(list(m.pending_fixtures(now,{},players,True)),['456'])
            self.assertFalse(m.pending_fixtures(now,{},players,True,{'42'}))
            with patch.object(w,'datetime') as dt,patch.object(w,'read',return_value={'_meta':{}}), \
                 patch.object(w,'fixtures',return_value={}),patch.object(w,'roster',return_value=players), \
                 patch.object(w,'schedule_gaps',return_value={}),patch.object(w,'run') as run, \
                 patch.dict(w.os.environ,{'GITHUB_EVENT_NAME':'backup'}):
                dt.now.return_value=now
                self.assertEqual(w.main(),0)
                f['postponed']=True
                self.assertEqual(w.main(),3)
                run.assert_not_called()

    def test_audit(self):
        from matchday import audit, moment
        from unittest.mock import patch
        now=moment("2026-12-15T18:30")
        games={key:["2026-12-15T18:00"] for key in ("1","2","3")}
        data={"1":{"state":"in","checked":"2026-12-15T18:05+09:00"},"2":{"state":"post"}}
        with patch.dict('os.environ',{'GITHUB_STEP_SUMMARY':''}), patch('builtins.print'):
            report=audit(now,games,data,{},[],[],[])
        self.assertEqual(report["경기 누락"],["3"])
        self.assertEqual(report["15분 이상 지연"],["1"])

    def test_consistency(self):
        from check41 import check,read
        from matchday import moment
        from unittest.mock import patch
        feed=read('pulse/lineups.json')
        known=set(fixtures())|set(feed['_meta']['extra'])
        key=next((k for k,v in feed.items() if k in known and v['state']=='post' and v['score']),None)
        if not key:self.skipTest('No completed match')
        feed[key]['complete']=False
        feed[key]['t']='2000-01-01T00:00'
        def source(p):
            if p=='pulse/lineups.json':return feed
            return read(p)
        with patch('check41.read',side_effect=source),patch('builtins.print'):
            report=check(moment('2026-12-15T14:00'))
        self.assertIn(['점수·득점 기록 대조',key],report['flags'])
        self.assertIn(['경기 시간·구단 불일치',key],report['flags'])

    def test_frames(self):
        from matchday import visuals
        shot=dict(x=99,y=33,min=45,minAdded=2,teamId=10,playerName='Player',eventType='Goal')
        game=dict(status=dict(utcTime='2026-10-01T17:00:00Z',finished=True,scoreStr='1 - 2'),home=dict(id=20),away=dict(id=10))
        c=dict(shotmap=dict(shots=[shot,dict(shot,x=106),dict(shot,isOwnGoal=True),dict(shot,period='PenaltyShootout')]),h2h=dict(matches=[game]))
        view=visuals(c,['10','20'],'2026-12-10T21:00')
        self.assertEqual(view['shots'],[[0,99,33,45,'Player',1,2]])
        self.assertEqual(view['h2h'],[[2,1]])
        self.assertFalse(visuals(c,['10','20'],'2026-09-01T00:00')['h2h'])

    def test_alternate(self):
        from update_leagues import page
        from unittest.mock import patch
        import json
        value={'props':{'pageProps':{'general':{'matchId':999}}}}
        fallback=('<script id="__NEXT_DATA__">'+json.dumps(value)+'</script>').encode()
        with patch('subprocess.check_output',side_effect=[b'not ready',fallback]) as fetch:
            self.assertEqual(page('/matches/test','m999')['general']['matchId'],999)
            self.assertIn('/en-GB/matches/test',fetch.call_args.args[0][-1])

    def test_events(self):
        goal=dict(type='Goal',isHome=True,time=45,overloadTime=2,player=dict(name='A'),assistInput='B')
        sub=dict(type='Substitution',isHome=False,time=50,swap=[dict(name='C',id=3),dict(name='D',id=4)])
        red=dict(type='Card',isHome=False,time=80,card='YellowRed',player=dict(name='C'))
        c={'matchFacts':{'events':{'events':[red,goal,sub,goal]}}}
        events,ok=timeline(c,[1,0])
        self.assertTrue(ok)
        self.assertEqual([e[3] for e in events],['득점','교체','경고 누적 퇴장'])
        self.assertEqual(events[0][5],'B')
        self.assertEqual(len(timeline(c,[0,0])[0]),2)
        players={'3':['C','2','club','slug']}
        self.assertEqual(participation(c,['1','2'],players,False,[],'in')[0][0][-1],'교체 출전')

    def test_data(self):
        self.assertGreater(len(roster()),0)
        self.assertGreater(len(fixtures()),0)
        p=dict(name='A',id=9,teamId=1,stats=[dict(stats={'minutes':dict(key='minutes_played',stat=dict(value=67)),'passes':dict(key='accurate_passes',stat=dict(value=4,total=5))})])
        row=player_rows({'playerStats':{'9':p}},['1','2'])[0]
        self.assertEqual(row[3:8],[None,67,80,None,None])
        self.assertEqual(player_rows({'playerStats':{'9':p}},['3','4']),[])

    def test_status(self):
        g=['2026-12-15T18:00','1','2','x7','/matches/example#3',[]]
        d=dict(general=dict(matchId=3,homeTeam=dict(id=1),awayTeam=dict(id=2),leagueId=7,matchTimeUTCDate='2026-12-15T09:00:00Z'),header={'status':{}},content={})
        self.assertEqual(parse('3',g,d,{})['state'],'pre')
        d['header']['status'].update(started=True,scoreStr='0 - 0')
        self.assertEqual(parse('3',g,d,{})['state'],'in')
        d['header']['status']['finished']=True
        self.assertEqual(parse('3',g,d,{})['state'],'post')
        with self.assertRaises(ValueError):parse('4',g,d,{})
        d['header']['status']['postponed']=True
        self.assertIsNone(parse('3',g,d,{}))

if __name__=='__main__':unittest.main()
