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
const enter=({email})=>{const s=cfg(email.split('@')[0]);localStorage.setItem(K,JSON.stringify(s));listener?.('SIGNED_IN',s);return {data:{session:s}}};
return {auth:{getSession:async()=>({data:{session:JSON.parse(localStorage.getItem(K))}}),onAuthStateChange:fn=>{listener=fn;window.addEventListener('storage',e=>{if(e.key===K&&!e.newValue)listener?.('SIGNED_OUT',null);});},signInWithPassword:async v=>enter(v),signUp:async v=>enter(v),signOut:async opts=>{if(sessionStorage.getItem('cw-qa-sair-falha'))return {error:new Error('Mock offline')};localStorage.removeItem(K);listener?.('SIGNED_OUT',null);return {error:null};}}};};"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CW_QA_CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(740,360),(1280,720)]:
  ctx=b.new_context(viewport={'width':w,'height':h},has_touch=w<900)
  pg=ctx.new_page()
  pg.set_default_timeout(10000)
  remote={}; fall=[False]; config_offline=[False]
  def serve(r):
   u=urlsplit(r.request.url)
   if u.netloc=='cdn.jsdelivr.net':r.fulfill(body=sdk,headers={'content-type':'text/javascript','access-control-allow-origin':'*'});return
   if u.path=='/api/confusion-config':
    if config_offline[0]:r.abort('internetdisconnected');return
    r.fulfill(json={'configured':True,'supabaseUrl':'https://example.invalid','supabaseAnonKey':'qa-not-real'});return
   if u.path=='/api/confusion-save':
    uid=r.request.headers.get('authorization','').split(' ')[-1]
    if fall[0]:r.fulfill(status=503,json={'error':'Mock unavailable'});return
    if r.request.method=='PUT':remote[uid]=r.request.post_data_json['save']
    r.fulfill(json={'save':remote.get(uid),'version':1});return
   if u.hostname!='localhost':r.abort();return
   path=u.path.lstrip('/');f=next((q/path for q in [base,fallback] if (q/path).is_file()),None)
   r.fulfill(path=str(f),content_type=guess_type(path)[0] or 'text/javascript') if f else r.fulfill(status=404,body='')
  ctx.route('**/*',serve)
  pg.goto('http://localhost:8981/confusion/web/teste-quarteirao/regiao1.html?mapa=C0')
  gate=pg.locator('#conta-gate')
  def entrar(id):
   gate.locator('#cg-email').fill(id+'@example.invalid');gate.locator('#cg-senha').fill('qa-throwaway-password');gate.locator('button[type=submit]').click()
  def config():
   pg.evaluate("window.regiao1.save().idle.exp.tut.trilha_interativa='concluido';document.body.classList.remove('cw-primeira-entrada')")
   pg.locator('#modal-exp [data-desc-pop="atalhos"]').click()
   pg.locator('#modal-exp [data-desc-ir="config"]').click()
   pg.locator('#btn-sair-conta').click()
  gate.get_by_role('button',name='Jogar sem conta').wait_for()
  entrar('qa-a')
  gate.wait_for(state='hidden')
  pg.wait_for_function("window.regiaoConta?.estaLogado()")
  pg.reload();pg.wait_for_function("window.regiaoConta?.estaLogado()")
  outra=ctx.new_page()
  outra.goto(pg.url)
  outra.locator('#conta-gate [data-acao=continuar]').click()
  outra.wait_for_function("window.regiaoConta?.estaLogado()")
  outra.locator('#conta-gate').wait_for(state='hidden')
  pg.evaluate("sessionStorage.setItem('cw-qa-sair-falha','1')")
  config()
  gate.get_by_text('Não foi possível sair da conta.',exact=False).wait_for()
  assert pg.evaluate("localStorage.getItem('cw-qa-account')!==null")
  pg.evaluate("sessionStorage.removeItem('cw-qa-sair-falha')")
  gate.locator('[data-acao=sair]').click()
  gate.locator('#cg-email').wait_for()
  assert pg.evaluate("sessionStorage.getItem('cw-gate-ok')===null && localStorage.getItem('cw-qa-account')===null")
  outra.locator('#conta-gate #cg-email').wait_for()
  assert not outra.evaluate("window.regiaoConta.estaLogado()")
  assert outra.evaluate("sessionStorage.getItem('cw-gate-ok')===null")
  pg.reload();gate.locator('#cg-email').wait_for()
  assert not gate.locator('[data-acao=local]').count()
  assert pg.evaluate("window.regiao1.save().conta.uid")=='qa-a'
  fall[0]=True;entrar('qa-b')
  gate.get_by_text('Não foi possível ler o save',exact=False).wait_for()
  assert not pg.evaluate("window.regiaoConta?.estaLogado()")
  gate.get_by_role('button',name='Sair da conta',exact=True).click()
  gate.locator('#cg-email').wait_for()
  assert pg.evaluate("localStorage.getItem('cw-qa-account')===null")
  fall[0]=False;entrar('qa-b');gate.wait_for(state='hidden')
  pg.wait_for_function("window.regiaoConta?.estaLogado()")
  assert pg.evaluate("window.regiao1.save().conta.uid")=='qa-b'
  assert pg.evaluate("window.regiao1.save().conta.inicial")=='Gotalume'
  assert remote['qa-a']['regiao1']['conta']['inicial']=='Brasinha'
  config()
  gate.locator('#cg-email').wait_for()
  pg.reload();gate.locator('#cg-email').wait_for()
  assert not gate.locator('[data-acao=local]').count()
  pg.evaluate("sessionStorage.setItem('cw-gate-ok','1')")
  config_offline[0]=True
  pg.reload()
  gate.get_by_role('button',name='Tentar novamente').wait_for()
  assert not gate.locator('[data-acao=local]').count()
  config_offline[0]=False
  gate.get_by_role('button',name='Tentar novamente').click()
  gate.locator('#cg-email').wait_for()
  assert pg.evaluate("window.regiao1.save().conta.uid")=='qa-b'
  print(w,h,'login, erro offline, logout em duas abas, reload deslogado, fallback sem acesso ao save vinculado e troca de conta',flush=True)
  ctx.close()
