"""E2E (celular 844×390, toque): se o clipe da habilidade da Nebulimperatriz falhar ou perder o
enquadramento, ela volta à posição original, o idle reaparece e a habilidade não toca duas vezes.
Casos: controle, clipe não carrega, erro no meio do clipe, idle sem medidas no meio e giro de tela.
Normal e Shiny. Navegador: PLAYWRIGHT_CHROMIUM_EXECUTABLE."""
import os, sys, json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools'))
from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server
ARGS=['--no-sandbox','--no-zygote','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--in-process-gpu','--autoplay-policy=no-user-gesture-required']
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/e2e-neb-falha'
os.makedirs(OUT,exist_ok=True)
MON = r"""() => {
  const vis = (e) => { if(!e||!e.isConnected) return false; const s=getComputedStyle(e); return s.display!=='none' && s.visibility!=='hidden' && parseFloat(s.opacity)>0.01; };
  const A=document.querySelector('#tela-batalha .un.a'), F=A.querySelector('.un-fig');
  const M = window.__mon = { clipesEntraram:0, numeros:[], videosFx:0, maxDx:0, fim:false, quadrosClipe:0 };
  const r0=A.getBoundingClientRect(); M.origem={x:r0.left,y:r0.top};
  new MutationObserver(ms=>{for(const m of ms) for(const n of m.addedNodes){ if(n.nodeType!==1) continue;
    if(n.matches('.fx-clipe-no-lugar')) M.clipesEntraram++;
    else if(n.matches('video') && !n.matches('.anim-loop')) M.videosFx++;
    if(n.matches('.fx-num') && !n.hasAttribute('data-fx-estado') && /\d/.test(n.textContent)) M.numeros.push(n.textContent.trim()); }})
    .observe(document.body,{subtree:true,childList:true});
  let parado=0, comecou=false;
  const tick=()=>{
    if(!A.isConnected){ M.fim=true; M.desconectado=true; return; }
    const tr=getComputedStyle(A).transform, dx=tr==='none'?0:new DOMMatrixReadOnly(tr).m41;
    M.maxDx=Math.max(M.maxDx,Math.abs(dx));
    if(F.querySelector('.fx-clipe-no-lugar')) M.quadrosClipe++;
    const ocupado = Math.abs(dx)>0.5 || F.dataset.clipeNoLugar==='1' || F.querySelector('.fx-clipe-no-lugar') || M.numeros.length===0;
    if(ocupado){ comecou=true; parado=0; } else if(comecou) parado++;
    if(comecou && parado>20){ const r=A.getBoundingClientRect(), idle=F.querySelector(':scope>video.anim-loop');
      Object.assign(M,{fim:true, transformFinal:tr, desvioFinal:Math.hypot(r.left-M.origem.x, r.top-M.origem.y),
        idleVisivel:vis(idle), atributoClipe:F.dataset.clipeNoLugar||null, clipeRestante:!!document.querySelector('.fx-clipe-no-lugar')}); return; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}"""
QUEBRA = {
  'erro_no_meio': "()=>{const v=document.querySelector('.fx-clipe-no-lugar'); v.dispatchEvent(new Event('error'));}",
  'sem_enquadramento': "()=>{const idle=document.querySelector('#tela-batalha .un.a .un-fig>video.anim-loop'); Object.defineProperty(idle,'getBoundingClientRect',{configurable:true,value:()=>new DOMRect(0,0,0,0)}); setTimeout(()=>delete idle.getBoundingClientRect,700);}",
}
res=[]; ok=True
server, base = start_static_server(REPO_ROOT)
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or None,args=ARGS)
    for shiny in (False,True):
      for caso in ('controle','nao_carrega','erro_no_meio','sem_enquadramento','giro_de_tela'):
        pg=br.new_page(viewport={'width':844,'height':390},has_touch=True)
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        if caso=='nao_carrega': pg.route('**/h1-arena.webm', lambda r: r.abort())
        pg.goto(base+'/confusion/web/teste-quarteirao/arena-teste.html?onirico=Nebulimperatriz'+('&shiny=1' if shiny else ''))
        pg.wait_for_timeout(1000)
        pg.fill('#nivel','100'); pg.click('#iniciar')
        pg.wait_for_function("()=>document.querySelector('#tela-batalha .un.a .un-fig > video.anim-loop')?.readyState>=2",timeout=15000)
        pg.wait_for_function("()=>[...document.querySelectorAll('#tela-batalha [data-hab]')].some(b=>!b.disabled)",timeout=60000)
        pg.wait_for_timeout(600)
        pg.evaluate(MON)
        pg.click('#tela-batalha [data-hab="0"]'); pg.wait_for_timeout(250)
        try: pg.locator('#tela-batalha .un.i').nth(2).click(timeout=1500)
        except Exception: pass
        if caso in QUEBRA or caso=='giro_de_tela':
          pg.wait_for_function("()=>{const v=document.querySelector('.fx-clipe-no-lugar');return v&&v.currentTime>0.5}",timeout=20000,polling=50)
          if caso=='giro_de_tela':
            pg.set_viewport_size({'width':390,'height':844}); pg.wait_for_timeout(500); pg.set_viewport_size({'width':844,'height':390})
          else: pg.evaluate(QUEBRA[caso])
        pg.wait_for_function("()=>window.__mon.fim",timeout=40000,polling=200)
        m=pg.evaluate("()=>window.__mon")
        tag=f"{'shiny' if shiny else 'normal'}-{caso}"
        pg.screenshot(path=f'{OUT}/{tag}.png')
        esperado_clipe = 0 if caso=='nao_carrega' else 1
        ok_ = (not m.get('desconectado') and m['transformFinal'] in ('none','matrix(1, 0, 0, 1, 0, 0)') and m['desvioFinal']<1
               and m['idleVisivel'] and not m['atributoClipe'] and not m['clipeRestante']
               and m['clipesEntraram']==esperado_clipe and len(m['numeros'])==1 and not errs)
        if caso=='controle': ok_ = ok_ and m['maxDx']>100
        r={'caso':tag,'ok':bool(ok_),**{k:m.get(k) for k in ('clipesEntraram','numeros','videosFx','maxDx','quadrosClipe','transformFinal','desvioFinal','idleVisivel','atributoClipe','clipeRestante')},'erros':errs}
        res.append(r); ok&=bool(ok_); print(json.dumps(r,ensure_ascii=False),flush=True)
        pg.close()
finally:
  server.shutdown()
json.dump(res,open(f'{OUT}/res.json','w'),ensure_ascii=False,indent=1)
print('OK' if ok else 'FALHOU')
sys.exit(0 if ok else 1)
