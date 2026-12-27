"""Regression cases for registration changes and personal calendars."""
from copy import deepcopy
from datetime import datetime, timedelta
from unittest import TestCase, main
import contracts159 as c
import tracking97
from player_calendar159 import project, schedule, verified, validate, KST

NOW = datetime(2026,12,27,12,tzinfo=KST)
TODAY = NOW.date().isoformat()


def game(key, when, code='132', sides=('11','22')):
    return [when,*sides,'x'+code,'/matches/first-vs-second/x#'+key,[],['One','Two'],'FA Cup']


def profile():
    return {'id':'one','name':'선수','club':'원소속팀','fixtures':[],
            'form':{'games':[{'date':'2026-12-05','opponent':'상대','score':'1–0'}]}}


class RegistrationTests(TestCase):
    def test_explicit_no_team_does_not_revive_former_club(self):
        p=['선수','11']
        data=dict(id=1,primaryTeam=None,careerHistory={},transfers=[])
        raw=tracking97.registration('1',p,data,None,NOW)
        self.assertEqual(c.resolve('1','11',raw,TODAY)['status'],'pending')
        with self.assertRaises(ValueError):
            tracking97.registration('1',p,{'id':1},None,NOW)

    def test_both_official_decisions_beat_old_team_until_renewal(self):
        for pid,tid in [('1109166','1427963'),('253836','130394')]:
            reg=dict(team=tid,contractEnd='2026-12-31')
            state=c.resolve(pid,tid,reg,TODAY)
            self.assertEqual(state['status'],'out_of_contract')
            self.assertNotIn('clubId',state)
            self.assertTrue(state['source'].startswith('https://www.'))
            self.assertFalse(c.eligible(dict(reg,**state),tid,TODAY))
            reg.update(contractEnd='2027-12-31')
            active=c.resolve(pid,tid,reg,TODAY,state)
            self.assertEqual((active['kind'],active['clubId']),('renewal',tid))
            self.assertEqual(c.resolve(pid,tid,reg,'2028-01-01')['status'],'out_of_contract')

    def test_active_loan_has_its_own_end_date(self):
        d={'id':1,'primaryTeam':{'teamId':11,'onLoan':True},'contractEnd':{'utcTime':'2029-06-30'},
           'careerHistory':{'careerItems':{'senior':{'teamEntries':[
               dict(participantId=1,teamId=11,active=True,startDate='2026-07-01',endDate='2026-12-31'),
               dict(participantId=1,teamId=11,active=False,endDate='2025-12-31')]}}}}
        reg=tracking97.registration('1',['가','11'],d,None,NOW)
        self.assertEqual(c.resolve('1','11',reg,TODAY)['until'],'2026-12-31')
        self.assertEqual(c.resolve('1','11',reg,'2027-01-01')['status'],'pending')
        with self.assertRaises(ValueError):c.evidence('2',d,None,TODAY)
        del d['careerHistory']
        self.assertEqual(c.evidence('1',d,reg,TODAY)['loanEnd'],'2026-12-31')

    def test_return_requires_current_team_and_completed_loan(self):
        d={'id':1,'primaryTeam':{'teamId':22,'teamName':'Parent','onLoan':False},
           'careerHistory':{'careerItems':{'senior':{'teamEntries':[
               dict(participantId=1,teamId=11,active=False,endDate='2026-12-26'),
               dict(participantId=1,teamId=22,active=True,startDate=TODAY,
                    transferType={'localizationKey':'transfer_type_back_from_loan'})]}}}}
        raw=dict(team='22',**c.evidence('1',d,None,TODAY))
        self.assertEqual(c.resolve('1','11',raw,TODAY)['kind'],'return')
        self.assertEqual(c.resolve('1','11',raw,'2026-12-26')['status'],'pending')

    def test_transfer_pending_then_confirmed_preserves_games(self):
        p=profile()
        old=deepcopy(p['form'])
        ids={'one':['1','원소속팀','11']}
        raw={'team':'22','name':'Two'}
        feed={'_meta':{'registrations':{'1':raw},'clubGames':{
            '50':game('50','2027-01-02T12:00',sides=('11','33')),
            '51':game('51','2027-01-17T12:00',sides=('22','44'))}}}
        project([p],{},ids,feed,{},NOW)
        self.assertEqual(p['registration']['status'],'pending')
        self.assertEqual(p['fixtures'],[])
        d={'id':1,'primaryTeam':{'teamId':22,'teamName':'Two'},
           'transfers':[{'fromClubId':11,'toClubId':22,'transferDate':TODAY}]}
        raw.update(c.evidence('1',d,None,TODAY))
        project([p],{},ids,feed,{'22':'새 구단'},NOW)
        self.assertEqual(ids['one'],['1','새 구단','22'])
        self.assertEqual([g['key'] for g in p['fixtures']],[51])
        self.assertEqual(p['form'],old)
        snapshot=deepcopy(p)
        project([p],{},ids,feed,{'22':'새 구단'},NOW)
        self.assertEqual(snapshot,p)
        self.assertEqual(c.resolve('1','22',dict(team='11',name='One',since='2023-01-01',origin='22'),TODAY,p['registration'])['status'],'pending')

    def test_inactive_atlas_player_cannot_get_fallback(self):
        p=dict(profile(),id='253836',team=130394,fixtures=[{'kickoff':'2027-02-22T07:00:00+09:00'}])
        atlas={'name':'선수','profile':{'team':130394,'next':['2027-02-22',1,2,4]},'stats':[5,0,0,200]}
        project([p],{'253836':atlas},{},{'_meta':{'registrations':{'253836':{'team':'130394'}}}},{},NOW)
        self.assertNotIn('next',atlas['profile'])
        self.assertEqual(p['fixtures'],[])
        self.assertEqual(atlas['stats'],[5,0,0,200])
        self.assertEqual(atlas['registration'],p['registration'])


