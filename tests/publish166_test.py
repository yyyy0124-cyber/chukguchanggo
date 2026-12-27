"""Exercise the actual publishers on disposable local remotes without network access."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import textwrap
import unittest

ROOT = Path(__file__).resolve().parents[1]
BASH = (Path(shutil.which('git')).resolve().parents[1]/'bin/bash.exe' if os.name == 'nt' else shutil.which('bash'))
NOW = 1800000000000

# Use the real collector's eligibility, guard, and coverage decisions. Replace
# only the data sources, clock, and rendering of the synthetic headlines.
NEWS = """
import json, sys
from pathlib import Path
import synthetic as wire
n = Path('calls').read_text().count('x')
wire.time.time=lambda:1800000000 + n*10
wire.SOURCES={'world':None,'market':None}
wire.published=lambda:[]
wire.audit=lambda rows:dict(checked=0,category=0,names=0,outlets=0,review=[])
wire.update_desk=lambda data:None
def collect(old,now,scope,event,**kw):
    with open('calls','a') as f:f.write('x')
    old['at']=now
    old['rows'].append(Path('news-filters.js').read_text())
    old['direct']={}
    for row in old['sources'].values():row.update(lastOK=now,ok=True)
    if Path('stale').exists():old['sources']['world']['lastOK']=1
    return old
wire.refresh=collect
sys.exit(wire.main())
"""


def feed(at, title, world=None):
    return json.dumps(dict(at=at,rows=[title],sources={
        'world':dict(lastOK=world or at),'market':dict(lastOK=at)}))


class Race(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        temp = Path(scratch.name).resolve()
        self.job = temp/'job'
        self.job.mkdir()
        self.upstream = temp/'upstream.git'
        self.env = {k:v for k,v in os.environ.items() if not k.startswith(('GIT_','GITHUB_'))}
        self.env.update(GIT_CONFIG_GLOBAL=str(temp/'gitconfig'),GIT_CONFIG_NOSYSTEM='1',
                        GIT_ALLOW_PROTOCOL='file',GIT_TERMINAL_PROMPT='0',GITHUB_REF='refs/heads/main',
                        GITHUB_EVENT_NAME='schedule',GITHUB_STEP_SUMMARY='summary',GIT_PAGER='cat')
        self.git('init','-q','--bare','-b','main',str(self.upstream))
        self.git('init','-q','-b','main')
        self.git('config','user.name','test')
        self.git('config','user.email','test@example.invalid')
        self.git('config','core.autocrlf','false')
        self.git('remote','add','origin',str(self.upstream))
        for name in ['publish166.sh','publish_news.sh','guard104.py','outputs166.py','refresh_open_matches.sh']:
            path='_editorial/'+name
            self.write(path,(ROOT/path).read_text('utf8'))
        self.write('_editorial/synthetic.py',(ROOT/'_editorial/news_wire.py').read_text('utf8'))
        self.write('_editorial/news_wire.py',NEWS)
        for stub in ['blog94.py','youtube78.py']:
            self.write('_editorial/'+stub,'pass\n')
        self.write('news/wire.json',feed(NOW-3600000,'original'))
        self.write('news-filters.js','old-filter')
        for name in ['blog','youtube','feed34']:
            self.write('news/'+name+'.json','[]')
        self.write('calls','')
        self.write('bin/python3','#!/bin/bash\nexec "'+Path(sys.executable).as_posix()+'" "$@"\n')
        (self.job/'bin/python3').chmod(0o755)
        self.commit('base')
        self.git('push','-q','origin','HEAD:main')
        self.git('checkout','--detach','-q')

    def git(self,*args):
        return subprocess.check_output(['git',*args],cwd=self.job,env=self.env,text=True,encoding='utf8').strip()

    def write(self,name,text):
        p=self.job/name
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_bytes(text.encode())

    def commit(self,name):
        self.git('add','.')
        self.git('commit','-qm',name)

    def remote(self,name):
        return self.git('--git-dir='+str(self.upstream),'show','main:'+name)

    def advance(self,files):
        base=self.git('rev-parse','HEAD')
        for file,value in files.items():self.write(file,value)
        self.commit('competing collection')
        self.git('push','-q','origin','HEAD:main')
        self.git('checkout','-q','--detach',base)

    def run_script(self,script='source _editorial/publish_news.sh',code=0):
        result=subprocess.run([str(BASH),'--noprofile','--norc','-c',
            'export PATH="$PWD/bin:$PATH"; sleep(){ :; }\n'+script],cwd=self.job,env=self.env,
            text=True,encoding='utf8',errors='replace',stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=60)
        self.assertEqual(result.returncode,code,result.stdout)
        return result.stdout

    def test_automatic_video_shelves_and_sitemap_publish_together(self):
        # Use the real static page generators. Only the network and cross-topic
        # classifier are stubbed, just as the news sources are above.
        for name in ('discovery173.py','videos173.py'):
            source=(ROOT/'_editorial'/name).read_text('utf8')
            self.write('_editorial/'+name,source.replace("items(read('news/youtube.json'),catalog())",
                                                        "items(read('news/youtube.json'),{})"))
        self.write('_editorial/video_notes173.json','{}')
        self.write('records/archive.json','{}')
        self.write('records/links103.json','{"articles":[]}')
        self.write('sitemap.xml','<urlset>\n</urlset>\n')
        for shelf in ('long','shorts'):
            path='videos/'+shelf+'/index.html'
            self.write(path,(ROOT/path).read_text('utf8'))
        self.write('_editorial/youtube78.py',textwrap.dedent("""
            from pathlib import Path
            import json
            CHANNEL='demo'
            TABS=('videos','shorts')
            if __name__=='__main__':
                feed=dict(channel=CHANNEL,videos=[dict(id='_ABC1234567',title='Test film')],
                          shorts=[dict(id='abcde123456',title='Test short')])
                Path('news/youtube.json').write_text(json.dumps(feed),encoding='utf8')
        """))
        self.commit('install watch pages in local fixture')
        self.git('push','-q','origin','HEAD:main')
        self.run_script()
        for slug,section in [('v_ABC1234567','long'),('abcde123456','shorts')]:
            route='videos/'+slug+'/'
            self.assertIn(route,self.remote('sitemap.xml'))
            self.assertIn(route,self.remote('videos/'+section+'/index.html'))
            self.assertIn(route,self.remote(route+'index.html'))

    def test_newer_snapshot_wins_without_reporting_a_failed_job(self):
        newest=feed(NOW+3000,'newer')
        self.advance({'news/wire.json':newest,'news/youtube.json':'["newer clip"]'})
        out=self.run_script('source _editorial/publish_news.sh --backup')
        self.assertIn('::warning::collection166 news superseded',out)
        self.assertEqual(self.remote('news/wire.json'),newest)
        self.assertEqual(self.remote('news/youtube.json'),'["newer clip"]')
        self.assertEqual((self.job/'calls').read_text(),'x')

    def test_market_only_winner_requires_a_fresh_general_collection(self):
        self.advance({'news/wire.json':feed(NOW+3000,'newer market',NOW-3600000),
                      'news-filters.js':'fresh-filter','news/feed34.json':'["manual"]'})
        out=self.run_script()
        self.assertIn('::warning::collection166 news refresh',out)
        winner=json.loads(self.remote('news/wire.json'))
        self.assertEqual(winner['rows'],['newer market','fresh-filter'])
        self.assertEqual(winner['at'],NOW+10000)
        self.assertEqual(self.remote('news/feed34.json'),'["manual"]')
        self.assertEqual((self.job/'calls').read_text(),'xx')

    def test_unrelated_change_does_not_repeat_collection_even_with_lost_ack(self):
        self.advance({'other':'retain'})
        out=self.run_script("""
