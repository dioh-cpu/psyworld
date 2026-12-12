"""E2E: na Arena de Teste, Nebulimperatriz Normal e Shiny tocam H1, H2, H3 e a Suprema no lugar do idle
(mesmo quadro e base, sem tela cheia, zoom, piscada ou sprite duplicado), com o rastro até o alvo e a volta.
Desktop 1280×720 e celular 844×390. Navegador: PLAYWRIGHT_CHROMIUM_EXECUTABLE."""
import os, sys, json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools'))
from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server
ARGS=['--no-sandbox','--no-zygote','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--in-process-gpu','--autoplay-policy=no-user-gesture-required']
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/e2e-neb'
import os; os.makedirs(OUT,exist_ok=True)
MON = r"""() => {
  const caixaAlfa = (v) => { // bbox do alfa em fração do quadro
    const c=document.createElement('canvas'); c.width=v.videoWidth; c.height=v.videoHeight; if(!c.width) return null;
    const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(v,0,0); const d=g.getImageData(0,0,c.width,c.height).data;
    let x0=1e9,y0=1e9,x1=-1,y1=-1; for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){ if(d[(y*c.width+x)*4+3]>96){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; } }
    return x1<0?null:{x0:x0/c.width,y0:y0/c.height,x1:(x1+1)/c.width,y1:(y1+1)/c.height};
  };
  const telaIdle = (v) => { const b=caixaAlfa(v); if(!b) return null; const R=v.getBoundingClientRect();
    const m=/inset\(([^)]*)\)/.exec(getComputedStyle(v).objectViewBox||''); const a=m?m[1].trim().split(/\s+/).map(x=>parseFloat(x)/100):[0];
    const [t,r=t,bb=t,l=r]=a; const W=v.videoWidth,H=v.videoHeight, vw=W*(1-l-r), vh=H*(1-t-bb), s=Math.min(R.width/vw,R.height/vh);
    const cl=R.left+(R.width-vw*s)/2, ct=R.top+R.height-vh*s;
    return { topo: ct+(b.y0-t)*H*s, base: ct+(b.y1-t)*H*s, alt:(b.y1-b.y0)*H*s, larg:(b.x1-b.x0)*W*s }; };
  const telaClip = (v) => { const b=caixaAlfa(v); if(!b) return null; const R=v.getBoundingClientRect();
    return { topo:R.top+b.y0*R.height, base:R.top+b.y1*R.height, alt:(b.y1-b.y0)*R.height, larg:(b.x1-b.x0)*R.width }; };
  const vis = (e) => { if(!e) return false; const s=getComputedStyle(e); return s.display!=='none' && s.visibility!=='hidden' && parseFloat(s.opacity)>0.01; };
  let A=document.querySelector('#tela-batalha .un.a'), F=A.querySelector('.un-fig');
  const campo=document.querySelector('#tela-batalha .tb-campo')||A.parentElement;
  const idle0=F.querySelector(':scope>video.anim-loop');
  const M = window.__mon = { amostras:0, comClipe:0, duplicado:0, piscada:0, telaCheia:0, zoom:0, idleAntes: idle0 && telaIdle(idle0), clipe:null, desloc:[], fim:false, srcs:new Set(), alvosPos:null };
  const ant = A.getBoundingClientRect(); M.origem={x:ant.left+ant.width/2};
  M.inimigos=[...document.querySelectorAll('#tela-batalha .un.i')].map(u=>{const r=u.querySelector('.un-fig').getBoundingClientRect();return {nome:u.dataset.especie,x:r.left+r.width/2,base:r.bottom,w:r.width};});
  M.aliados=[...document.querySelectorAll('#tela-batalha .un.a')].map(u=>{const r=u.querySelector('.un-fig').getBoundingClientRect();return {x:r.left+r.width/2};});
  let visto=false, depois=0;
  const tick = () => {
    M.amostras++;
    if (!A.isConnected) { M.reconectado=(M.reconectado||0)+1; A=document.querySelector('#tela-batalha .un.a'); if(!A){ M.fimBatalha=true; M.fim=true; M.transformFinal='none'; M.idleFinal=true; M.srcs=[...M.srcs]; return; } F=A.querySelector('.un-fig'); }
    const clipG=document.querySelector('.fx-clipe-no-lugar'); if (clipG && !F.contains(clipG)) M.clipeForaDoAtor=(M.clipeForaDoAtor||0)+1;
    const clip=F.querySelector('.fx-clipe-no-lugar'), idle=F.querySelector(':scope>video.anim-loop');
    const imgs=[...F.querySelectorAll('img')];
    if (document.querySelector('video[data-suprema-cinematica]')) M.telaCheia++;
    const ativo = F.dataset.clipeNoLugar==='1' || getComputedStyle(A).transform!=='none'; const ct=getComputedStyle(campo).transform; if (ativo && ct && ct!=='none' && !/^matrix\(1, 0, 0, 1,/.test(ct)) M.zoom++;
    const cv = clip && vis(clip) && F.dataset.clipeNoLugar==='1';
    const iv = vis(idle) && !(F.dataset.clipeNoLugar==='1'), mv = imgs.some(im=>vis(im)) && !(F.dataset.clipeNoLugar==='1');
    if (clip) { visto=true; M.srcs.add(new URL(clip.currentSrc||clip.src).pathname.split('/').slice(-2).join('/')); }
    if (cv) { M.comClipe++; if (iv||mv) M.duplicado++;
      const tr=new DOMMatrixReadOnly(getComputedStyle(A).transform==='none'?undefined:getComputedStyle(A).transform);
      M.desloc.push(tr.m41);
      if (!M.clipe && clip.readyState>=2 && clip.currentTime>0.6) { const c=telaClip(clip); if(c){ c.topo-=tr.m42; c.base-=tr.m42; M.clipe=c; M.clipeDx=tr.m41; M.clipeCx=clip.getBoundingClientRect().left+clip.getBoundingClientRect().width/2; } }
    } else if (visto && !iv && !mv && !clip) { M.piscada++; (M.pisc||=[]).push([M.amostras, (idle?.src||'').split('/').slice(-1)[0], idle&&getComputedStyle(idle).visibility, idle?.readyState, F.dataset.animAtivo, F.dataset.poseAtiva, imgs.map(im=>getComputedStyle(im).visibility).join()]); }
    else if (!cv && !iv && !mv && F.dataset.clipeNoLugar!=='1' && M.comClipe>0) M.piscada++;
    if (visto && !clip) { depois++; if (depois>45) { M.fim=true; const tr=getComputedStyle(A).transform; M.transformFinal=tr; M.idleFinal=vis(idle); M.srcs=[...M.srcs]; return; } }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  M.log=[]; const t0=performance.now();
  new MutationObserver(ms=>{for(const m of ms){for(const n of m.removedNodes){ if(n.nodeType!==1) continue; if(n.matches?.('.un.a')||n.querySelector?.('.un.a')) M.log.push(['un.a removido',Math.round(performance.now()-t0), m.target.className]); if(n.matches?.('.fx-clipe-no-lugar')) M.log.push(['clipe removido',Math.round(performance.now()-t0)]);} for(const n of m.addedNodes){ if(n.nodeType===1&&n.matches?.('.fx-clipe-no-lugar')) M.log.push(['clipe entrou',Math.round(performance.now()-t0)]); if(n.nodeType===1&&(n.matches?.('.un.a')||n.querySelector?.('.un.a'))) M.log.push(['un.a novo',Math.round(performance.now()-t0), m.target.className]); }}}).observe(document.querySelector('#tela-batalha'),{subtree:true,childList:true});
  return M.idleAntes;
}"""
def turno_jogador(pg, t=90000):
    pg.wait_for_function("()=>[...document.querySelectorAll('#tela-batalha [data-hab]')].some(b=>!b.disabled) || !document.querySelector('#tela-batalha:not([hidden])')", timeout=t)
