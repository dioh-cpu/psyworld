"""Revisão de diálogos do C1 pelo fluxo real, com partidas descartáveis."""
import json, threading, mimetypes, os, sys
from functools import partial
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(os.environ.get('QA_ROOT') or Path(__file__).resolve().parents[1])
caps=[int(x) for x in sys.argv[1:] if x.isnumeric()]
if not caps: raise SystemExit('Uso: rodar.py 1 2; opção QA_WINS=all|boss|none')
ns=[10,13,15,*([20]*9)]
win_mode=os.environ.get('QA_WINS','all')
mimetypes.add_type('text/javascript','.mjs')
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*xs): pass
 def translate_path(self,path): return super().translate_path(path.removeprefix('/psyworld'))
 def handle_one_request(self):
  try: super().handle_one_request()
  except (BrokenPipeError, ConnectionResetError): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root))
srv.request_queue_size=32
threading.Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}'
url=origin+'/psyworld/confusion/web/teste-quarteirao/regiao1.html?testeLocal=1&historiaProvisoriaC1=1'
def normalize(text):
 d=json.loads(text)
 idle=d.get('idle',{})
 idle.pop("ultimoTickMs",None)
 if isinstance(idle.get("energia"),dict): idle["energia"].pop("ultimoTickMs",None)
 for item in [*idle.get('estrategia',{}).values(),idle.get('exp',{}).get('fab',{})]:
  if isinstance(item,dict) and isinstance(item.get('gestao'),dict): item['gestao'].pop('ts',None)
 return d
def diffs(a,b,key=''):
 if isinstance(a,dict) and isinstance(b,dict):
  return [d for k in sorted(a.keys()|b.keys()) for d in diffs(a.get(k),b.get(k),key+'/'+k)]
 return [(key,a,b)] if a!=b else []
def sem_mudanca(antes,atual,persistido,agora):
 assert persistido==agora, 'save em armazenamento mudou'
 delta=diffs(normalize(antes),normalize(atual))
 assert not delta, repr(delta[:10])
def seed(p,c,stage):
 p.evaluate('''([c,stage,counts])=>{
 const s=window.regiao1.save(), idle=s.idle, cm=idle.campanhaMini??={};
 const f=cm.fases={}; for(let k=1;k<=c;k++)for(let n=1;n<=(k<c?counts[k-1]:stage-1);n++)f[k+"-"+n]={vencida:true,estrelas:2};
 const dados=idle.exp.concedidos??={}; for(let k=1;k<=c;k++) if(k<c||stage>counts[c-1]) dados['capitulo-'+k]=true;
 (idle.exp.tut??={}).trilha_interativa='concluido'; idle.exp.tut.domador_batalha=true;
 cm.licaoDomadorMiniPendente=false;
 if(idle.equipe.length<4) {
  const [original]=idle.equipe;
  if(original) {
   for(const especie of ['Ignaraz','Vaelirion','Florivel']){
    const m=structuredClone(original);
    Object.assign(m,{uid:'qa-'+especie,especie,inicial:false,origem:'qa'});idle.equipe.push(m);
   }
   idle.formacao=idle.equipe.slice(0,4).map(m=>m.uid);
  }
 }
 const codex=(idle.codex??={}).especies??={};
 for(const member of idle.equipe){member.nivel=400;member.estrelas=6;member.tier=6;codex[member.especie]??={visto:true,abates:0,capturas:0,obtido:true};}
 (idle.jogador??={}).atributos={for:2000,vit:500,men:2000,vin:0,sor:0};
 }''',[c,stage,ns])
