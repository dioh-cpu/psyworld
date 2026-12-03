"""Alerta Brilhante da arena real: ondas, áudio, volta e prévia."""
import os
from pathlib import Path
from mimetypes import guess_type
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
ROOT = Path(__file__).resolve().parents[1]
URL = 'http://cw.local/'

def servir(route):
    path=urlsplit(route.request.url).path.lstrip('/')
    if path.endswith('qa-alerta.html'):
        return route.fulfill(content_type='text/html',body='<meta name="viewport" content="width=device-width,initial-scale=1">')
    f=ROOT/path
    if f.is_file(): return route.fulfill(path=str(f),content_type=guess_type(f.name)[0] or 'text/javascript')
    return route.fulfill(status=404,body='')

def avaliar(pg,preview=False):
    pg.evaluate("""(preview) => {
      localStorage.setItem('cw_fx_velocidade','3');
      if(preview) localStorage.setItem('cw-brilhante-previa','1');
      window.qaAlertas=[]; window.qaOsc=0;
      const AC=window.AudioContext, o=AC.prototype.createOscillator;
      AC.prototype.createOscillator=function(){window.qaOsc++;return o.apply(this,arguments)};
      const observer = new MutationObserver(xs=>{
        for(const x of xs) for(const n of x.addedNodes)
          if(n.matches?.('.cw-alerta-brilhante')) window.qaAlertas.push(n.textContent);
      });
      observer.observe(document.body,{subtree:true,childList:true});
    }""",preview)
    pg.evaluate("""async () => {
      const {criarTelaBatalha}=await import('./regiao1-batalha-tela.js');
      const tela=window.qaTela=criarTelaBatalha();
      tela.abrir({titulo:'QA · Brilhante',campanhaMini:true,auto:false,semente:8,
        aliados:[{especie:'Gotalume', nivel:70}],
        inimigos:[['Fanalino',3,'inseto',{brilhante:true}]],
        ondas:[[['Cervomusgo',4,'veneno',{brilhante:true}]]]});
    }""")

with sync_playwright() as p:
    br=p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
    for w,h,mudo,previa in [(1577,872,False,False),(740,360,True,False),(740,360,False,True)]:
        pg=br.new_page(viewport={'width':w,'height':h},has_touch=w<1000,reduced_motion='reduce' if w<1000 else 'no-preference')
        pg.route('**/*',servir)
        pg.goto(URL+'confusion/web/teste-quarteirao/qa-alerta.html')
        if mudo: pg.evaluate("localStorage.setItem('cw_fx_volume','0')")
        avaliar(pg,previa)
        aviso=pg.locator('#tela-batalha .cw-alerta-brilhante')
        if previa:
            expect(pg.locator('.un.i[data-brilhante]')).to_be_visible()
            assert not pg.evaluate('qaAlertas.length')
            assert pg.evaluate('qaOsc')==0
            pg.close(); print('prévia visual não alerta nem toca áudio',flush=True);continue
        expect(aviso).to_contain_text('ALERTA! ALERTA! ALERTA BRILHANTE!')
        expect(aviso).to_contain_text('Fanalino')
        assert aviso.evaluate("e=>getComputedStyle(e).pointerEvents==='none'")
        anim=aviso.evaluate('e=>getComputedStyle(e).animationName')
        assert anim==('none' if w<1000 else 'cw-alerta-brilhante-entrada'),anim
        assert pg.evaluate('qaOsc')==(0 if mudo else 5)
        pg.evaluate('qaTela.minimizar();qaTela.restaurar()')
        assert pg.evaluate('qaAlertas.length')==1
        pg.locator('#tela-batalha [data-acao=atacar]:enabled').first.click()
        pg.wait_for_function("() => qaAlertas.length===2 && qaAlertas[1].includes('Cervomusgo')",timeout=16000)
        pg.evaluate('qaTela.minimizar();qaTela.restaurar()')
        assert pg.evaluate('qaAlertas.length')==2
        print(w,h,'dois Brilhantes, uma vez por entrada, incluindo onda 2; mudo:',mudo,flush=True)
        pg.close()
    br.close()
