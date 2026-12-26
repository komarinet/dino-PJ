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
 assert e("!!document.querySelector('.living svg')")
 p.locator('[data-book="fav"]').click()
 p.locator('[data-book="ally"]').click()
 assert e('journal().ally===2&&record(2).fav')
 e('start(stages[0]);answer(session.choice.find(n=>n!==1))')
 assert e('session.lives===3&&!session.guard&&!!document.querySelector(".support.guard")')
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

 # Pre-upgrade save, portrait suspension and small landscape screens
 e("""()=>{data.settings.reduce=true;start(stages[0]);session.scene=0;session.weather='clear';session.lives=1;
 session.groups[0].ids[0]=2;delete session.ally;delete session.guard;
 delete session.groups[0].hp;delete session.groups[0].maxHp;delete data.journal;persist()}""")
 p.reload()
 e('resume()')
 assert e('session.lives===1&&session.groups[0].hp===2')
 for w,h in [(568,320),(844,390),(1280,720)]:
  p.set_viewport_size({'width':w,'height':h})
  p.wait_for_timeout(180)
  assert e("Array.from(document.querySelectorAll('[data-answer]')).every(b=>{let r=b.getBoundingClientRect();return r.bottom<=innerHeight+1 && r.right<=innerWidth+1})")
  if w==568:p.screenshot(path='/tmp/battle.png')
 p.set_viewport_size({'width':390,'height':844})
 e('answer(1)')
 assert e('session.index===0')
 p.set_viewport_size({'width':844,'height':390})
 p.wait_for_timeout(100)
 e('answer(session.choice.find(n=>n!==1))')
 p.wait_for_timeout(800)
 assert e("view==='defeat'&&!data.session")
 p.locator('[data-action="revive"]').click(timeout=2000)
 for i in range(3):
  p.locator('[data-review="'+str(e("session.review[session.step].answer"))+'"]').click(timeout=2000)
 assert e('session.revived&&session.lives===1')
 e('home()')
 p.wait_for_timeout(150)
 p.screenshot(path='/tmp/home.png')
 assert not errors,errors
 print('legacy, mobile layout, defeat and revival ok')

 assert e("document.querySelector('.hero img').naturalWidth>0")
 e("practice()")
 p.locator('[data-action="sprint"]').click(timeout=2500)
 for i in range(9):
  e("answer(session.queue[session.index].answer);if(session.index<9)battle(false)")
 e('finish()')
 assert e("journal().best>0&&data.last.time===journal().best")
 e("data.settings.reduce=false;start(stages[0]);session.scene=0;session.combo=4;battle(false);answer(1)")
 assert e("!!document.querySelector('.cutin')")
 assert not errors,errors
 print('sprint, special ok')

 e("data.dex=[0];dex();lab()")
 assert e("!!document.querySelector('.modal')")
 e("data.dex=[0,1,2,3,4,5,6,7];dex()")
 p.locator('.lab-btn').click(timeout=2000)
 p.locator('select').nth(1).select_option('2')
 assert e("document.querySelector('.lab-head span').textContent.includes('3 m')")
 p.wait_for_timeout(150)
 p.screenshot(path='/tmp/lab.png')
 p.locator('select').first.select_option('4')
 assert e("document.querySelector('.lab-head span').textContent.includes('同じ')")
 assert not errors,errors
 print('comparison ok')

 for w,h in [(568,320),(844,390)]:
  p.set_viewport_size({'width':w,'height':h})
  assert e("!document.querySelector('#fullscreen').offsetWidth||document.querySelector('.lab-head span').getBoundingClientRect().right<=document.querySelector('#fullscreen').getBoundingClientRect().left")
 print('lab layout ok')

 e("data.settings.reduce=true;journal().ally=1;start(stages[1]);session.groups=[{type:'boss',start:0,end:9,ids:Array(9).fill(2)}];session.events=[];battle(false)")
 for i in range(9):
  e("answer(session.queue[session.index].answer)")
  if i==1: assert e("!!document.querySelector('.support.attack')")
  if i<8:e("battle(false)")
 e('finish()')
 assert e('data.last.awards.bonus===15&&data.last.awards.xp===33&&journal().medals[2]===7')
 p.screenshot(path='/tmp/award.png')
 e("start(stages[1]);session.events=[]")
 for i in range(9):
  e("answer(session.queue[session.index].answer);if(session.index<9)battle(false)")
 e("finish()")
 assert e("data.last.awards.bonus===0&&data.last.awards.xp===18")
 p.reload()
 assert e('journal().medals[2]===7')
 assert not errors,errors
 print('support and persistent medals ok')

 e("museum()")
 p.locator('[data-action="dig"]').click(timeout=2000)
 e("journal().puzzle={tiles:[1,0,3,2,4,5],moves:0};dig()")
 def swap(a,b):
  for i in (a,b):p.locator('[data-bone="'+str(i)+'"]').click(timeout=2000)
 swap(0,1)
 p.reload()
 e("dig()")
 assert e("journal().puzzle.moves===1")
 swap(2,3)
 assert e("journal().restored===2&&!!document.querySelector('.bones.complete')")
 p.screenshot(path='/tmp/puzzle.png')
 p.locator('[data-action="mix"]').click(timeout=2000)
 assert e("!document.querySelector('.bones.complete')&&journal().restored===2")
 assert not errors,errors
 print('fossil puzzle ok')

 e("data.dex=[0,1,2,3,4,5,6,7];dex();creature(2)")
 assert p.locator('[data-book="lead"]').count()==0
 e("journal().lead=2;save()")
 p.reload()
 assert e('journal().lead===0')
 e("home()")
 p.screenshot(path='/tmp/home19.png')
 p.locator('.pick-lead').click(timeout=2000)
 assert p.locator('[data-hunter]').count()==13
 p.locator('[data-hunter="19"]').click(timeout=2000)
 assert not p.locator('[data-select]').count()
 p.locator('[data-hunter="1"]').click(timeout=2000)
 p.wait_for_function("document.querySelector('.specimen canvas').frameKey",timeout=3000)
 p.screenshot(path='/tmp/choose19.png')
 p.locator('[data-select="1"]').click(timeout=2000)
 p.reload()
 assert e("journal().lead===1&&document.querySelector('.title-lead.morph1')!==null")
 e("data.settings.reduce=true;start(stages[0]);session.scene=0;session.weather='clear';session.groups[0].ids[0]=6;battle(false)")
 p.wait_for_timeout(200)
 p.screenshot(path='/tmp/lead.png')
 assert e("!!document.querySelector('.predator .skin1')")
 e("answer(1);home();resume()")
 assert e("session.lead===1&&session.index===1")
 e("journal().lead=0;home()")
 p.wait_for_timeout(250)
 p.screenshot(path='/tmp/newhome.png')
 assert not errors,errors
 print('leader OK')

 e('start(stages[0]);session.lives=1;battle(false)')
 assert e("requestedBgm==='rally'&&audioPlayer.bgm.loop")
 p.wait_for_function("audioPlayer.bgm.readyState>=2",timeout=3000)
 e('session.lives=2;battle(false)')
 assert e("requestedBgm.startsWith('stage_')")
 print('awakening BGM loaded OK')

 e('dex()')
 for i in range(8):
  e('creature('+str(i)+')')
  p.locator('[data-book="roar"]').click(timeout=2500)
  p.wait_for_function('playingCall.readyState>=2',timeout=3500)
  assert e("playingCall.src.includes('call"+str(i)+".ogg')")
  p.locator('.dex-modal [data-action="close"]').click(timeout=2500)
  assert e('playingCall===null')
 assert not errors,errors
 print('all 8 calls decode')

 for stage,kind in [(16,'magma'),(17,'thunder')]:
  e("data.settings.reduce=true;journal().ally=0;start(stages["+str(stage)+"]);session.scene=0;session.weather='clear';session.index=session.queue.length-2;session.choice=null;session.groups.at(-1).rage=true;session.groups.at(-1).hp=4;session.groups.at(-1).maxHp=10;battle(false)")
  p.wait_for_function("document.querySelector('.enemy img').naturalWidth>0",timeout=2500)
  p.screenshot(path='/tmp/'+kind+'.png')
  assert e("document.querySelector('.battle').dataset.fury==='"+kind+"'")
  e("data.settings.reduce=false;battle(false);answer(session.choice.find(n=>n!==session.queue[session.index].answer))")
  assert e("session.lives===2 && !!document.querySelector('.fury-fx')")
  p.wait_for_function("!document.querySelector('.fury-fx')",timeout=2000)
 assert not errors,errors
 print('boss phase and attacks OK')

 # Verify all multiplication recordings through Chromium's audio decoder.
 count=e("""async()=>{
  const ctx=new AudioContext();
  const ids=audioFiles.voice;
  for(let i=0;i<ids.length;i+=6)await Promise.all(ids.slice(i,i+6).map(async id=>{
   const response=await fetch('audio/voice/'+id+'.ogg?v=rhythm2');
   const clip=await ctx.decodeAudioData(await response.arrayBuffer());
   if(clip.duration<.2||clip.duration>=7)throw Error(id);
  }));
  await ctx.close();
  return new Set(ids).size;
 }""")
 assert count==162 and not errors,errors
 print('all 162 recordings decode')

 e("journal().ally=2;data.settings.reduce=true;map()")
 p.locator('[data-action="shore"]').click(timeout=2000)
 p.wait_for_function("document.querySelector('.garunera')?.pose===0",timeout=3000)
 e("data.settings.reduce=false;battle(false)")
 p.wait_for_timeout(1200)
 assert e("!document.querySelector('.hud-title').textContent.includes('STAGE 18')")
 p.wait_for_function("document.querySelector('.garunera')?.pose===2",timeout=5000)
 assert e("creatures.every((c,i)=>c.id===i)&&document.querySelector('.enemyname').textContent==='潮騒獣ガルネラ'")
 p.screenshot(path='/tmp/shore.png')
 e('answer(session.choice.find(n=>n!==session.queue[0].answer))')
 p.wait_for_function("document.querySelector('.garunera')?.pose===3",timeout=1500)
 e('data.settings.reduce=true;battle(false)')
 for i in range(6):
  e("answer(session.queue[session.index].answer);if(session.index<6)battle(false)")
 e("finish()")
 assert e("data.dex.includes(21)&&data.last.shore&&journal().medals.shore&&!canLead(21)")
 e("data.dex=creatures.map(c=>c.id);home()")
 for width,height in [(568,320),(844,390)]:
  p.set_viewport_size({'width':width,'height':height})
  p.locator('.pick-lead').click(timeout=2500)
  for i in [0,1,3,6,16,19,20,22,23,24,25,26,27]:
   p.locator('[data-hunter="'+str(i)+'"]').click(timeout=2500)
   p.wait_for_function("document.querySelector('.specimen canvas')?.frameKey",timeout=3000)
   assert e("document.querySelector('[data-select]').getBoundingClientRect().bottom<=innerHeight")
  p.screenshot(path='/tmp/pick'+str(width)+'.png')
  e('home()')
 assert not errors,errors
 print('shore, all leads and compact layout OK')

 e("data.dex=[0];data.cleared=[];data.fossils=[];journal().lead=0;data.session=null;save()")
 for count,expected in [(2,0),(3,1),(8,1),(9,2),(11,2),(12,3),(17,3),(18,5)]:
  e("data.fossils=stages.slice(0,"+str(count)+").map(x=>x.id);save()")
  p.reload()
  assert e("data.dex.filter(id=>blackForm(id)).length")==expected
  assert e("grantForms().length===0")
 e("museum()")
 p.locator('.gem-shelf').scroll_into_view_if_needed()
 p.screenshot(path='/tmp/gems.png')
 p.locator('.gem-shelf [data-hunter="24"]').click(timeout=2500)
 p.locator('[data-select="24"]').click(timeout=2500)
 e("start(stages[0])")
 p.wait_for_function("document.querySelector('.predator .skin24')?.frameKey",timeout=3000)
 assert e("session.lead===24")
 assert not errors,errors
 print('black variants OK')

 e("data.settings.reduce=true;museum()")
 p.locator('[data-action="case"]').click(timeout=2500)
 p.wait_for_timeout(180)
 p.screenshot(path='/tmp/display.png')
 cv=p.locator('.case-stage canvas')
 before=e('activeCase.yaw')
 box=cv.bounding_box()
 p.mouse.move(box['x']+50,box['y']+50)
 p.mouse.down()
 p.mouse.move(box['x']+400,box['y']+80,steps=6)
 p.mouse.up()
 assert abs(e('activeCase.yaw')-before)>2
 for kind in ['tooth','leg','skull','body']:
  p.locator('[data-part="'+kind+'"]').click()
  p.locator('[data-spin="plus"]').click()
  assert e('activeCase.zoom>1')
  if kind=='skull':p.screenshot(path='/tmp/head.png')
  p.locator('[data-spin="reset"]').click()
  assert e('activeCase.yaw===0&&activeCase.zoom===1')
 p.locator('[data-spin="auto"]').click()
 p.wait_for_timeout(240)
 assert e('activeCase.yaw>0')
 assert not errors,errors
 print('360 OK')

 assert e('creatures.every((c,i)=>c.id===i)')
 e("data.cleared=[6];save()")
 p.reload()
 assert e("canLead(25)&&canLead(26)&&canLead(27)")
 e("data.settings.reduce=true;chooseLead(25);start(stages[5]);session.scene=0;session.weather='clear';session.groups[0].ids[0]=2;battle(false)")
 p.wait_for_function("document.querySelector('.predator .skin25')?.frameKey",timeout=3000)
 p.screenshot(path='/tmp/giga.png')
 e("data.settings.reduce=false;session.distance+=200")
 p.wait_for_timeout(100)
 assert e("document.querySelector('.terrain').mesh.length>0")
 e("chooseLead(27);home()")
 p.wait_for_timeout(200)
 p.screenshot(path='/tmp/blackrex.png')
 assert e("document.querySelector('.title-lead').naturalWidth>0")
 e("resume()")
 p.wait_for_function("document.querySelector('.predator .skin27')?.frameKey",timeout=3000)
 assert not errors,errors
 print('giga, rex, depth OK')
