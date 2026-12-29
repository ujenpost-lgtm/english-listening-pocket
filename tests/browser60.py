"""Editorial 60: mobile/desktop smoke test, actual browser required."""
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
  page.wait_for_function("document.documentElement.dataset.ep60==='ready'")
  for width,height,nav in [(390,844,'.bottom'),(1280,900,'.nav')]:
   page.set_viewport_size({'width':width,'height':height})
   for tab in ['today','grammar','words','read','watch']:
    page.locator(f'{nav} [data-tab="{tab}"]').click()
    assert page.locator(f'#{tab}Pane').is_visible(),tab
    assert page.locator(f'{nav} [data-tab="{tab}"]').get_attribute('aria-current')=='page'
    assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"),(width,tab)
    if tab=='today':
     assert page.locator('.ep60-feature').is_visible()
     assert page.locator('.ep60-explore-card').count()==4
    elif tab=='grammar':
     assert page.locator('.ep60-lesson-layout').is_visible()
     for name in ['Курс','Студії','Граматика','Практика','Урок']:
      page.locator('.ep52-learning-menu button').filter(has_text=name).click()
      assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"),(width,name)
    elif tab=='words':
     page.locator('.ep31-word-tab').filter(has_text='Словник').click()
     page.locator('.ep60-word-overview summary').first.click()
     assert page.locator('.ep41-vocab-stats').is_visible()
     page.locator('.ep60-word-overview summary').first.click()
     page.locator('#newWord').click()
     assert page.locator('#cardDialog').is_visible()
     page.locator('#cancelCard').click()
    elif tab=='watch':
     page.locator('.ep281-tabs button').filter(has_text='Відеотека').click()
     assert page.locator('#ep281Library').is_visible()
   prog=page.locator('.ep60-mobile-progress' if width<1000 else '.nav [data-tab="progress"]')
   prog.click()
   assert page.locator('#progressPane').is_visible()
   assert page.locator('.ep60-progress-metrics').is_visible()
   page.locator('#settingsButton').click()
   page.locator('.ep60-settings-tabs button').filter(has_text='Дані').click()
   assert page.locator('#exportBackup').is_visible()
   page.locator('.ep52-close').click()
  assert not errors,errors
  browser.close()
  print('60.0 editorial shell, five tabs, progress, settings and two viewports passed')
finally:server.shutdown()
