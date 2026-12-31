from playwright.sync_api import sync_playwright
from pathlib import Path
import os
from urllib.parse import urlparse, unquote
from lxml import html
root=Path(__file__).resolve().parents[1]
pages=['/'+str(p.relative_to(root)) for p in root.rglob('*.html') if '.git' not in p.parts]
base=os.environ.get('OPTIMUM_TEST_URL','http://127.0.0.1:8879').rstrip('/')
output=Path(os.environ.get('OPTIMUM_QA_DIR','/tmp/optimum-commerce-qa'))
output.mkdir(parents=True,exist_ok=True)
checks=0
def check(x,msg):
 global checks
 assert x,msg
 checks+=1
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
 for w in [1440,768,390,320]:
  ctx=b.new_context(viewport={'width':w,'height':900},device_scale_factor=1,reduced_motion='reduce')
  page=ctx.new_page();errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  for route in sorted(pages):
   res=page.goto(base+route,wait_until='load');check(res.status==200,route+' status')
   check(page.locator('h1').count()==1,route+' h1')
   for card in page.locator('.plan-card').all():
    buttons=card.locator('.plan-actions a')
    check(buttons.count()==2,route+' two CTAs')
    check(buttons.first.inner_text().strip()=='Commander',route+' order first')
    check(buttons.last.inner_text().strip()=='Demander un devis',route+' quote second')
    check('intent=commande' in buttons.first.get_attribute('href'),route+' order intent')
    check('intent=devis' in buttons.last.get_attribute('href'),route+' quote intent')
   if w in [1440,390]:
    for im in page.locator('img[src*=illustrations]').all():
     im.evaluate('(el)=>el.loading="eager"')
     check(im.evaluate('(el)=>el.decode().then(()=>el.naturalWidth>0)'),route+' image load')
     check(bool(im.get_attribute('alt')),route+' alt text')
   check(page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),f'{w} overflow {route}')
   check(page.locator('.theme-toggle').is_visible(),'theme on '+route)
   page.locator('.theme-toggle').click();check(page.locator('html').get_attribute('data-theme')=='dark',route+' dark')
   check(page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),f'{w} dark overflow {route}')
   page.locator('.theme-toggle').click();check(page.locator('html').get_attribute('data-theme')=='light',route+' light')
   if w in [1440,390] and route in ['/index.html','/frontend/pages/offre-restaurant.html','/frontend/pages/contact.html','/frontend/pages/offres.html']:
    page.screenshot(path=str(output/f'{w}-{Path(route).stem}-light.png'),full_page=False)
    page.locator('.theme-toggle').click();page.screenshot(path=str(output/f'{w}-{Path(route).stem}-dark.png'),full_page=False);page.locator('.theme-toggle').click()
   for href in page.locator('a[href]').evaluate_all('(els)=>els.map(e=>e.getAttribute("href"))'):
    if not href.startswith(('/','#')):continue
    if href.startswith('#'):
     check(page.locator('[id='+repr(href[1:])+']').count()>0,route+' broken anchor '+href);continue
    target=urlparse(href).path
    path=root/target.lstrip('/')
    if path.is_dir():path=path/'index.html'
    check(path.is_file(),route+' broken '+href)
    if urlparse(href).fragment:
     doc=html.fromstring(path.read_text())
     check(bool(doc.xpath('//*[@id=$id]',id=urlparse(href).fragment)),route+' broken fragment '+href)
   if w<=820:
    page.locator('.menu-toggle').click();check(page.locator('#nav').is_visible(),'mobile nav')
    page.keyboard.press('Escape');check(not page.locator('#nav').is_visible(),'close menu')
  check(not errors,errors)
  page.goto(base+'/');page.locator('[data-filter=secteur]').click()
  check(page.locator('[data-catalog]').first.locator('[data-product]:visible').count()==4,'sector count')
  page.locator('[data-product-search]').fill('hôtel')
  check(page.locator('[data-catalog]').first.locator('[data-product]:visible').count()==1,'filtered')
  page.locator('[data-product-search]').fill('zzzzzz')
  check(page.locator('[data-catalog]').first.locator('[data-no-results]').is_visible(),'empty')
  page.locator('[data-product-search]').fill('')
  page.locator('[data-filter=all]').click()
  page.locator('article[data-product]').filter(has_text='Restaurants & bars').get_by_role('link',name='Découvrir',exact=True).click()
  page.get_by_role('link',name='Commander',exact=True).first.click()
  check(page.locator('#service').input_value()=='Restaurants & bars','selected service')
  check(page.locator('#plan').input_value()=='Vitrine','selected plan')
  check('150 $' in page.locator('#selection').inner_text(),'selected price')
  check(page.locator('#request-heading').inner_text()=='Préparez votre commande','order heading')
  check(page.locator('[name=intent][value=commande]').is_checked(),'order intent selected')
  check(page.locator('#budget-field').is_hidden(),'order hides budget')
  page.locator('#nom').fill('Client fictif')
  page.locator('#email').fill('test@example.test')
  page.locator('#message').fill('Projet de démonstration fictif, aucun envoi.')
  page.locator('#consent').check()
  page.get_by_role('button',name='Préparer ma commande').click()
  check(page.locator('#review').is_visible(),'request preview')
  check('Restaurants & bars' in unquote(page.locator('#send-wa').get_attribute('href')),'wa detail')
  check('Vitrine' in unquote(page.locator('#send-email').get_attribute('href')),'email detail')
  check('Client fictif' in page.locator('#message-preview').inner_text(),'message data')
  check('Demande de commande' in page.locator('#message-preview').inner_text(),'order message')
  check('Demande de commande' in unquote(page.locator('#send-email').get_attribute('href')),'order email subject')
  page.goto(base+'/frontend/pages/offre-hotel.html')
  page.locator('.plan-card').filter(has=page.get_by_role('heading',name='Starter',exact=True)).get_by_role('link',name='Demander un devis',exact=True).click()
  check(page.locator('#plan').input_value()=='Starter','hotel quote selected plan')
  check('275 $' in page.locator('#selection').inner_text(),'hotel quote price')
  check(page.locator('#request-heading').inner_text()=='Préparez votre devis','quote heading')
  check(page.locator('#budget-field').is_visible(),'quote budget')
  page.locator('#nom').fill('Client fictif')
  page.locator('#message').fill('Demande de devis fictive')
  page.locator('#consent').check()
  page.get_by_role('button',name='Préparer mon devis').click()
  check('Demande de devis' in page.locator('#message-preview').inner_text(),'quote message')
  check('275 $' in unquote(page.locator('#send-wa').get_attribute('href')),'quote price in WhatsApp draft')
  page.goto(base+'/frontend/pages/offre-hotel.html')
  page.locator('.plan-card').filter(has=page.get_by_role('heading',name='Pro',exact=True)).get_by_role('link',name='Commander',exact=True).click()
  check('Sur devis' in page.locator('#selection').inner_text(),'quote-only plan price')
  check('tarif de cette formule sera défini' in page.locator('#request-notice').inner_text(),'quote-only order confirmation caveat')
  page.locator('.theme-toggle').click()
  page.goto(base+'/frontend/pages/offres.html')
  check(page.locator('html').get_attribute('data-theme')=='dark','persistent theme')
  ctx.close()
 b.close()
print('PASSED',len(pages),'pages',checks,'assertions, 4 widths')