class PersonalCalendarTests(TestCase):
    def test_unknown_clock_never_enters_timed_player_schedule(self):
        key='50'
        entry={'id':50,'home':{'id':11,'name':'A'},'away':{'id':22,'name':'B'},
               'status':{'utcTime':'2027-01-17'},'tournament':{'leagueId':132,'name':'FA Cup'},
               'pageUrl':'/matches/team-a-vs-team-b/abc#50'}
        def source(url,token):
            tid=token[4:]
            doc={'details':{'id':tid},'fixtures':{'allFixtures':{'fixtures':[entry]}}}
            return {'fallback':{'team-'+tid:doc}}
        players={'1':['선수1','11'],'2':['선수2','22']}
        states,dates={},{}
        rows,blocked,failed=tracking97.scan(NOW,players,source,states,dates)
        self.assertEqual((rows,blocked,failed),({}, {key},set()))
        self.assertEqual(states,{key:'tbd'})
        self.assertEqual(dates,{key:['2027-01-17','11','22','132',['A','B'],'FA Cup']})
        self.assertFalse(verified({'extra':{key:game(key,'2027-01-17')}},NOW))
        meta=dict(statuses159=states,provisional165=dates)
        saved,kept={},{}
        tracking97.retain_unconfirmed(meta,NOW,{}, {},saved,kept)
        self.assertEqual((saved,kept),(states,dates))
        entry['status']={'utcTime':'2027-01-17T15:30:00Z','matchTimeTbd':True}
        state,dates={},{}
        tracking97.scan(NOW,players,source,state,dates)
        self.assertEqual(dates[key][0],'2027-01-18')
        del entry['status']['matchTimeTbd']
        state,dates={},{}
        rows,blocked,failed=tracking97.scan(NOW,players,source,state,dates)
        tracking97.retain_unconfirmed(meta,NOW,{},rows,state,dates)
        self.assertEqual((blocked,state,dates),(set(),{},{}))
        self.assertEqual(rows[key][0],'2027-01-18T00:30')

    def test_conflicting_player_feed_is_rejected_before_publishing(self):
        p=profile()
        p['registration']=dict(status='active',clubId='11')
        p['fixtures']=schedule(p,p['registration'],{'1':game('1','2027-01-01T00:00')},set(),{},NOW,{})
        validate([p],{})
        p['fixtures'].append(dict(p['fixtures'][0],key=2))
        with self.assertRaises(ValueError):validate([p],{})
        p['registration']=dict(status='pending')
        with self.assertRaises(ValueError):validate([p],{})

    def test_30_day_boundary_cups_and_removed_competitions(self):
        end=NOW+timedelta(days=30)
        fmt=lambda d:d.isoformat()[:16]
        data={'extra':{'1':game('1',fmt(end),'489'),'2':game('2',fmt(end+timedelta(minutes=1))),
                       '3':game('3',fmt(end),'134'),'4':game('4',fmt(end),'137'),
                       '5':game('9',fmt(end))},'statuses159':{'4':'tbd'},
              'clubGames':{'6':game('6','2027-01-09T21:15')}}
        rows=verified(data,NOW)
        self.assertEqual(set(rows),{'1','6'})
        p=profile()
        full=schedule(p,dict(status='active',clubId='11'),rows,set(),{},NOW,{})
        self.assertEqual([g['competition'] for g in full],['잉글랜드 FA컵','친선경기'])
        limited=schedule(p,dict(status='active',clubId='11',until='2027-01-09'),rows,set(),{},NOW,{})
        self.assertEqual([x['key'] for x in limited],[6])

    def test_fixture_time_change_replaces_stale_broadcast_and_handles_withdrawal(self):
        p=profile()
        active=dict(status='active',clubId='11')
        rows={'50':game('50','2027-01-02T12:00')}
        p['fixtures']=schedule(p,active,rows,set(),{},NOW,{})
        p['fixtures'][0]['broadcast']={'name':'옛 편성'}
        self.assertEqual(schedule(p,active,{},set(),{},NOW,{}),p['fixtures'])
        rows['50'][0]='2027-01-03T13:00'
        moved=schedule(p,active,rows,set(),{},NOW,{})
        self.assertEqual(len(moved),1)
        self.assertEqual(moved[0]['kickoff'],'2027-01-03T13:00:00+09:00')
        self.assertIsNone(moved[0]['broadcast'])
        self.assertEqual(schedule(p,active,{}, {'50'}, {},NOW,{}),[])
        rows['50'][2]='77'
        with self.assertRaises(ValueError):schedule(p,active,rows,set(),{},NOW,{})

    def test_only_exact_club_and_day_match_team_source(self):
        row={'id':50,'home':{'id':11,'name':'A'},'away':{'id':22,'name':'B'},
             'status':{'utcTime':'2027-01-25T14:00:00Z'},'tournament':{'leagueId':132,'name':'FA Cup'},
             'pageUrl':'/matches/team-a-vs-team-b/abc#50'}
        doc={'details':{'id':11},'fixtures':{'allFixtures':{'fixtures':[row]}}}
        self.assertIn('50',tracking97.schedule('11',doc,NOW)[0])
        for flag,expected in [('postponed','postponed'),('cancelled','cancelled'),('matchTimeTbd','tbd'),('matchDateTbd','pending')]:
            states={}
            row['status'][flag]=True
            self.assertEqual(tracking97.schedule('11',doc,NOW,states),({}, {'50'}))
            self.assertEqual(states['50'],expected)
            del row['status'][flag]
        row['status']['utcTime']='2027-01-26T03:01:00Z'
        self.assertEqual(tracking97.schedule('11',doc,NOW),({},set()))


if __name__ == '__main__':
    main()
