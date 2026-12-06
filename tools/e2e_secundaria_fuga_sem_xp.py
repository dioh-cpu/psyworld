"""Fuga sem XP e resgate único após duas vitórias nas Secundárias."""
from pathlib import Path
import os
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
 p.add_init_script("localStorage.setItem('cw_batalha_vel','1');localStorage.setItem('cw_auto_prox','0')")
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
 for w,h in [(1280,720),(568,320)]:
  p,errors=game(b,w,h)
  p.evaluate("""() => { const s=regiao1.save(); s.idle.campanhaMini.fases['1-3']={vencida:true,estrelas:3,concluidas:1}; regiaoExp.abrir('missoes',1); }""")
  modal=p.locator('#modal-exp');m='par_1_1'
  modal.locator(f'[data-mis-par-sel="{m}"]').click()
  arena=p.locator('#tela-batalha'); result=p.locator('#res-batalha-overlay')
  def saldo():
   return p.evaluate("() => { const s=regiao1.save();return [s.idle.equipe[0].xp,s.recompensas.diamantes,Object.keys(s.idle.missoes.paralelasConcluidas).length] }")
  # Arena preparada apenas para este caso: sobra um inimigo vivo depois do primeiro abate.
  p.evaluate("""async () => {
    const { MISSOES_PARALELAS_CATALOGO } = await import('./regiao1-missoes-regras.js');
    const etapa = MISSOES_PARALELAS_CATALOGO.find(p => p.id === 'par_1_1').etapas.find(e => e.id === 'b1');
    const [especie, , elemento] = etapa.inimigos[0];
    window.restaurarEncontroQA = () => { etapa.inimigos = copia; };
    const copia = etapa.inimigos;
    etapa.inimigos = [[especie, 1, elemento, {}], [especie, 99, elemento, { bonus: { hp: 50 } }]];
  }""")
  antes=saldo()
  assert modal.locator(f'[data-mis-par-resgatar="{m}"]').count()==0
  modal.locator(f'[data-mis-par-lutar="{m}"]').click()
  auto=arena.locator('[data-auto]')
  if not auto.evaluate("e=> e.classList.contains('on')"):auto.click()
  expect(arena.locator('.un.i.morto').first).to_be_attached(timeout=9000)
  arena.locator('[data-fugir]').click()
  expect(result).to_contain_text('Batalha abandonada')
  assert saldo()==antes,{'antes':antes,'depois':saldo()}
  result.locator('[data-rb-voltar]').click()
  p.evaluate("window.restaurarEncontroQA(); localStorage.setItem('cw_batalha_vel','3')")
  assert modal.locator(f'[data-mis-par-resgatar="{m}"]').count()==0
  modal.locator(f'[data-mis-par-lutar="{m}"]').click()
  auto=arena.locator('[data-auto]')
  if not auto.evaluate("e=>e.classList.contains('on')"):auto.click()
  expect(result).to_contain_text('Etapa concluída.',timeout=30000)
  assert saldo()[1:]==antes[1:]
  result.locator('[data-mis-par-proxima]').click()
  expect(result).to_contain_text('Prêmio pronto para resgatar',timeout=30000)
  assert saldo()[1:]==antes[1:]
  result.locator('[data-rb-voltar]').click()
  modal.locator(f'[data-mis-par-resgatar="{m}"]').click()
  assert saldo()[1:]==[antes[1]+30,antes[2]+1],saldo()
  assert modal.locator(f'[data-mis-par-resgatar="{m}"]').count()==0 and not errors,errors
  print(w,h,'Secundária: fuga após abate sem XP, duas vitórias e prêmio único de 30 diamantes',flush=True)
  p.close()
 b.close()
