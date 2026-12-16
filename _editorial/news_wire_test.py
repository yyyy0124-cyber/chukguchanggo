import unittest
import news_wire as w

class Collector(unittest.TestCase):
    def test_addresses(self):
        for url in ['https://news.google.com@localhost/rss/articles/a','http://www.yna.co.kr/a',
                    'https://news.google.com/rss/search','https://www.yna.co.kr.evil.test/a']:
            self.assertFalse(w.trusted(url))

    def test_retry_history_and_quarantine(self):
        now=1800000000000
        url='https://news.google.com/rss/articles/foo'
        calls=[]
        def get(k,t):
            calls.append(k)
            if k=='world' and calls.count(k)==1:
                raise TimeoutError()
            if k!='world':
                return []
            return [dict(key=k,title='토트넘 축구 소식',ms=t,url=url,source='방송'),
                    dict(key=k,title='토트넘 축구보다 족구',ms=t,url=url+'2',source='방송')]
        first=w.collect({},now,get,lambda _:404,lambda _:None)
        self.assertEqual(len(calls),len(w.SOURCES)+1)
        self.assertEqual(len(first['rows']),1)
        self.assertEqual(first['rows'][0][7]['miss'],1)
        def down(*args):
            raise TimeoutError()
        second=w.collect(first,now+7*w.HOUR,down,lambda _:410,lambda _:None)
        self.assertEqual(second['rows'][0][:7],first['rows'][0][:7])
        self.assertEqual(second['sources']['world']['lastOK'],now)
        self.assertEqual(second['sources']['world']['samples'],[1,0])
        self.assertEqual(second['rows'][0][7]['miss'],2)
        third=w.collect(second,now+14*w.HOUR,get,lambda _:200,lambda _:None)
        self.assertEqual(third['rows'][0][7]['miss'],0)

if __name__=='__main__':
    unittest.main()