with sync_playwright() as sp:
 b=sp.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/cw-headless-51/chrome'),args=['--no-sandbox'])
 for viewport, mobile in [({'width':844,'height':390},True), ({'width':1366,'height':768},False)]:
  c=1
  p=b.new_page(viewport=viewport,has_touch=mobile,is_mobile=mobile,reduced_motion='no-preference')
  p.set_default_timeout(14000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/psyworld/') and r.request.resource_type not in ('media','font') else r.abort())
  acct=(root/'confusion/web/teste-quarteirao/regiao1-conta.js').read_text().replace("u.origin === 'https://dioh-cpu.github.io'","u.origin === '"+origin+"'")
  p.route('**/regiao1-conta.js?*',lambda r:r.fulfill(body=acct,content_type='text/javascript'))
  p.goto(url,wait_until='domcontentloaded')
  p.get_by_role('button',name='Escolher inicial',exact=True).click()
  initial=['Brasinha','Gotalume','Sementil'][(c-1)%3]
  p.locator(f'button[data-ini="{initial}"]').click()
  p.get_by_role('button',name=f'Começar com {initial}',exact=True).click()
  p.get_by_role('button',name='Abrir Campanha Mini',exact=True).wait_for()
  seed(p,c,1)
  p.locator('[data-desc-ir=campanhaMini]:visible').first.click()
  for bt in p.get_by_role('button',name='Entendi ✓',exact=True).all():
   if bt.is_visible():bt.click()
  # O QA acelera esperas das animações, mas não decide vencedores.
  p.evaluate("""()=>{const native=window.setTimeout.bind(window);window.setTimeout=(f,d,...a)=>native(f,d>55&&d<9000?55:d,...a)}""")
  back=p.locator('[data-cm-voltar]').first
  if p.locator('[data-cm-fase]:visible').count(): back.click()
  p.locator(f'[data-cm-cap="{c}"]').first.click()
  story=p.locator('dialog[data-historia-mini]')
  arena=p.locator('#tela-batalha')
  result=p.locator('#res-batalha-overlay')
  def stored():
   return p.evaluate('sessionStorage.getItem("cw-partida-teste-local")')
  def snapshot():
   return p.evaluate('JSON.stringify(window.regiao1.save())')
  def arm_waves():
   p.evaluate(r'''() => {
    window.__qaWavesObserver?.disconnect();
    window.__qaWaveNumbers=new Set();
    const el=document.querySelector('#tela-batalha');
    const observe=()=>{
     for(const m of el.innerText.matchAll(/Onda (\d+)\s*\//g)) window.__qaWaveNumbers.add(Number(m[1]));
    };
    window.__qaWavesObserver=new MutationObserver(observe);
    window.__qaWavesObserver.observe(el,{childList:true,characterData:true,subtree:true});
   }''')
  def wait_won(expect_waves=None):
   waves=set();actions=0
   for _ in range(240):
    estado=p.evaluate('''() => {
     const e=document.querySelector('#tela-batalha');
     return e&&getComputedStyle(e).display!=='none' ? e.innerText : null;
    }''')
    if estado is None: break
    texto=estado
    for w in range(1,5):
     if f'Onda {w}/' in texto:waves.add(w)
    hint=p.get_by_role('button',name='Entendi ✓',exact=True).first
    atk=arena.locator('button[data-acao="atacar"]:enabled').first
    hab=arena.locator('button[data-hab="0"]:enabled').first
    if hint.is_visible(): hint.click()
    elif hab.is_visible():hab.click();actions+=1
    elif atk.is_visible():atk.click();actions+=1
    else:p.wait_for_timeout(70)
   arena.wait_for(state='hidden',timeout=4000)
   waves.update(p.evaluate('Array.from(window.__qaWaveNumbers ?? [])'))
   if expect_waves: assert len(waves)>=expect_waves,(waves,actions)
   return sorted(waves),actions
  for n in range(1,11):
   seed(p,1,n)
   fid=f'1-{n}'
   p.locator(f'[data-cm-fase="{fid}"]').click()
   fight=p.locator(f'[data-cm-lutar="{fid}"]')
   antes, antes_storage=snapshot(),stored()
   fight.click()
   if n==1:
    arena.wait_for()
    assert story.count()==0, 'A camada nova interceptou a 1-1'
   else:
    story.wait_for()
    initial=p.locator('dialog[data-hm-provisoria] .hm-text')
    pular=story.get_by_role('button',name='Pular',exact=True)
    assert initial.is_visible() and pular.is_visible(), fid
    rect=pular.bounding_box()
    assert rect['y']>=0 and rect['y']+rect['height']<=viewport['height']
    if n==2:
     point=p.locator('.hm-caption')
     def toque(el):
      el.tap() if mobile else el.click()
     story.get_by_text('Água de volta',exact=True).wait_for()
     assert initial.text_content() != 'Salinho e Pexinho estão nadando contra uma corrente que nem devia existir.'
     toque(point)
     assert initial.text_content() == 'Salinho e Pexinho estão nadando contra uma corrente que nem devia existir.'
     assert story.locator('.hm-progress').text_content()=='Fala 1 de 3'
     toque(point)
     assert story.locator('.hm-speaker').text_content()=='Brasinha'
     assert story.locator('.hm-progress').text_content()=='Fala 2 de 3'
     ativa=story.locator('.hm-portrait[data-ativo=true] img')
     if (root/'assets/confusion/interface/estrategia/reinos/existentes/ignavor/01-brasinha.png').is_file():
      assert "ignavor/01-brasinha.png" in ativa.get_attribute('src')
      p.wait_for_function("document.querySelector('.hm-portrait[data-ativo=true] img')?.naturalWidth>0")
     else:
      assert story.locator('.hm-portrait[data-ativo=true] img, .hm-portrait[data-ativo=true] svg').count()==1
     p.screenshot(path=os.getenv('QA_OUT','/tmp')+f"/vale-1-2-{viewport['width']}.png")
     sem_mudanca(antes,snapshot(),antes_storage,stored())
     toque(pular)
    else:
     sem_mudanca(antes,snapshot(),antes_storage,stored())
     pular.click()
    story.wait_for(state='hidden')
    arena.wait_for()
   if n==10:
    arm_waves()
    waves,actions=wait_won()
    assert p.evaluate("(id)=>window.regiao1.save().idle?.campanhaMini?.fases?.[id]?.vencida===true",fid), (waves,actions,p.locator('body').inner_text()[-1200:],errors)
    p.locator('dialog[data-hm-provisoria]').wait_for()
    assert story.get_by_text('O Vale voltou a dormir',exact=True).is_visible()
    assert story.get_by_role('button',name='Pular',exact=True).is_visible()
    story.get_by_role('button',name='Pular',exact=True).click()
    result.wait_for()
   else:
    arena.get_by_role('button',name='Fugir',exact=True).click()
    arena.wait_for(state='hidden')
    assert story.count()==0, 'Fuga abriu diálogo'
  assert not errors,errors
  print(f"{viewport}: 1-1 sem interceptação; 1-2 com dois toques; 9/9 entradas; chefe + epílogo",flush=True)
 b.close()
