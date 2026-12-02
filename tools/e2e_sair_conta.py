"""E2E de Sair no navegador com provedor e saves descartáveis, sem tráfego externo."""
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
from pathlib import Path
import os
from mimetypes import guess_type
base=Path(__file__).resolve().parents[1]
fallback=Path(os.environ.get('CW_QA_ASSET_ROOT', base)).resolve()
sdk="""export const createClient=()=>{
let listener;const K='cw-qa-account';const cfg=(id)=>({user:{id,email:id+'@example.invalid',user_metadata:{inicial:id==='qa-b'?'Gotalume':'Brasinha'}},access_token:id});
const enter=({email})=>{const s=cfg(email.split('@')[0]);sessionStorage.setItem(K,JSON.stringify(s));listener?.('SIGNED_IN',s);return {data:{session:s}}};
return {auth:{getSession:async()=>({data:{session:JSON.parse(sessionStorage.getItem(K))}}),onAuthStateChange:fn=>{listener=fn;},signInWithPassword:async v=>enter(v),signUp:async v=>enter(v),signOut:async opts=>{if(sessionStorage.getItem('cw-qa-sair-falha'))return {error:new Error('Mock offline')};sessionStorage.removeItem(K);listener?.('SIGNED_OUT',null);return {error:null};}}};};"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CW_QA_CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(740,360),(1280,720)]:
  pg=b.new_page(viewport={'width':w,'height':h},has_touch=w<900)
  pg.set_default_timeout(10000)
  remote={}; fall=[False]
  def serve(r):
   u=urlsplit(r.request.url)
   if u.netloc=='cdn.jsdelivr.net':r.fulfill(body=sdk,headers={'content-type':'text/javascript','access-control-allow-origin':'*'});return
   if u.path=='/api/confusion-config':r.fulfill(json={'configured':True,'supabaseUrl':'https://example.invalid','supabaseAnonKey':'qa-not-real'});return
   if u.path=='/api/confusion-save':
    uid=r.request.headers.get('authorization','').split(' ')[-1]
    if fall[0]:r.fulfill(status=503,json={'error':'Mock unavailable'});return
    if r.request.method=='PUT':remote[uid]=r.request.post_data_json['save']
    r.fulfill(json={'save':remote.get(uid),'version':1});return
   if u.hostname!='localhost':r.abort();return
   path=u.path.lstrip('/');f=next((q/path for q in [base,fallback] if (q/path).is_file()),None)
   r.fulfill(path=str(f),content_type=guess_type(path)[0] or 'text/javascript') if f else r.fulfill(status=404,body='')
  pg.route('**/*',serve)
  pg.goto('http://localhost:8981/confusion/web/teste-quarteirao/regiao1.html?mapa=C0')
  gate=pg.locator('#conta-gate')
  def entrar(id):
   gate.locator('#cg-email').fill(id+'@example.invalid');gate.locator('#cg-senha').fill('qa-throwaway-password');gate.locator('button[type=submit]').click()
  def config():
   pg.evaluate("window.regiao1.save().idle.exp.tut.trilha_interativa='concluido';document.body.classList.remove('cw-primeira-entrada')")
   pg.locator('#modal-exp [data-desc-pop="atalhos"]').click()
   pg.locator('#modal-exp [data-desc-ir="config"]').click()
   pg.locator('#btn-sair-conta').click()
  entrar('qa-a')
  gate.wait_for(state='hidden')
  pg.wait_for_function("window.regiaoConta?.estaLogado()")
  pg.reload();pg.wait_for_function("window.regiaoConta?.estaLogado()")
  pg.evaluate("sessionStorage.setItem('cw-qa-sair-falha','1')")
  config()
  gate.get_by_text('Não foi possível sair da conta.',exact=False).wait_for()
  assert pg.evaluate("sessionStorage.getItem('cw-qa-account')!==null")
  pg.evaluate("sessionStorage.removeItem('cw-qa-sair-falha')")
  gate.locator('[data-acao=sair]').click()
  gate.locator('#cg-email').wait_for()
  assert pg.evaluate("sessionStorage.getItem('cw-gate-ok')===null && sessionStorage.getItem('cw-qa-account')===null")
  pg.reload();gate.locator('#cg-email').wait_for()
  assert pg.evaluate("window.regiao1.save().conta.uid")=='qa-a'
  fall[0]=True;entrar('qa-b')
  gate.get_by_text('Não foi possível ler o save',exact=False).wait_for()
  assert not pg.evaluate("window.regiaoConta?.estaLogado()")
  gate.get_by_role('button',name='Sair da conta',exact=True).click()
  gate.locator('#cg-email').wait_for()
  assert pg.evaluate("sessionStorage.getItem('cw-qa-account')===null")
  fall[0]=False;entrar('qa-b');gate.wait_for(state='hidden')
  pg.wait_for_function("window.regiaoConta?.estaLogado()")
  assert pg.evaluate("window.regiao1.save().conta.uid")=='qa-b'
  assert pg.evaluate("window.regiao1.save().conta.inicial")=='Gotalume'
  assert remote['qa-a']['regiao1']['conta']['inicial']=='Brasinha'
  config()
  gate.locator('#cg-email').wait_for()
  pg.reload();gate.locator('#cg-email').wait_for()
  gate.locator('[data-acao=local]').click()
  gate.wait_for(state='hidden')
  pg.reload();pg.locator('#modal-exp[data-tela=descanso]').wait_for()
  assert gate.is_hidden()
  config()
  gate.locator('#cg-email').wait_for()
  pg.reload();gate.locator('#cg-email').wait_for()
  assert pg.evaluate("window.regiao1.save().conta.uid")=='qa-b'
  print(w,h,'modo convidado preservado; entrar, recarregar logado, falha visível, Sair, recarregar deslogado, troca de conta e save separado',flush=True)
  pg.close()