git(){ command git "$@" || return $?; if [[ "$1" == push ]]; then return 1; fi; }
source _editorial/publish_news.sh""")
        self.assertIn('::warning::collection166 news retry',out)
        self.assertIn('collection166 news published',out)
        self.assertEqual(self.remote('other'),'retain')
        self.assertEqual(json.loads(self.remote('news/wire.json'))['at'],NOW)
        self.assertEqual((self.job/'calls').read_text(),'x')

    def test_persistent_failure_does_not_advance_remote(self):
        out=self.run_script("""
git(){ if [[ "$1" == push ]]; then echo refused; return 1; fi; command git "$@"; }
source _editorial/publish_news.sh""",1)
        self.assertEqual(out.count('refused'),3)
        self.assertEqual(out.count('::warning::collection166 news transport'),2)
        self.assertIn('::error::collection166 news failed',out)
        self.assertEqual(json.loads(self.remote('news/wire.json'))['rows'],['original'])

    def test_stale_source_is_rejected_even_if_global_time_advances(self):
        self.write('stale','1')
        self.assertIn('Older news source',self.run_script(code=1))
        self.assertEqual(json.loads(self.remote('news/wire.json'))['rows'],['original'])

    def test_preflight_does_not_publish(self):
        self.env['GITHUB_REF']='refs/heads/preflight/site'
        self.run_script()
        self.assertEqual(json.loads(self.remote('news/wire.json'))['rows'],['original'])

    def workflow(self,label):
        workflow=(ROOT/'.github/workflows/lineups.yml').read_text('utf8')
        block=workflow.split('- name: '+label,1)[1].split('run: |',1)[1].split('\n      - name:',1)[0]
        return textwrap.dedent(block)

    def match_inputs(self):
        for path in ['pulse/lineups.json','pulse/quality41.json','players/overseas.json',
                     'players/atlas/pool.json','players/coverage.json','_editorial/korean_ids.json',
                     'teams/data41/subscriptions/index.json','players/test/index.html','pulse/history/absences94.json']:
            self.write(path,'pre')
        for name in ['guard104','live146','player_results','recovery166','club_calendar','player_calendar159']:
            self.write('_editorial/'+name+'.py','pass\n')
        self.write('_editorial/profile133.cjs',"if(process.argv.includes('--paths'))console.log('players/test/index.html')")
        self.write('_editorial/consistency133.cjs','')
        self.env['RUNNER_TEMP']=str(self.job.parent)

    def test_lineup_race(self):
        self.match_inputs()
        self.write('_editorial/matchday.py',"""from pathlib import Path
