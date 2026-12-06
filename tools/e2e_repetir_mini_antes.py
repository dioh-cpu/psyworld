"""Campanha Mini 2-1: repetição opcional antes de entrar em uma fase já vencida."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
from urllib.parse import urlsplit
from mimetypes import guess_type
here=Path(__file__).resolve().parents[1]
fallback=Path(os.environ.get('CW_QA_ASSET_ROOT', here)).resolve()
root='confusion/web/teste-quarteirao/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CW_QA_CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(568,320),(667,300),(740,360),(1280,720)]:
  pg=b.new_page(viewport={'width':w,'height':h},has_touch=w<900)
  pg.set_default_timeout(11000)
  pg.on('pageerror',lambda e: print('pageerror',e,flush=True))
  def serve(r):
   if r.request.resource_type in ('image','media','font'):r.abort();return
   path=urlsplit(r.request.url).path.lstrip('/')
   f=next((q/path for q in [here,fallback] if (q/path).is_file()),None)
   ct=guess_type(path)[0] or ('text/javascript' if path.endswith('.mjs') else None)
   r.fulfill(path=str(f),content_type=ct) if f else r.fulfill(status=404,body='')
  pg.route('**/*',serve)
  pg.goto('http://localhost:8981/'+root+'regiao1.html?mapa=C0')
  for sel in ['[data-acao=local]', '[data-ini=Brasinha]', '[data-acao=comecar-local]']:pg.locator('#conta-gate '+sel).click()


  pg.evaluate("""()=>{const s=window.regiao1.save();s.idle.exp.tut.trilha_interativa='concluido';
  document.body.classList.remove('cw-primeira-entrada');s.idle.campanhaMini.fases['1-10']={vencida:true};
  s.idle.campanhaMini.fases['2-1']={vencida:true,estrelas:3};
  const base=s.idle.equipe[0]; Object.assign(base,{nivel:95,tier:5,estrelas:6});
  s.idle.equipe.push(...['Vaelirion','Ignaraz','Florivel'].map((especie,i)=>({uid:'qa'+i,especie,nivel:95,tier:5,estrelas:6})));s.idle.formacao=s.idle.equipe.slice(0,4).map(u=>u.uid);localStorage.setItem('cw_batalha_vel','3');window.regiaoCampanhaMini.abrir()}""")
  hud=pg.locator('#modal-campanha-mini')
  hud.locator('[data-cm-cap="2"]').click()
  hud.locator('[data-cm-fase="2-1"]').click()
  pre=hud.locator('[data-cm-repetir-antes="2-1"]')
  pagos="()=>Object.keys(window.regiao1.save().idle.campanhaMini.batalhasPagas).length"
  arena=pg.locator('.arena')
  resultado=pg.locator('#res-batalha-overlay')
  assert pre.get_attribute('aria-pressed')=='false'
  assert pre.bounding_box()['height']>=44
  for alvo in (pre, hud.locator('[data-cm-lutar="2-1"]')):
   assert alvo.evaluate('e => {const b=e.getBoundingClientRect();return b.top>=0 && b.bottom<=innerHeight && b.left>=0 && b.right<=innerWidth && e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}')
  if h <= 320:
   pre.click()
   assert pre.get_attribute('aria-pressed')=='true'
   assert not arena.is_visible() and pg.evaluate(pagos)==0
   print(w,h,'repetição com 44 px e Lutar visível sem iniciar luta',flush=True)
   pg.close()
   continue
  pre.click()
  assert pre.get_attribute('aria-pressed')=='true'
  pg.wait_for_timeout(3350)
  assert not arena.is_visible() and pg.evaluate(pagos)==0
  hud.locator('[data-cm-fase="2-2"]').click()
  assert hud.locator('[data-cm-repetir-antes]').count()==0
  hud.locator('[data-cm-fase="2-1"]').click()
  assert pre.get_attribute('aria-pressed')=='false'
  pre.click()
  if os.environ.get('CW_QA_SCREENSHOTS'):
   pg.screenshot(path=str(Path(os.environ['CW_QA_SCREENSHOTS']) / f'cw-mini-repetir-antes-{w}.png'))
  hud.locator('[data-cm-lutar="2-1"]').click()
  resultado.wait_for(timeout=35000)
  assert resultado.locator('h3').inner_text().startswith('Vitória'),resultado.locator('h3').inner_text()
  assert resultado.get_by_text('Fase 2-1',exact=False).is_visible()
  btn=resultado.locator('[data-cm-repetir-auto="2-1"]')
  assert btn.get_attribute('aria-pressed')=='true'
  assert arena.locator('[data-continuar]').count()==0 and pg.evaluate(pagos)==1
  arena.get_by_text('Campanha Mini · 2-1',exact=True).wait_for(timeout=7000)
  resultado.wait_for(timeout=35000)
  assert pg.evaluate(pagos)==2 and btn.get_attribute('aria-pressed')=='true'
  btn.click()
  assert btn.get_attribute('aria-pressed')=='false'
  pg.wait_for_timeout(3350)
  assert pg.evaluate(pagos)==2 and not arena.is_visible()
  resultado.locator('[data-rb-voltar]').click()
  assert pre.get_attribute('aria-pressed')=='false'
  print(w,h,'2-1, OFF, opt-in sem lutar, troca desarma, vitória abre direto, cancela repetição',flush=True)
  pg.close()
