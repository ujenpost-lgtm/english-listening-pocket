"""Browser smoke test: python tests/browser42.py (Playwright + Chromium)."""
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
        if os.environ.get('CHROMIUM_PATH'): kw['executable_path']=os.environ['CHROMIUM_PATH']
        browser=p.chromium.launch(**kw)
        page=browser.new_page(viewport={'width':390,'height':844})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/',wait_until='domcontentloaded')
        assert page.evaluate("document.documentElement.dataset.ep42Theme")=='nordic'
        assert page.evaluate("document.querySelector('#todayPane').lastElementChild.id")=='ep32Weekly'
        page.evaluate("""()=>{const now=Date.now();words=[{id:'test-card',text:'keep up with',meaning:'встигати',srs:{last:now-86400000,due:now-1000,reps:1,interval:1}}];saveWords()}""")
        page.locator('.bottom [data-tab="grammar"]').click()
        assert page.locator('#ep42Plan').is_visible()
        page.get_by_role('button',name='10 хв',exact=True).click()
        assert page.get_by_role('button',name='10 хв',exact=True).get_attribute('aria-pressed')=='true'
        page.locator('#ep42Plan .ep42-action').filter(has_text='Повторити фрази').get_by_role('button',name='Почати').click()
        page.locator('#ep28Repeat input.ep41-answer').fill('keep up with')
        page.locator('#ep28Repeat').get_by_role('button',name='Перевірити',exact=True).click()
        page.locator('.ep41-rating button').filter(has_text='Добре').click()
        assert page.evaluate("words[0].ep42Evidence.length===1")
        page.locator('#ep42Vocabulary summary').click()
        assert page.locator('.ep42-vocab-grid').is_visible()
        page.reload(wait_until='domcontentloaded')
        assert page.evaluate("words[0].ep42Evidence.length===1")
        page.locator('.bottom [data-tab="grammar"]').click()
        assert page.get_by_role('button',name='10 хв',exact=True).get_attribute('aria-pressed')=='true'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        assert not errors,errors
        browser.close()
finally:
    server.shutdown()