p=Path('pulse/lineups.json')
assert p.read_text()=='backup'
p.write_text('{"status":"backup+fresh"}')
""")
        self.write('_editorial/check41.py',"assert 'backup+fresh' in open('pulse/lineups.json').read()")
        self.commit('before kickoff')
        self.advance({'pulse/lineups.json':'backup','different-file':'keep'})
        self.write('pulse/lineups.json','{"status":"stale"}')
        out=self.run_script(self.workflow('Save verified changes'))
        self.assertIn('collection166 matches refresh',out)
        self.assertEqual(json.loads(self.remote('pulse/lineups.json'))['status'],'backup+fresh')
        self.assertEqual(self.remote('different-file'),'keep')

    def test_standby_uses_the_latest_verified_match(self):
        self.match_inputs()
        self.write('_editorial/match_window.py',"""from pathlib import Path
import json
p=Path('pulse/lineups.json')
p.write_text(json.dumps({'status':p.read_text()+'+checked'}))
""")
        self.write('_editorial/check41.py','pass\n')
        self.commit('before kickoff')
        self.advance({'pulse/lineups.json':'new score'})
        out=self.run_script('bash _editorial/refresh_open_matches.sh standby')
        self.assertIn('collection166 standby refresh',out)
        self.assertEqual(json.loads(self.remote('pulse/lineups.json'))['status'],'new score+checked')

    def test_club_refresh_uses_new_inputs_even_if_output_files_did_not_change(self):
        self.match_inputs()
        self.write('_editorial/match_window.py',"print('playing')")
        self.write('_editorial/clubs41.py',"""from pathlib import Path
import json
Path('teams/data41/overseas166.json').write_text(json.dumps({'club':Path('players/coverage.json').read_text()}))
""")
        self.write('pulse/state.js','')
        self.write('pulse/cups.json','')
        self.commit('club files')
        self.advance({'players/coverage.json':'changed team'})
        out=self.run_script(self.workflow('Update club records when a new day begins'))
        self.assertIn('collection166 clubs refresh',out)
        self.assertEqual(json.loads(self.remote('teams/data41/overseas166.json'))['club'],'changed team')

    def test_undeclared_output_stops_before_the_first_write(self):
        self.write('unrelated','private')
        self.commit('unexpected file')
        self.run_script('source _editorial/publish166.sh; publish166 news news/wire.json',1)
        self.assertFalse(self.git('--git-dir='+str(self.upstream),'ls-tree','main','--','unrelated'))

    def test_directory_add_rejects_unrelated_partial_and_deleted_files(self):
        base=self.git('rev-parse','HEAD')
        for path,content in [('teams/data41/private-notes.json','{}'),
                             ('teams/data41/subscriptions/players165.json','{"events":'),
                             ('teams/data41/subscriptions/9773.ics','BEGIN:VCALENDAR'),
                             ('teams/data41/overseas166.json','')]:
            self.write(path,content)
            self.commit('incomplete batch')
            self.run_script('source _editorial/publish166.sh; publish166 clubs teams/data41',1)
            self.git('checkout','--detach','-q',base)
        self.git('rm','--cached','-q','--','news/wire.json')
        self.git('commit','-qm','missing feed')
        self.run_script('source _editorial/publish166.sh; publish166 news news/wire.json',1)
        self.assertEqual(self.git('--git-dir='+str(self.upstream),'rev-parse','main'),base)


if __name__=='__main__':
    unittest.main()
