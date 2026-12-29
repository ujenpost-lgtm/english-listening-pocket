"""Run on a machine with Playwright Chromium: python tests/browser41.py.
Local server, real IndexedDB and localStorage; no private data or real book needed."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import io, os, zipfile, threading, functools
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
buf=io.BytesIO()
with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z:
    z.writestr('mimetype','application/epub+zip',compress_type=zipfile.ZIP_STORED)
    z.writestr('META-INF/container.xml','<?xml version="1.0"?><c:container xmlns:c="urn:oasis:names:tc:opendocument:xmlns:container"><c:rootfiles><c:rootfile full-path="OEBPS/book.opf" media-type="application/oebps-package+xml"/></c:rootfiles></c:container>')
    z.writestr('OEBPS/book.opf','''<?xml version="1.0"?><opf:package xmlns:opf="http://www.idpf.org/2007/opf" version="3.0"><opf:manifest><opf:item id="a" href="chapter%201.xhtml" media-type="application/xhtml+xml"/><opf:item id="b" href="chapter2" media-type="application/xhtml+xml"/></opf:manifest><opf:spine><opf:itemref idref="a"/><opf:itemref idref="b"/></opf:spine></opf:package>''')
    z.writestr('OEBPS/chapter 1.xhtml','<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Chapter One</title></head><body><h1>Chapter One</h1>'+''.join(f'<p>Paragraph {i}. The little library is open today. We can read a book and learn a new phrase.</p>' for i in range(100))+'</body></html>')
    z.writestr('OEBPS/chapter2','<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Chapter Two</h1><p>Another chapter is ready.</p></body></html>')
with sync_playwright() as p:
    kwargs={'headless':True,'args':['--no-sandbox']}
    if os.environ.get('CHROMIUM_PATH'): kwargs['executable_path']=os.environ['CHROMIUM_PATH']
    b=p.chromium.launch(**kwargs)
    page=b.new_page(viewport={'width':390,'height':844})
    errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
    page.goto(base,wait_until='domcontentloaded');page.wait_for_timeout(450)
    page.locator('.bottom [data-tab="read"]').click()
    page.locator('#bookFile').set_input_files({'name':'Reader test.epub','mimeType':'application/epub+zip','buffer':buf.getvalue()})
    page.locator('#pageText').get_by_text('Chapter One',exact=True).wait_for(state='visible')
    assert page.evaluate("document.querySelector('#pageText').clientHeight > 200")
    page.evaluate("()=>{if(settings.layout!=='scroll')document.getElementById('readerLayoutToggle').click()}")
    page.wait_for_timeout(250)
    assert page.evaluate("document.querySelector('#pageText').scrollHeight > document.querySelector('#pageText').clientHeight")
    assert page.locator('#chapterPicker option').count()==2
    page.locator('#pageNext').click();page.wait_for_timeout(400)
    assert page.evaluate("document.querySelector('#pageText').scrollTop > 0")
    page.locator('#backToLibrary').click();page.wait_for_timeout(200)
    page.locator('.ep43-cover').click()
    page.wait_for_timeout(300); assert page.evaluate("document.querySelector('#pageText').scrollTop > 0")
    page.locator('#readerToolsToggle').click();page.locator('#chapterPicker').select_option('1');page.wait_for_timeout(200)
    assert 'Another chapter is ready.' in page.locator('#pageText').inner_text()
    page.locator('#backToLibrary').click()
    page.evaluate("""()=>{const now=Date.now();words=[{id:'test-card',text:'keep up with',meaning:'встигати',example:'I keep up with the news.',srs:{reps:1,interval:1,streak:1,last:now-86400000,due:now-1000}}];saveWords()}""")
    page.locator('.bottom [data-tab="words"]').click()
    assert page.locator('.ep41-vocab-stats').is_visible()
    page.get_by_role('button',name='Повторити',exact=True).click()
    page.get_by_role('button',name='Почати планове повторення',exact=True).click()
    page.locator('#ep28Repeat input.ep41-answer').fill('keep up with')
    page.locator('#ep28Repeat').get_by_role('button',name='Перевірити',exact=True).click()
    page.locator('.ep41-rating button').filter(has_text='Добре').click()
    assert page.evaluate("words[0].srs.fsrs41.reviews===1 && words[0].srs.due>Date.now()")
    assert page.evaluate("EP41Review.stats(words).due===0")
    page.reload(wait_until='domcontentloaded');page.wait_for_timeout(200)
    assert page.evaluate("words[0].srs.fsrs41.reviews===1")
    assert not errs,errs
    b.close()
server.shutdown()
print('Reader + vocabulary + scheduled review + persistent real browser storage passed')