def run(pg, idx, alvo=None):
    try: turno_jogador(pg)
    except Exception:
        pg.screenshot(path=OUT+'/timeout.png'); print('TIMEOUT', pg.evaluate("()=>[document.querySelector('#tela-batalha')?.hidden, [...document.querySelectorAll('#tela-batalha [data-hab],#tela-batalha [data-acao]')].map(b=>(b.dataset.hab||b.dataset.acao)+':'+b.disabled).join(' '), document.querySelector('.tb-turno, .tb-vez, [data-vez]')?.textContent]")); raise
    b=pg.locator(f'#tela-batalha [data-hab="{idx}"]')
    if b.is_disabled(): return None
    pg.evaluate(MON)
    b.click()
    pg.wait_for_timeout(250)
    if alvo is not None and not pg.evaluate("()=>!!document.querySelector('.fx-clipe-no-lugar')||window.__mon.amostras>0&&false"):
        sel=pg.locator('#tela-batalha .un.i').nth(alvo)
        try: sel.click(timeout=1500)
        except Exception: pass
    try: pg.wait_for_function("()=>window.__mon.fim", timeout=25000, polling=200)
    except Exception:
        print('PRESO', pg.evaluate("()=>{const m=window.__mon;return JSON.stringify({a:m.amostras,c:m.comClipe,p:m.piscada,r:m.reconectado,f:m.clipeForaDoAtor,log:m.log,un:document.querySelectorAll('#tela-batalha .un.a').length, hid:document.querySelector('#tela-batalha')?.hidden})}")); pg.screenshot(path=OUT+'/preso.png'); raise
    m=pg.evaluate("()=>{const m=window.__mon;return {pisc:null,reconectado:0,clipeForaDoAtor:0,log:null,fimBatalha:false,...m, desloc:[Math.min(...m.desloc),Math.max(...m.desloc)]}}")
    return m
