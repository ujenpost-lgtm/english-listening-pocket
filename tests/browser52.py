"""Browser UI smoke test with desktop and mobile navigation, filters and data dialogs."""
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
  page.wait_for_function("document.documentElement.dataset.ep52==='ready'")
  shot=os.environ.get('EP52_SCREENSHOTS')
  if shot:Path(shot).mkdir(exist_ok=True,parents=True)
  for width,height,nav in [(390,844,'.bottom'),(1200,850,'.nav')]:
   page.set_viewport_size({'width':width,'height':height})
   for tab in ['today','read','words','watch','grammar']:
    page.locator(f'{nav} [data-tab="{tab}"]').click()
    assert page.locator(f'#{tab}Pane').is_visible(),tab
    assert page.locator(f'{nav} [data-tab="{tab}"]').get_attribute('aria-current')=='page',tab
    assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"),(width,tab)
    if tab=='words':
     page.locator('.ep31-word-tab').filter(has_text='Словник').click()
     page.locator('.ep52-filters summary').click()
     assert page.locator('#wordFilter').is_visible()
     page.locator('.ep52-filters summary').click()
     page.locator('#newWord').click()
     assert page.locator('#cardDialog').is_visible()
     page.locator('#cancelCard').click()
    if tab=='grammar':
     assert page.locator('.ep52-learning-menu button').count()==5
     for name in ['Курс','Студії','Граматика','Практика','Урок']:
      page.locator('.ep52-learning-menu button').filter(has_text=name).click()
      assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"),(width,name)
      if shot:page.screenshot(path=str(Path(shot)/f'{width}-learning-{name}.png'))
    if shot:page.screenshot(path=str(Path(shot)/f'{width}-{tab}.png'))
   page.locator('#settingsButton').click()
   assert page.locator('.ep52-settings-group').count()==4
   page.locator('.ep52-settings-group summary').filter(has_text='Дані та резервні копії').click()
   assert page.locator('#exportBackup').is_visible()
   if shot:page.screenshot(path=str(Path(shot)/f'{width}-settings.png'))
   page.locator('.ep52-close').click()
  assert not errors,errors
  browser.close()
  print('52.0 mobile + desktop main panes, learning modes, vocabulary, settings passed')
finally:server.shutdown()
