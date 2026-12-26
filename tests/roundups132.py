"""Offline checks for KST period boundaries, corrections and published roundups."""
from datetime import date
from html import unescape
from pathlib import Path
import json
import re
import sys
import unittest
from unittest.mock import patch
from urllib.parse import urlsplit

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'_editorial'))
import roundups132 as book


class Roundups(unittest.TestCase):
    player=dict(id='test',name='선수',club='소속팀',games=[])
    game=dict(date='2026-12-05',id='123',opponent='상대',competition='리그',score='1–0',
              status='선발',minutes=90,goals=1,source='https://www.fotmob.com/match/123')

    def merge(self,history,reviewed=(),old=()):
        with patch.object(book,'TODAY','2026-12-26'):
            return book.merge(old,dict(self.player,games=reviewed),history,[],'1')

    def test_korean_monday_and_month_boundaries(self):
        games=[{'date':d} for d in ['2026-12-27','2026-12-28','2027-01-01','2027-01-03','2027-01-04']]
        periods=book.intervals(games)
        self.assertEqual(periods['week',date(2026,12,28)],games[1:4])
        self.assertEqual(periods['month',date(2027,1,1)],games[2:])
        path,label,end=book.period('week',date(2026,12,28))
        self.assertEqual(path,'/records/roundups/week/2026-12-28/')
        self.assertIn('2027년 1월 3일',label)
        self.assertEqual(end,date(2027,1,3))
        self.assertEqual(book.period('month',date(2028,2,1))[2],date(2028,2,29))

    def test_reject_invalid_incomplete_international_and_future(self):
        for change in [dict(date='2026-12-27'),dict(date='2026-11-31'),dict(state='in'),
                       dict(complete=False),dict(fastSource='fast'),dict(status='벤치'),
                       dict(national=True),dict(competition='International Friendly'),
                       dict(competition='월드컵'),dict(source='javascript:void(0)'),
                       dict(score='0–1'),dict(score=''),dict(id='../9')]:
            with self.subTest(change=change):
                self.assertEqual(self.merge([dict(self.game,**change)]),[])

    def test_fixture_corrections_override_old_and_duplicate_rows(self):
        rows=self.merge([self.game,self.game],[dict(self.game,date='2026-12-06',stats={'minutes':78})])
        self.assertEqual([(r['date'],r['minutes']) for r in rows],[('2026-12-06',78)])
        self.assertEqual(self.merge([self.game],[dict(self.game,status='벤치 미출전')],rows),[])
        self.assertEqual(self.merge([],old=rows),rows)

    def test_stats_do_not_invent_zeroes(self):
        rows=self.merge([dict(self.game,minutes=0,rating=0,goals=None)])
        for key in ('goals','minutes','rating','assists'):
            self.assertNotIn(key,rows[0])
        self.assertEqual(book.total(rows+[{'goals':0}],'goals','골'),'미확인')
        self.assertEqual(book.total(rows+[{'goals':1}],'goals','골'),'1골 이상')
        self.assertEqual(book.total([{'goals':0}],'goals','골'),'0골')

    def test_detail_link_requires_exact_active_report(self):
        row=self.merge([self.game])[0]
        self.assertEqual(book.destination(row,{('other','123')}),row['source'])
        self.assertEqual(book.destination(row,{('test','123')}),'/players/analysis/?player=test&game=123')

    def test_published_pages_match_archive(self):
        directory=ROOT/'records/roundups'
        groups=json.loads((directory/'appearances.json').read_text(encoding='utf8'))
        rows=[g for items in groups.values() for g in items]
        self.assertEqual(len(rows),len({(g['player'],g['date']) for g in rows}))
        self.assertEqual(len(rows),len({(g['player'],g['match']) for g in rows}))
        self.assertTrue(all(book.dated(g['date']) and g['status'] in book.ACTIVE for g in rows))
        periods=book.intervals(rows)
        listing=(directory/'index.html').read_text(encoding='utf8')
        for path in directory.rglob('index.html'):
            html=path.read_text(encoding='utf8')
            self.assertIn('data-results',html)
            self.assertIn('period132.css',html)
            for link in re.findall(r'href="(/[^"]+)"',html):
                dest=ROOT/urlsplit(unescape(link)).path.lstrip('/')
                if dest.is_dir():dest=dest/'index.html'
                self.assertTrue(dest.is_file(),(path,link))
            if path.parent==directory:continue
            kind=path.parent.parent.name
            day=date.fromisoformat(path.parent.name+('-01' if kind=='month' else ''))
            games=periods[kind,day]
            self.assertIn(book.period(kind,day)[0],listing)
            self.assertEqual(html.count('class="list132"'),len(book.by_player(games)))
            self.assertIn(f'출전 횟수<strong>{len(games)}회</strong>',html)
            for key,title,unit in [('goals','득점','골'),('assists','도움','도움')]:
                self.assertIn(title+'<strong>'+book.total(games,key,unit)+'</strong>',html)


if __name__=='__main__':unittest.main()