res=[]; ok=True
server, base = start_static_server(REPO_ROOT)
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or None,args=ARGS)
    import os as _o
    VPS=[({'width':1280,'height':720},False),({'width':844,'height':390},True)][:int(_o.environ.get('NVP','2'))]
    for vp,touch in VPS:
      for shiny in ((False,) if _o.environ.get('SO_NORMAL') else (False,True)):
        pg=br.new_page(viewport=vp,has_touch=touch)
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        bad=[]; pg.on('response',lambda r: bad.append(r.url) if r.status>=400 else None)
        pg.goto(base+'/confusion/web/teste-quarteirao/arena-teste.html?onirico=Nebulimperatriz'+('&shiny=1' if shiny else ''))
        pg.wait_for_timeout(1200)
        assert pg.locator('#brilhante').is_checked()==shiny
        pg.fill('#nivel','100'); pg.click('#iniciar'); pg.wait_for_function("()=>document.querySelector('#tela-batalha .un.a .un-fig > video.anim-loop')?.readyState>=2",timeout=15000)
        pg.wait_for_timeout(800)
        tag=f"{vp['width']}x{vp['height']}-{'shiny' if shiny else 'normal'}"
        pg.screenshot(path=f'{OUT}/{tag}-idle.png')
        for idx,alvo in [(0,2),('atacar',2),(3,None),(1,None),(2,None)]:
          if idx=='atacar':
            turno_jogador(pg); pg.click('#tela-batalha [data-acao="atacar"]'); pg.wait_for_timeout(250)
            try: pg.locator('#tela-batalha .un.i').nth(alvo).click(timeout=1500)
            except Exception: pass
            pg.wait_for_timeout(1500); continue
          m=run(pg,idx,alvo)
          ok_ = m and m['comClipe']>10 and m['duplicado']==0 and m['piscada']==0 and m['telaCheia']==0 and m['zoom']==0 and m['idleFinal'] and m['transformFinal'] in ('none','matrix(1, 0, 0, 1, 0, 0)')
          r={'tela':tag,'hab':idx,'ok':bool(ok_),**{k:m[k] for k in ('comClipe','duplicado','piscada','telaCheia','zoom','srcs','desloc','idleFinal','transformFinal','clipeCx','pisc','reconectado','clipeForaDoAtor','log','fimBatalha')}, 'idle':m['idleAntes'],'clipe':m['clipe'],'inimigos':m['inimigos'],'origem':m['origem']} if m else {'tela':tag,'hab':idx,'ok':False}
          res.append(r); ok&=bool(ok_)
          print(json.dumps(r,ensure_ascii=False),flush=True)
        print(tag,'erros:',errs,'404:',[u for u in bad if 'favicon' not in u],flush=True)
        ok&= not errs
        pg.close()
finally:
  server.shutdown()
json.dump(res,open(f'{OUT}/res.json','w'),ensure_ascii=False,indent=1)
print('OK' if ok else 'FALHOU')
sys.exit(0 if ok else 1)
