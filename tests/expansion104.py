"""Cross-check search links, home/away order and rejected feed updates."""
from collections import defaultdict
from pathlib import Path
import json,sys,unittest
from datetime import datetime,timezone
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'_editorial'))
import search104 as search,guard104 as guard

class Expansion(unittest.TestCase):
    def test_pairs(self):
        d=defaultdict(dict)
        search.history(d,'red','blue','2024-05-01',False,[2,0])
        search.history(d,'blue','red','2024-05-01',True,[2,0])
        search.history(d,'blue','red','2024-05-02',True,[None,0])
        self.assertEqual(dict(d),{'blue--red':{'2024-05-01':['blue',2,0]}})
    def test_index(self):
        info=search.read(root/'records/lookup104.json')
        self.assertEqual(set(info['players']),set(search.read(root/'records/routes104.json')))
        self.assertEqual(set(info['duels']),set(search.read(root/'records/duels104.json')))
        for name,key in [('appearances','players'),('schedule','teams'),('duels','duels')]:
            for slug in info[key]:
                doc=(root/'records'/name/slug/'index.html').read_text(encoding='utf8')
                self.assertNotIn('None',doc)
                self.assertIn('/records/'+name+'/'+slug+'/',doc)
    def test_rejection(self):
        now=datetime.fromisoformat('2026-12-20T16:00+09:00')
        g=dict(t='2026-12-20T15:10',a='home',b='away',state='in')
        a={'_meta':{'discovered':'2026-12-20'},'1':g}
        guard.matches(a,a,now)
        for new in [{},dict(a,other=1,**{'2':g}),{**a,'1':dict(g,complete=True,state='post',score=[None,0])},{'_meta':a['_meta'],'2':g}]:
            with self.assertRaises(ValueError):guard.matches(a,new,now)
if __name__=='__main__':unittest.main()
