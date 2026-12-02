"""Campanha 1-3: repetição opcional e cancelamento com conta local descartável."""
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
 for w,h in [(740,360),(1280,720)]:
  pg=b.new_page(viewport={'width':w,'height':h},has_touch=w<900)
  pg.set_default_timeout(11000)
  pg.on('pageerror',lambda e: print('pageerror',e,flush=True))
  def serve(r):
   if urlsplit(r.request.url).hostname != 'localhost':r.abort();return
   if r.request.resource_type in ('image','media','font'):r.abort();return
   path=urlsplit(r.request.url).path.lstrip('/')
   f=next((q/path for q in [here,fallback] if (q/path).is_file()),None)
   ct=guess_type(path)[0] or ('text/javascript' if path.endswith('.mjs') else None)
   r.fulfill(path=str(f),content_type=ct) if f else r.fulfill(status=404,body='')
  pg.route('**/*',serve)
  pg.goto('http://localhost:8981/'+root+'regiao1.html?mapa=C0')
  for sel in ['[data-acao=local]', '[data-ini=Brasinha]', '[data-acao=comecar-local]']:pg.locator('#conta-gate '+sel).click()

  pg.evaluate("""()=>{const s=window.regiao1.save();s.idle.exp.tut.trilha_interativa='concluido';
  document.body.classList.remove('cw-primeira-entrada');s.idle.campanhaMini.fases['1-1']={vencida:true};s.idle.campanhaMini.fases['1-2']={vencida:true};
  Object.assign(s.idle.equipe[0],{nivel:75,tier:5,estrelas:6});localStorage.setItem('cw_batalha_vel','3');window.regiaoCampanhaMini.abrir(1)}""")
  pg.locator('[data-cm-fase="1-3"]').click()
  pg.locator('[data-cm-lutar="1-3"]').click()
  arena=pg.locator('.arena')
  resultado=pg.locator('#res-batalha-overlay')
  botoes=lambda: resultado.locator('[data-cm-repetir-auto="1-3"]')
  pagos="()=>Object.keys(window.regiao1.save().idle.campanhaMini.batalhasPagas).length"
  def aguardar_resultado():
   cont=arena.locator('[data-continuar]')
   if cont.count() or not resultado.count():cont.click(timeout=20000)
   resultado.get_by_text('Vitória na Campanha Mini!',exact=False).wait_for()
   assert resultado.get_by_text('Fase 1-3',exact=False).is_visible()
  aguardar_resultado()
  assert pg.evaluate(pagos)==1
  assert botoes().get_attribute('aria-pressed')=='false'
  assert not resultado.get_by_text('Repetir 1-3 em',exact=False).count()
  # Sem opt-in, nenhum timer automático após o resultado.
  pg.wait_for_timeout(3300)
  assert pg.evaluate(pagos)==1 and botoes().is_visible()
  botoes().click()
  assert resultado.get_by_text('Repetir 1-3 em 3s').is_visible()
  arena.get_by_text('Campanha Mini · 1-3',exact=True).wait_for(timeout=7000)
  aguardar_resultado()
  assert pg.evaluate(pagos)==2
  assert botoes().get_attribute('aria-pressed')=='true'
  botoes().click()
  assert botoes().get_attribute('aria-pressed')=='false'
  botoes().click()
  resultado.locator('[data-rb-voltar]').click()
  pg.wait_for_timeout(3500)
  assert pg.evaluate(pagos)==2 and not resultado.count()
  assert not arena.is_visible()
  print(w,h,'duas lutas exatas, sem repetição desmarcada/cancelada/ao abrir Mapa',flush=True)
  pg.close()
