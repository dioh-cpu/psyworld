from pathlib import Path
import os,re
from urllib.parse import urlsplit
from mimetypes import guess_type
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
URL='https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1'
def serve(r):
 u=urlsplit(r.request.url)
 if u.hostname!='dioh-cpu.github.io':return r.abort()
 p=ROOT/u.path.removeprefix('/psyworld/')
 if p.is_file():return r.fulfill(path=str(p),content_type=guess_type(p.name)[0] or 'text/javascript')
 return r.fulfill(status=404,body='')
def game(b,w,h):
 p=b.new_page(viewport={'width':w,'height':h},has_touch=w<900,reduced_motion='reduce')
 p.set_default_timeout(8000); errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 p.route('**/*',serve);p.route('**/*.{mp4,webm,mp3,ogg}',lambda r:r.abort())
 p.add_init_script("localStorage.setItem('cw_batalha_vel','3');localStorage.setItem('cw_auto_prox','0')")
 p.goto(URL,wait_until='domcontentloaded')
 for sel in ('[data-acao=local]','[data-ini=Gotalume]','[data-acao=comecar-local]'):
  p.locator('#conta-gate '+sel).click()
 p.evaluate("""() => {
  const s=regiao1.save();s.idle.exp.tut.trilha_interativa='concluido';
  document.body.classList.remove('cw-primeira-entrada');s.idle.equipe[0].nivel=99;
  s.idle.equipe[0].xp=5000000;s.idle.campanhaMini.fases['1-1']={vencida:true,estrelas:3,concluidas:1};
  regiao1.salvar();regiaoExp.abrir('descanso');
 }""")
 return p,errors
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CW_QA_CHROMIUM'],args=['--no-sandbox','--disable-webgl'])
 for w,h,automatico in [(1280,720,False),(568,320,True)]:
  p,errors=game(b,w,h)
  p.locator('#modal-exp [data-desc-ir=campanhaMini]').click()
  p.locator('#modal-campanha-mini [data-cm-cap="1"]').first.click()
  p.locator('#modal-campanha-mini [data-cm-fase="1-2"]').click()
  p.locator('#modal-campanha-mini [data-cm-lutar="1-2"]').click()
  r=p.locator('#res-batalha-overlay');expect(r).to_contain_text('Vitória',timeout=32000)
  assert p.evaluate("regiao1.save().idle.campanhaMini.fases['1-2'].vencida")
  r.locator('[data-rb-toggle-auto]' if automatico else '[data-rb-prox]').click()
  expect(p.locator('#tela-batalha .tb-tit')).to_contain_text('Campanha Mini · 1-3',timeout=8000)
  assert not errors,errors
  print(w,h,'Mini: vitória real 1-2 -> 1-3, via '+('avanço automático' if automatico else 'Próxima fase'),flush=True)
  p.close()
  p,errors=game(b,w,h)
  p.locator('#modal-exp [data-desc-ir=oniricos]').click()
  modal=p.locator('#modal-exp')
  rail=modal.locator('.inv-rail');expect(rail.locator('button')).to_have_count(3)
  assert not re.search(r'Quinzenal|Mensal',rail.inner_text())
  expect(modal.locator('.adv-vitrine')).to_be_visible()
  rail.locator('[data-inv-banner-semanal="1"]').click()
  expect(modal).to_contain_text('Nebulimperatriz')
  expect(modal.locator('.adv-vitrine')).to_have_count(0)
  rail.locator('[data-inv-banner-semanal="0"]').click()
  expect(modal.locator('.adv-vitrine')).to_be_visible()
  assert not errors,errors
  print(w,h,'Invocação: Permanente -> Semanal -> Permanente; Sazonal visível, sem abas aposentadas',flush=True)
  p.close()
 b.close()
