"""Calabouço de Relíquias: resultado global (layout da Campanha Mini) e repetição automática.

Mesmo roteiro de e2e_repetir_mini.py: conta local descartável, Forja Rubra andar 1
já vencido, uma vitória manual, opt-in de repetição, uma luta repetida sozinha,
cancelamento e Voltar sem nova luta. Também liga a repetição antes de Lutar.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os, sys
from urllib.parse import urlsplit
from mimetypes import guess_type
here=Path(__file__).resolve().parents[1]
fallback=Path(os.environ.get('CW_QA_ASSET_ROOT', here)).resolve()
shots=os.environ.get('CW_QA_SHOTS')
root='confusion/web/teste-quarteirao/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CW_QA_CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(740,360),(1280,720)]:
  pg=b.new_page(viewport={'width':w,'height':h},has_touch=w<900)
  pg.set_default_timeout(11000)
  erros=[]
  pg.on('pageerror',lambda e: (erros.append(str(e)),print('pageerror',e,flush=True)))
  def serve(r):
   if urlsplit(r.request.url).hostname != 'localhost':r.abort();return
   if r.request.resource_type in ('media','font') or (r.request.resource_type=='image' and not shots):r.abort();return
   path=urlsplit(r.request.url).path.lstrip('/')
   f=next((q/path for q in [here,fallback] if (q/path).is_file()),None)
   ct=guess_type(path)[0] or ('text/javascript' if path.endswith('.mjs') else None)
   r.fulfill(path=str(f),content_type=ct) if f else r.fulfill(status=404,body='')
  pg.route('**/*',serve)
  pg.goto('http://localhost:8981/'+root+'regiao1.html?mapa=C0')
  for sel in ['[data-acao=local]', '[data-ini=Brasinha]', '[data-acao=comecar-local]']:pg.locator('#conta-gate '+sel).click()
  pg.evaluate("""()=>{const s=window.regiao1.save();s.idle.exp.tut.trilha_interativa='concluido';
  document.body.classList.remove('cw-primeira-entrada');
  Object.assign(s.idle.equipe[0],{nivel:75,tier:5,estrelas:6});localStorage.setItem('cw_batalha_vel','3');localStorage.setItem('cw_auto_prox','0');
  s.idle.calaboucos ||= {}; s.idle.calaboucos.maiorNivel ||= {}; s.idle.calaboucos.maiorNivel['forja-rubra']=1;
  window.regiao1.salvar?.(); window.regiaoExp.abrir('calaboucos')}""")
  modal=pg.locator('#modal-exp')
  modal.locator('[data-cal-id="forja-rubra"]').click()
  modal.locator('[data-cal-nv="1"]').click()
  antes=modal.locator('[data-cal-repetir-antes="forja-rubra:1"]')
  assert antes.get_attribute('aria-pressed')=='false', 'toggle antes da luta começa desligado'
  arena=pg.locator('.arena')
  resultado=pg.locator('#res-batalha-overlay')
  botao=lambda: resultado.locator('[data-rb-repetir-auto="forja-rubra:1"]')
  lutas="()=>Object.keys(window.regiao1.save().idle.calaboucos.batalhasPagas||{}).length"
  contador=[0]
  def aguardar_resultado():
   cont=arena.locator('[data-continuar]')
   if cont.count() or not resultado.count():
    try: cont.click(timeout=4000)
    except Exception: pass
   resultado.locator('[data-rb-vitoria-mini]').or_(resultado.locator('.rb-mini-cabecalho')).first.wait_for(timeout=25000)
   contador[0]+=1
  modal.locator('[data-cal-lutar="forja-rubra:1"]').click()
  aguardar_resultado()
  # Layout global: mesmo cabeçalho/colunas da Campanha Mini, rótulo do modo atual.
  assert pg.evaluate("()=>document.getElementById('res-batalha-overlay').dataset.rbOrigem")=='calabouco'
  assert resultado.locator('.rb-mini-cabecalho small').text_content().strip()=='Calabouço de Relíquias'
  assert resultado.get_by_text('Forja Rubra · Andar 1',exact=False).first.is_visible()
  assert resultado.locator('[data-rb-participante]').count()>=1, 'participantes com dano/cura reais'
  assert resultado.locator('[data-rb-equipe]').is_visible()
  assert resultado.locator('[data-rb-prox]').text_content().strip()=='Andar 2 →'
  if shots: pg.screenshot(path=f'{shots}/calabouco-resultado-{w}x{h}.png')
  assert pg.evaluate(lutas)==1
  assert botao().get_attribute('aria-pressed')=='false'
  # Sem opt-in, nenhuma luta nova sozinha.
  pg.wait_for_timeout(3300)
  assert resultado.count() and botao().is_visible() and pg.evaluate(lutas)==1
  botao().click()
  assert resultado.get_by_text('Repetir Andar 1 em 3s').is_visible()
  if shots: pg.screenshot(path=f'{shots}/calabouco-repeticao-{w}x{h}.png')
  arena.get_by_text('Forja Rubra · Nv.1',exact=False).first.wait_for(timeout=7000)
  aguardar_resultado()
  # Segunda vitória do mesmo andar já veio da repetição e segue armada.
  assert pg.evaluate(lutas)==2
  assert botao().get_attribute('aria-pressed')=='true', 'repetição continua armada após a luta repetida'
  botao().click()
  assert botao().get_attribute('aria-pressed')=='false'
  botao().click()
  resultado.locator('[data-rb-voltar]').click()
  pg.wait_for_timeout(3500)
  assert pg.evaluate(lutas)==2 and not resultado.count() and not arena.is_visible(), 'Voltar cancela a repetição'
  # Opt-in antes da luta: Lutar já sai com a repetição ligada.
  modal.locator('[data-cal-nv="1"]').click()
  antes=modal.locator('[data-cal-repetir-antes="forja-rubra:1"]')
  antes.click()
  assert antes.get_attribute('aria-pressed')=='true'
  modal.locator('[data-cal-lutar="forja-rubra:1"]').click()
  aguardar_resultado()
  assert botao().get_attribute('aria-pressed')=='true', 'opt-in antes da luta arma o resultado'
  pg.keyboard.press('Escape')
  assert botao().get_attribute('aria-pressed')=='false', 'Esc cancela'
  resultado.locator('[data-rb-voltar]').click()
  assert not erros, erros
  print(w,h,f'{contador[0]} resultados; layout global, repetição armada/cancelada/antes da luta ok',flush=True)
  pg.close()
