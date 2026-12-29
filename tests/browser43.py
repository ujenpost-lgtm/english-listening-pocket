"""Connected lesson and shelf browser tests (Playwright Chromium)."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import functools, os, threading
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  kw={'headless':True,'args':['--no-sandbox']}
  if os.environ.get('CHROMIUM_PATH'):kw['executable_path']=os.environ['CHROMIUM_PATH']
  browser=p.chromium.launch(**kw)
  page=browser.new_page(viewport={'width':390,'height':844})
  errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  url=f'http://127.0.0.1:{server.server_port}/'
  page.goto(url,wait_until='domcontentloaded')
  page.evaluate("""()=>{const now=Date.now();words=[{id:'test-card',text:'keep up with',meaning:'встигати',srs:{last:now-86400000,due:now-1000,reps:1,interval:1}}];saveWords()}""")
  page.locator('.bottom [data-tab="grammar"]').click()
  page.get_by_role('button',name='10 хв',exact=True).click()
  page.get_by_role('button',name='Почати урок →').click()
  assert page.locator('#grammarPane #ep28Repeat').is_visible()
  page.locator('#ep28Repeat input.ep41-answer').fill('keep up with')
  page.locator('#ep28Repeat').get_by_role('button',name='Перевірити',exact=True).click()
  page.locator('.ep41-rating button').filter(has_text='Добре').click()
  page.get_by_role('button',name='Далі: Граматика →').click()
  assert page.locator('#grammarPane #ep322Grammar .ep31-prompt').is_visible()
  page.get_by_role('button',name='← Пауза').click()
  assert page.get_by_role('button',name='Продовжити урок →').is_visible()
  page.reload(wait_until='domcontentloaded')
  page.locator('.bottom [data-tab="grammar"]').click()
  page.get_by_role('button',name='Продовжити урок →').click()
  assert page.locator('#grammarPane #ep322Grammar .ep31-prompt').is_visible()
  while page.locator('#ep322Grammar .ep31-prompt').is_visible():
   q=page.evaluate("""()=>{const s=EP31Grammar.read().session,t=s.tasks[s.index],q=EP31GrammarTopics.find(x=>x[0]===t.id)[8][t.i];return q}""")
   if q[0]=='c':page.locator('#ep322Grammar .ep31-option').filter(has_text=q[2]).first.click()
   elif q[0]=='r':
    for token in q[2].split('|')[0].split():page.locator('#ep322Grammar .ep31-token-bank button').filter(has_text=token).first.click()
   else:page.locator('#ep322Grammar input').fill(q[2].split('|')[0])
   page.locator('#ep322Grammar').get_by_role('button',name='Перевірити',exact=True).click()
   page.locator('#ep322Grammar').get_by_role('button',name='Далі',exact=True).or_(page.locator('#ep322Grammar').get_by_role('button',name='До результатів',exact=True)).click()
   page.wait_for_timeout(100)
  page.get_by_role('button',name='Завершити урок →').click()
  assert page.get_by_role('heading',name='Урок завершено').is_visible()
  assert page.evaluate("words[0].ep42Evidence.length") == 1
  page.locator('.bottom [data-tab="read"]').click()
  page.evaluate("""async()=>{await dbPut({id:'testbook',title:'The Northern Shore',chapters:[{title:'Part 1',paragraphs:Array.from({length:70},(_,i)=>'Chapter paragraph '+i+'. A long walk beside the sea brought us to a quiet fishing village. ')},{title:'Part 2',paragraphs:['The end.']}],position:{chapter:0,page:0,fraction:0},created:Date.now(),bookmarks:[]});await drawShelf()}""")
  assert page.locator('.ep43-cover').count()==1
  assert page.locator('#booksList .ep24-analyze').count()==0
  page.locator('.ep43-cover').click()
  page.wait_for_function("chapterPages>1")
  assert page.evaluate("settings.layout")=='pages'
  page.locator('#pageNext').click()
  page.wait_for_function("page===1")
  assert page.locator('.ep243-leaf').count()==1
  page.wait_for_timeout(900)
  page.locator('#backToLibrary').click()
  page.locator('.ep43-cover').click()
  page.wait_for_function("page===1")
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  assert not errs,errs
  browser.close()
  print('43: routed review -> grammar -> summary, pause/resume, shelf, pagination, animated turn and saved position OK')
finally:server.shutdown()
