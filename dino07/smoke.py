from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':844,'height':390})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
 from threading import Thread
 class Handler(SimpleHTTPRequestHandler):
  def log_message(self,*args): pass
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
 Thread(target=server.serve_forever,daemon=True).start()
 p.goto('http://127.0.0.1:'+str(server.server_port)+'/index.html')
 e=p.evaluate
 e("data.settings.reduce=true;start(stages[16]);")
 e("""()=>{let s=session;s.groups=[{type:'boss',start:0,end:5,ids:[14,14,14,14,14]}];s.queue=s.queue.slice(0,5);battle(false)}""")
 for i in range(5):
  e("answer(session.queue[session.index].answer)")
  if i==2:assert e('session.groups[0].rage')
  if i==3:assert e('session.groups.length===2')
  e("if(session.index<5)battle(false)")
 assert e("session.results.length===5")
 e('home();resume()')
 assert e("data.cleared.includes(17)")
 assert not errors,errors
 print('battle ok')

 e("data.dex=[0,1,2,3,4,5,6,7];tab='dino';dex()")
 p.locator('[data-creature="2"]').click()
 p.locator('[data-book="fav"]').click()
 p.locator('[data-book="ally"]').click()
 assert e('journal().ally===2&&record(2).fav')
 e('start(stages[0]);answer(session.choice.find(n=>n!==1))')
 assert e('session.lives===3&&!session.guard')
 e('battle(false);answer(session.queue[0].answer)')
 assert e('record(2).xp===1')
 e('dex()')
 p.screenshot(path='/tmp/dex.png')
 assert not errors,errors
 print('collection ok')

 e("data.cleared=[1,2,3,4];data.fossils=[1,2,3,4];map()")
 p.screenshot(path='/tmp/map.png')
 p.locator('[data-chest="0"]').click(timeout=2500)
 assert e('record(2).xp===21')
 e('map()')
 p.locator('[data-action="secret"]').click(timeout=2500)
 assert e("session.rare===19 && session.stage.secret")
 for i in range(6):
  e("answer(session.queue[session.index].answer);if(session.index<6)battle(false)")
 e('finish()')
 assert e('data.dex.includes(19)&&!data.cleared.includes(18)&&data.fossils.length===4')
 e('museum()')
 assert e("!!document.querySelector('.museum-skeleton')")
 e("data.attempts.push({id:'1x1',retries:3,firstCorrect:false});start(stages[0])")
 assert e("session.rival===0")
 e("answer(1)")
 assert e('session.rivalWon')
 assert not errors,errors
 print('secret, chest, fossils, rival ok')
