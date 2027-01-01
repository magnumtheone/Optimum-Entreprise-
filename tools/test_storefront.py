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
   check(page.locator('a[href="tel:+243816684426"]').count()>=2,route+' new phone top and footer')
   check('840 665 620' not in page.locator('body').inner_text(),route+' old phone removed')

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
   if page.locator('#comparateur').count():
    page.locator('#comparateur summary').click()
    check(page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),f'{w} open comparator overflow {route}')
    check(page.locator('.compare-table').is_visible(),route+' comparison visible')
    page.locator('#comparateur summary').click()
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
  page.locator('.plan-card').get_by_role('link',name='Commander',exact=True).first.click()
  check(page.locator('#cart-items').inner_text().find('Restaurants & bars')>=0,'selected service')
  check('Vitrine' in page.locator('#cart-items').inner_text(),'selected plan')
  check('150 $' in page.locator('#cart-total').inner_text(),'selected price')
  check(page.locator('[data-cart-count]').inner_text()=='1','cart badge')
  page.reload();check(page.locator('.cart-row').count()==1,'cart persistence without duplicate')
  page.goto(base+'/frontend/pages/offre-hotel.html')
  page.locator('#comparateur summary').click()
  check(page.locator('.compare-table').is_visible(),'comparison opens')
  check('Moteur de réservation' in page.locator('.compare-table').inner_text(),'comparison reservation')
  check('Starter permet de recevoir des demandes' in page.locator('.compare-tip').inner_text(),'clear hotel distinction')
  page.locator('.plan-card').filter(has=page.get_by_role('heading',name='Pro',exact=True)).get_by_role('link',name='Commander',exact=True).click()
  check(page.locator('.cart-row').count()==2,'multiple services')
  check('150 $' in page.locator('#cart-total').inner_text(),'known subtotal')
  check('non inclus' in page.locator('#cart-custom').inner_text(),'unknown subtotal separately')
  page.locator('#cart-name').fill('Client fictif')
  page.locator('#cart-email').fill('test@example.test')
  page.locator('#cart-details').fill('Projet de démonstration fictif, aucun envoi.')
  page.locator('#cart-form input[name=consent]').check()
  page.get_by_role('button',name='Préparer mon bon de demande').click()
  check(page.locator('#cart-review').is_visible(),'request preview')
  check(page.locator('#cart-wa').get_attribute('href').startswith('https://wa.me/243816684426?text='),'cart WA new contact')
  check('Restaurants & bars' in unquote(page.locator('#cart-wa').get_attribute('href')),'wa detail')
  check('Vitrine' in unquote(page.locator('#cart-mail').get_attribute('href')),'email detail')
  check('Client fictif' in page.locator('#cart-preview').inner_text(),'message data')
  check('BON DE DEMANDE' in page.locator('#cart-preview').inner_text(),'order message')
  check('Demande de commande' in unquote(page.locator('#cart-mail').get_attribute('href')),'order email subject')
  check('Client fictif' not in page.evaluate('JSON.stringify(localStorage)'),'no PII saved')
  check('test@example.test' not in page.evaluate('JSON.stringify(localStorage)'),'no email saved')
  check('à confirmer' in page.locator('#cart-preview').inner_text(),'nonbinding')
  page.locator('#cart-sent').click()
  check('réception reste à confirmer' in page.locator('#cart-confirm').inner_text(),'manual status')
  if w in [1440,390]:
   page.screenshot(path=str(output/f'{w}-panier-review.png'),full_page=True)
  page.locator('#cart-confirm a').click()
  check(page.locator('#tracking-review').is_visible(),'tracking page')
  check(page.locator('#track-wa').get_attribute('href').startswith('https://wa.me/243816684426?text='),'tracking WA new contact')
  check('Référence : OPT-' in page.locator('#tracking-message').inner_text(),'tracking reference')
  check('Envoi déclaré' in page.locator('#request-history').inner_text(),'local declared sent')
  page.goto(base+'/frontend/pages/panier.html')
  page.locator('.cart-row button').first.click()
  check(page.locator('.cart-row').count()==1,'remove')
  check(page.locator('#cart-total').inner_text()=='Sur devis','custom-only no fake total')
  page.locator('.cart-row button').click()
  check(page.locator('#cart-empty').is_visible(),'empty cart after removal')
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
  check(page.locator('#send-wa').get_attribute('href').startswith('https://wa.me/243816684426?text='),'quote WA new contact')
  check('275 $' in unquote(page.locator('#send-wa').get_attribute('href')),'quote price in WhatsApp draft')
  page.goto(base+'/frontend/pages/offre-hotel.html')
  page.locator('.plan-card').filter(has=page.get_by_role('heading',name='Pro',exact=True)).get_by_role('link',name='Commander',exact=True).click()
  check('Sur devis' in page.locator('#cart-total').inner_text(),'quote-only plan price')
  check('non inclus' in page.locator('#cart-custom').inner_text(),'quote-only order caveat')
  page.goto(base+'/')
  page.locator('.project-card').first.get_by_role('link',name='Découvrir le projet',exact=True).click()
  check('Hôtel Glodi VIP' in page.locator('h1').inner_text(),'case detail')
  check(page.locator('.case-shot img').evaluate('(el)=>el.decode().then(()=>el.naturalWidth>0)'),'case screenshot')
  page.get_by_role('link',name='Je veux un projet similaire').click()
  check(page.locator('#service').input_value()=='Hôtels & hébergements','case prefilled service')
  page.locator('.theme-toggle').click()
  page.goto(base+'/frontend/pages/offres.html')
  check(page.locator('html').get_attribute('data-theme')=='dark','persistent theme')
  ctx.close()
 b.close()
print('PASSED',len(pages),'pages',checks,'assertions, 4 widths')
