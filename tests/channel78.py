"""Both channel shelves must survive a run of Shorts or an incomplete upstream response."""
from pathlib import Path
import sys, json
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'_editorial'))
import youtube78 as yt

live=json.loads(yt.TARGET.read_text('utf8'))
assert live['channel']==yt.CHANNEL
for tab in yt.TABS:
    assert 2<=len(live[tab])<=yt.LIMIT
    assert all(v==yt.video(v['id'],v['title'],v.get('duration')) for v in live[tab])
ids=[v['id'] for tab in yt.TABS for v in live[tab]]
assert len(set(ids))==len(ids)
assert yt.combine(live,{})==live
shorts=[dict(id='s'+str(i).zfill(10),title='쇼츠') for i in range(15)]
feed={'rss':{'videos':[],'shorts':shorts}}
updated=yt.combine(live,feed)
assert updated['videos']==live['videos'] and updated['shorts']==(shorts+live['shorts'])[:yt.LIMIT]
assert yt.combine(updated,feed)==updated
new=dict(id='abcdefghijk',title='새 롱폼',duration='12:02')
latest=yt.combine(updated,{'videos':[new,new]})
assert latest['videos'][0]==new and latest['videos'][1]==live['videos'][0]
assert latest['shorts']==updated['shorts']
def entry(channel,video,path):
    return ('<entry><channelId>'+channel+'</channelId><videoId>'+video+
        '</videoId><title>영상</title><link href="https://www.youtube.com/'+path+video+'"/></entry>')
parsed=yt.rss('<feed>'+entry('another',new['id'],'watch?v=')+
              entry(yt.CHANNEL,new['id'],'watch?v=')+entry(yt.CHANNEL,shorts[0]['id'],'shorts/')+'</feed>')
assert len(parsed['videos'])==len(parsed['shorts'])==1
assert parsed['videos'][0]['id']==new['id'] and parsed['shorts'][0]['id']==shorts[0]['id']
print('Channel identity, mixed video links, duplicates and Shorts-only recovery passed')
