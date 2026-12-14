from playwright.sync_api import sync_playwright
from pathlib import Path
import re,base64,mimetypes,json
root=Path(__file__).resolve().parent.parent; h=(root/'index.html').read_text()
def script(m):return '<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+'</script>'
def imguri(s):
 p=root/s
 if not p.is_file():return s
 return 'data:'+ (mimetypes.guess_type(str(p))[0] or 'application/octet-stream')+';base64,'+base64.b64encode(p.read_bytes()).decode()
def css(m):
 s=(root/m[1]).read_text(); s=re.sub(r"url\(['\"]?\./([^)'\"]+)['\"]?\)", lambda n:'url("'+imguri(n[1])+'")',s);return '<style>'+s+'</style>'
h=re.sub(r'<link\b[^>]*href="\./([^" ]+\.css)"[^>]*>',css,h);h=re.sub(r'<script src="\./([^" ]+)"></script>',script,h);h=h.replace('<head>','<head><script>'+(root/'tests/mock40.js').read_text()+'</script>',1)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage']); page=b.new_page(viewport={'width':390,'height':844}); errs=[];page.set_default_timeout(5500);page.on('pageerror',lambda e:errs.append(str(e)));page.set_content(h,wait_until='domcontentloaded',timeout=15000);page.wait_for_timeout(500)
 print('errors startup',errs); assert not errs,errs
 assert page.evaluate('EP33Modules.flatMap(m=>m[5]).length')==168
 assert page.evaluate('EP31GrammarTopics.length')==38
 assert page.evaluate('document.querySelector("#todayPane").lastElementChild.id')=='ep32Weekly'
 print('Today',page.locator('#todayPane').inner_text());None
 for t in ['read','words','watch','grammar']:
  page.locator(f'.bottom [data-tab="{t}"]').click();page.wait_for_timeout(220);assert page.locator('#'+t+'Pane').is_visible(); assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), t
 print('five tabs visible, no horizontal overflow')
 assert page.locator('[data-ep40-step]').count()==14
 None;page.locator('[data-ep40-step="01"]').click();page.get_by_text('Почати / продовжити вправи',exact=True).click();assert page.locator('#ep33Practice .ep33-question').is_visible();assert page.locator('.ep40-options').count()==1
 None
 page.locator('.ep40-options summary').click();page.locator('.ep40-options .ep33-choice').first.click();assert page.locator('#ep33Practice .ep31-feedback').is_visible();assert page.evaluate('Object.values(EP33.read().items)[0].mastery40.v')==1
 page.locator('.bottom [data-tab="today"]').click();page.locator('.bottom [data-tab="grammar"]').click();assert page.locator('#ep33Practice .ep31-feedback').is_visible();page.get_by_text('Далі',exact=True).click();assert page.evaluate('EP33.read().session.index')==1
 # Course nav, transfer, persist
 page.get_by_role('button',name='Курс спілкування',exact=True).click();page.locator('[data-ep40-step="02"]').click();page.locator('.ep40-transfer > summary').click();page.locator('.ep40-transfer textarea').fill('I prefer hiking because it is relaxing.');page.get_by_text('Зберегти чернетку й самооцінку',exact=True).click();assert page.evaluate('EP33.read().transfer40[1].text')=='I prefer hiking because it is relaxing.'
 None
 # Books: mocked DB import and sort
 page.locator('.bottom [data-tab="read"]').click();page.locator('#bookFile').set_input_files({'name':'Zebra.txt','mimeType':'text/plain','buffer':b'A book to read.\n\nAnother paragraph.'});page.wait_for_timeout(300);page.locator('#backToLibrary').click();page.wait_for_timeout(200);assert page.locator('#booksList .bookitem').count()==1
 page.locator('#bookFile').set_input_files({'name':'Apple.txt','mimeType':'text/plain','buffer':b'A new book.\n\nHello world.'});page.wait_for_timeout(300);page.locator('#backToLibrary').click();page.wait_for_timeout(200);page.locator('#ep40BookSort').select_option('title');page.wait_for_timeout(100);assert page.locator('#booksList .itemtitle').all_inner_texts()==['Apple','Zebra'];None
 # Videos
 page.locator('.bottom [data-tab="watch"]').click();page.get_by_role('button',name='Відеотека',exact=True).click();page.get_by_label('Рівень відео').select_option('B1');assert page.locator('#ep281Library .ep281-video-row').count()>0;None
 # Word import
 page.locator('.bottom [data-tab="words"]').click();page.locator('#ep322QuickImport').click();page.locator('#ep321Import textarea').fill('keep up with — не відставати');page.get_by_role('button',name='Переглянути',exact=True).click();page.get_by_role('button',name='Додати картки',exact=True).click();assert page.evaluate("JSON.parse(EPStore.getItem('elp-words-v2')).some(x=>x.text==='keep up with')");print('card import passed'); result=page.evaluate("""async()=>{const before=await EP26Vault.capture(false,false);const k='elp-words-v2',a=JSON.parse(before.local[k]);const existing=a[0];const payload={...before,local:{...before.local,[k]:JSON.stringify([{...existing,meaning:'must not overwrite'}, {id:'restored-test',text:'make progress',meaning:'досягати прогресу'}])}};const r=await EP26Vault.restorePayload(payload);const out=JSON.parse(EPStore.getItem(k));return {added:r.addedCards,kept:out.find(x=>x.id===existing.id).meaning===existing.meaning,restored:out.some(x=>x.id==='restored-test')}}""");assert result=={'added':1,'kept':True,'restored':True},result;print('vault merge with simulated IDB passed',result)
 print('final errors',errs);assert not errs,errs
 b.close()
