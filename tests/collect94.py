"""Regression checks for the two stage-three collectors."""
from pathlib import Path
import sys
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'_editorial'))
from blog94 import posts
from player_results import absences


class Collect(unittest.TestCase):
    def test_blog(self):
        item = '<item><title>새 소식</title><link>https://blog.naver.com/48975_/123?fromRss=true</link><pubDate>Sat, 19 Dec 2026 12:03:23 +0900</pubDate></item>'
        rows = posts(('<rss><channel>'+item+item+item.replace('48975_', 'other')+'</channel></rss>').encode())
        self.assertEqual([x['url'] for x in rows], ['https://blog.naver.com/48975_/123'])
        self.assertEqual(rows[0]['published'], '2026-12-19T12:03:23+09:00')

    def test_absence(self):
        g = dict(t='2026-12-19T21:00', names=['서울','제주'], state='post',
                 out=[[1,'12','player','부상','','']])
        history = absences({}, {'77':g}, {'12'})
        self.assertEqual(history, {'77':{'12':['2026-12-19','서울','부상']}})
        self.assertEqual(absences(history, {'77':g}, {'12'}), history)
        self.assertEqual(absences(history, {'77':dict(g,stats=[[1,'12','player',7.1,10]])}, {'12'}), {})
        self.assertEqual(absences(history, {'77':dict(g,out=[])}, {'12'}), {})
        self.assertEqual(absences({}, {'77':dict(g,state='pre')}, {'12'}), {})
        self.assertEqual(absences({}, {'77':g}, {'11'}), {})


if __name__ == '__main__':
    unittest.main()
