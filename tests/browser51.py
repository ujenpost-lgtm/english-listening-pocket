"""Real-browser smoke test for 51.0. Run with Playwright Chromium installed."""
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
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{server.server_port}/',wait_until='domcontentloaded')
  page.locator('.ep51-home-hero').wait_for()
  page.get_by_role('button',name='Студії',exact=True).click()
  page.locator('.ep51-tile').filter(has_text='Living English').click()
  page.get_by_role('button',name='At the coffee shop',exact=False).click()
  for i in range(3):
   page.locator('.ep51-option[data-answer="1"]').click()
   page.get_by_role('button',name='Далі →',exact=True).click()
  page.get_by_role('button',name='Завершити практику →').click()
  assert page.get_by_role('heading',name='Практику завершено').is_visible()
  assert page.evaluate("parseLS('elp-51-studio',{}).events.length") == 3
  page.reload(wait_until='domcontentloaded')
  assert page.evaluate("EP51.profile().find(x=>x.skill==='situations').percent") == 100
  page.locator('.bottom [data-tab="read"]').click()
  page.evaluate("""async()=>{await dbPut({id:'book51',title:'Harbour test',chapters:[{title:'First',paragraphs:Array.from({length:120},(_,i)=>'Paragraph '+i+'. The harbour is quiet today and the library is open.')}],position:{chapter:0,page:0,fraction:0},created:Date.now(),bookmarks:[]});await drawShelf()}""")
  page.locator('.ep43-cover').click()
  page.wait_for_function("chapterPages>1")
  assert page.evaluate("document.querySelector('#pageText').dataset.spread")=='one'
  page.set_viewport_size({'width':1100,'height':800})
  page.wait_for_function("document.querySelector('#pageText').dataset.spread==='two'")
  page.locator('#readerToolsToggle').click()
  page.get_by_role('button',name='Нотатки',exact=True).click()
  page.locator('#ep51ReaderNotes textarea').fill('A sample note')
  page.get_by_role('button',name='Зберегти нотатку').click()
  assert page.locator('#ep51ReaderNotes').get_by_text('A sample note',exact=True).is_visible()
  page.get_by_role('button',name='Закрити',exact=True).click()
  page.locator('#backToLibrary').click()
  assert not errors,errors
  browser.close()
  print('51.0 mobile/desktop, studio, persistence, reader spread and notes passed')
finally:server.shutdown()
