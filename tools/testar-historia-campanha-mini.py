import json, threading, mimetypes, os
from functools import partial
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
def igual_sem_relogio(antes,depois):
 # O jogo atualiza os relógios em memória mesmo quando nenhuma fase é aberta.
 # Só os relógios de estratégi­a e fábrica são ignorados. O storage é
 # comparado separadamente byte a byte.
 def normalizar(texto):
  estado=json.loads(texto)
  idle=estado.get('idle',{})
  colecao=[*idle.get('estrategia',{}).values(),idle.get('exp',{}).get('fab',{})]
  for mesa in colecao:
   if isinstance(mesa,dict) and isinstance(mesa.get('gestao'),dict):
    mesa['gestao'].pop('ts',None)
  return estado
 return normalizar(antes)==normalizar(depois)
mimetypes.add_type('text/javascript','.mjs')
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*xs): pass
 def translate_path(self,path): return super().translate_path(path.removeprefix('/psyworld'))
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root))
threading.Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}'
url=origin+'/psyworld/confusion/web/teste-quarteirao/regiao1.html?testeLocal=1&historiaMini=1'
with sync_playwright() as sp:
 b=sp.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,reduced_motion='reduce')
 p.set_default_timeout(10000)
 errors=[]; requests=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/psyworld/') else (requests.append(r.request.url.split('?')[0]),r.abort()))
 # Adapt only auth-gate host for this isolated browser. Application source and
 # branch stay byte-for-byte. Never send a production request.
 account=(root/'confusion/web/teste-quarteirao/regiao1-conta.js').read_text()
 account=account.replace("u.origin === 'https://dioh-cpu.github.io'","u.origin === '"+origin+"'")
 p.route('**/regiao1-conta.js?*',lambda r:r.fulfill(body=account,content_type='text/javascript'))
 p.goto(url,wait_until='domcontentloaded')
 p.get_by_role('button',name='Escolher inicial',exact=True).click()
 p.locator('button[data-ini=Brasinha]').tap()
 p.get_by_role('button',name='Começar com Brasinha',exact=True).tap()
 p.get_by_role('button',name='Abrir Campanha Mini',exact=True).tap()
 for dica in p.get_by_role('button',name='Entendi ✓',exact=True).all():
  if dica.is_visible():dica.tap()
 p.locator('[data-cm-cap="1"]').first.tap()
 p.locator('[data-cm-fase="1-1"]').tap()
 fight=p.locator('[data-cm-lutar="1-1"]')
 story=p.locator('dialog[data-historia-mini]')
 arena=p.locator('#tela-batalha')
 before=p.evaluate('JSON.stringify(window.regiao1.save())')
 assert p.locator('[data-cm-extra="extra:C1"]').is_disabled()
 fight.tap()
 story.wait_for()
 assert story.get_by_text('Um toque sem vento',exact=True).is_visible()
 assert story.get_by_text('O sino tocou. Ninguém puxou a corda.',exact=True).is_visible()
 story.get_by_role('button',name='Avançar',exact=True).tap()
 assert story.get_by_text('Brasinha',exact=True).is_visible()
 p.keyboard.press('Escape');story.wait_for(state='hidden')
 assert not arena.is_visible()
 assert before==p.evaluate('JSON.stringify(window.regiao1.save())')
 p.wait_for_timeout(180)
 assert fight.evaluate("e => e === document.activeElement")
 fight.tap()
 story.get_by_role('button',name='Pular',exact=True).tap()
 arena.wait_for()
 arena.get_by_role('button',name='Fugir',exact=True).tap()
 arena.wait_for(state='hidden')
 print('pré-batalha e variante do inicial: avancei, Escape preservou save e foco, Pular abriu Arena real',flush=True)
 p.get_by_role('button',name='Diário da história',exact=True).tap()
 story.get_by_role('button',name='1-1 · Um toque sem vento').tap()
 assert story.get_by_text('O sino tocou. Ninguém puxou a corda.',exact=True).is_visible()
 p.keyboard.press('Escape')
 story.wait_for(state='hidden')
 # Seed only the disposable browser's in-memory save for a late route; do not save manually.
 p.evaluate("""() => {
   const s=window.regiao1.save();
   const cm=s.idle.campanhaMini ??= {};
   const fases=cm.fases ??= {};
   for(let n=1;n<=4;n++) fases['1-'+n]={vencida:true,estrelas:2};
   const m=s.idle.equipe.find(m=>m.especie==='Brasinha');
   m.nivel=25;
 }""")
 p.locator('[data-cm-fase="1-4"]').tap()
 x=p.locator('[data-cm-extra="extra:C1"]')
 assert x.is_enabled()
 seed=p.evaluate('JSON.stringify(window.regiao1.save())')
 persisted=p.evaluate('sessionStorage.getItem("cw-partida-teste-local")')
 x.tap()
 story.get_by_text('A Marca na Raiz',exact=True).wait_for()
 story.get_by_role('button',name='Pular',exact=True).tap()
 arena.wait_for()
 assert arena.get_by_text('Campanha Mini · Rota opcional',exact=True).is_visible()
 arena.get_by_role('button',name='Fugir',exact=True).tap()
 arena.wait_for(state='hidden')
 assert igual_sem_relogio(seed,p.evaluate('JSON.stringify(window.regiao1.save())'))
 assert persisted==p.evaluate('sessionStorage.getItem("cw-partida-teste-local")')
 x.tap();arena.wait_for()
 arena.locator("button[data-vel]").tap()
 # Manual battle through both waves and inspect post-victory dialogue.
 waves=set();actions=0
 for _ in range(320):
  if not arena.is_visible(): break
  text=arena.inner_text()
  for i in [1,2]:
   if f'Onda {i}/2' in text: waves.add(i)
  attack=arena.locator('button[data-acao="atacar"]:enabled').first
  skill=arena.locator('button[data-hab="0"]:enabled').first
  if skill.is_visible(): skill.tap();actions+=1
  elif attack.is_visible(): attack.tap();actions+=1
  else: p.wait_for_timeout(145)
 arena.wait_for(state='hidden')
 story.get_by_text('A Marca na Raiz',exact=True).wait_for()
 assert story.get_by_text('Pronto. Quem vier depois da gente também vai conseguir passar.',exact=True).is_visible()
 assert waves=={1,2} and actions>1,(waves,actions)
 assert igual_sem_relogio(seed,p.evaluate('JSON.stringify(window.regiao1.save())'))
 assert persisted==p.evaluate('sessionStorage.getItem("cw-partida-teste-local")')
 assert not errors,errors
 print(json.dumps(dict(ondas=sorted(waves),ataques=actions,semSalvar=True,semJsErrors=not errors),ensure_ascii=False),flush=True)
 b.close()
srv.shutdown()
