"""Regression test for the mobile navigation: actual browser layout, not a screenshot mock."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import functools, threading, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  kw={'headless':True,'args':['--no-sandbox']}
  if os.environ.get('CHROMIUM_PATH'):kw['executable_path']=os.environ['CHROMIUM_PATH']
  browser=p.chromium.launch(**kw)
  page=browser.new_page(viewport={'width':360,'height':800},is_mobile=True,has_touch=True,device_scale_factor=2)
  page.goto(f'http://127.0.0.1:{server.server_port}/',wait_until='domcontentloaded')
  page.wait_for_function("document.documentElement.dataset.a70==='ready'")
  for width in [280,320,360,390,412,430,768,1024]:
   page.set_viewport_size({'width':width,'height':800})
   for tab in ['today','grammar','words','read','watch']:
    page.locator(f'nav.bottom.a70-dock [data-tab="{tab}"]').click()
    result=page.evaluate("""() => {
     const nav=document.querySelector('nav.bottom.a70-dock'), n=nav.getBoundingClientRect();
     return [...nav.querySelectorAll(':scope>button')].map(b=>{
      const s=b.querySelector('.a70-nav-label'), r=b.getBoundingClientRect(), label=s.getBoundingClientRect(), range=document.createRange();
      range.selectNodeContents(s);const text=range.getBoundingClientRect();
      return {tab:b.dataset.tab,size:parseFloat(getComputedStyle(s).fontSize),width:r.width,left:r.left,right:r.right,
       safe:r.left>=n.left-.5&&r.right<=n.right+.5&&text.left>=r.left-.5&&text.right<=r.right+.5&&label.bottom<=r.bottom+.5, font:getComputedStyle(s).fontSize};
     });
    }""")
    assert len(result)==5,(width,tab,result)
    assert all(x['safe'] and x['size']<=11.1 for x in result),(width,tab,result)
    assert max(x['width'] for x in result)-min(x['width'] for x in result)<=1,(width,tab,result)
    assert all(result[i]['right']<=result[i+1]['left']+.5 for i in range(4)),(width,tab,result)
   print('mobile dock passed',width)
  page.set_viewport_size({'width':1280,'height':900})
  assert not page.locator('nav.bottom.a70-dock').is_visible()
  browser.close()
finally:server.shutdown()
