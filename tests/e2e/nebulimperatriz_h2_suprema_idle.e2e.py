"""Confere H2 e Suprema na Arena de Teste em dois tamanhos, normal e shiny.
A carga da Suprema é liberada só no estado descartável do teste.
Requer Playwright, Chromium e os arquivos locais.
"""
import sys,os,json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
os.chdir(ROOT)
sys.path.insert(0,str(ROOT / 'tools'))
OUT = Path(os.getenv('NEB_REVIEW_OUT', '/tmp/neb-review'))
OUT.mkdir(parents=True,exist_ok=True)
from e2e_jogador_novo import REPO_ROOT,start_static_server
from playwright.sync_api import sync_playwright
server,base=start_static_server(REPO_ROOT)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'),args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
  for w,h in [(914,411),(800,360)]:
   for shiny in [False,True]:
    for idx in [1,3]:
     pg=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
     pg.route('**/arena-teste.js', lambda route: route.fulfill(status=200, content_type='text/javascript', body=open('confusion/web/teste-quarteirao/arena-teste.js').read().replace('const tela = criarTelaBatalha();', 'const tela = criarTelaBatalha(); window.__testTela = tela;')))
     errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
     pg.goto(base+'/confusion/web/teste-quarteirao/arena-teste.html?onirico=Nebulimperatriz'+('&shiny=1' if shiny else ''))
     pg.fill('#nivel','100');pg.click('#iniciar')
     pg.wait_for_function("()=>document.querySelector('#tela-batalha .un.a .un-fig > video.anim-loop')?.readyState>=2",timeout=20000)
     if idx==3: pg.evaluate("()=>{window.__testTela.batalha().aliados[0].supremaMini.ataques=2;window.__testTela.render()}")
     pg.wait_for_function("()=>!!document.querySelector('#tela-batalha [data-hab=\"%s\"]:not(:disabled)')"%idx,timeout=60000)
     pg.click('#tela-batalha [data-hab="%s"]'%idx)
     pg.wait_for_function("()=>{let v=document.querySelector('.fx-clipe-no-lugar');return v && v.currentTime>0.7 && getComputedStyle(v).visibility==='visible'}",timeout=20000)
     details=pg.evaluate('''()=>{const v=document.querySelector('.fx-clipe-no-lugar'),f=v.parentElement,i=f.querySelector('video.anim-loop'),r=e=>{let x=e.getBoundingClientRect();return [x.x,x.y,x.width,x.height]};return {v:r(v),i:r(i),f:r(f),paused:i.paused,idle:getComputedStyle(i).visibility,clip:getComputedStyle(v).visibility,src:v.currentSrc, muted:v.muted, videos:document.querySelectorAll('.fx-clipe-no-lugar').length,fullscreen:document.querySelectorAll('[data-suprema-cinematica]').length}}''')
     tag=f'{w}x{h}-{"shiny" if shiny else "normal"}-{idx}'
     pg.screenshot(path=str(OUT / f'{tag}.png'))
     assert details['idle']=='hidden' and details['clip']=='visible'
     assert details['paused'] and not details['muted'] and details['videos']==1 and details['fullscreen']==0
     assert details['v'][2] < w and details['v'][3] < h and not errs
     print(tag,json.dumps(details),errs,flush=True)
     pg.wait_for_function("()=>!document.querySelector('.fx-clipe-no-lugar')",timeout=20000)
     pg.wait_for_function("()=>{const v=document.querySelector('.un.a video.anim-loop');return v && getComputedStyle(v).visibility==='visible' && !v.paused}",timeout=12000)
     print('restored',pg.evaluate("()=>[...document.querySelectorAll('.un.a .anim-loop')].map(v=>[getComputedStyle(v).visibility,v.paused])"),flush=True)
     pg.close()
  b.close()
finally:server.shutdown()
