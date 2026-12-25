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
