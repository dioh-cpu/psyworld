#!/usr/bin/env python3
"""Checks portrait/landscape refuge stage, creature foot baseline and existing Cervomusgo loops."""
from __future__ import annotations
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server

VIEWPORTS = {
    "390x844": {"width": 390, "height": 844, "mobile": True},
    "844x390": {"width": 844, "height": 390, "mobile": True},
}

def run(name: str, out: Path) -> dict:
    vp = VIEWPORTS[name]
    out.mkdir(parents=True, exist_ok=True)
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, executable_path="/usr/bin/chromium", args=["--no-sandbox", "--disable-dev-shm-usage"])
            page = browser.new_page(viewport={"width": vp["width"], "height": vp["height"]}, is_mobile=vp["mobile"], has_touch=True)
            errors, http_errors = [], []
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.on("response", lambda resp: http_errors.append({"status": resp.status, "url": resp.url}) if resp.status >= 400 and "/api/" not in resp.url else None)
            page.goto(f"{base}/", wait_until="load", timeout=30000)
            page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
            page.goto(f"{base}/", wait_until="load", timeout=30000)
            page.locator("#conta-gate.vis").wait_for(timeout=15000)
            # Este E2E avalia o layout em retrato, então remove a camada que
            # bloqueia a interação do jogador em orientação portrait.
            page.evaluate("document.body.classList.add('ignorar-giro')")
            skip = page.locator("#modal-tutorial.aberto #btn-tut-pular").first
            if skip.is_visible(): skip.click()
            page.locator('#conta-gate [data-acao="local"]').first.click()
            page.locator('#conta-gate [data-ini="Brasinha"]').wait_for(timeout=10000)
            page.locator('#conta-gate [data-ini="Brasinha"]').click()
            page.locator('#conta-gate [data-acao="comecar-local"]').click()
            page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for(timeout=15000)
            page.evaluate("""() => {
              const s=window.regiao1.save(), base=s.idle.equipe[0];
              const roster=[
                {...base,uid:'qa-cervo-f1',especie:'Cervomusgo',tier:3,raridade:3,formaFase:1,arte:'assets/confusion/interface/estrategia/reinos/01/oniricos/cervomusgo/01.png'},
                {...base,uid:'qa-brasinha',especie:'Brasinha',tier:4,raridade:4,formaFase:1,arte:'assets/confusion/interface/estrategia/reinos/existentes/ignavor/01-brasinha.png'},
                {...base,uid:'qa-cervo-f2',especie:'Cervomusgo',tier:4,raridade:4,formaFase:2,arte:'assets/confusion/interface/estrategia/reinos/01/oniricos/cervomusgo/02.png'},
                {...base,uid:'qa-cervo-f3',especie:'Cervomusgo',tier:5,raridade:5,formaFase:3,arte:'assets/confusion/interface/estrategia/reinos/01/oniricos/cervomusgo/03.png'},
              ];
              s.idle.equipe=roster; s.idle.formacao=roster.map(m=>m.uid); s.idle.equipeCombate=[0,1,2,3];
              s.idle.exp=s.idle.exp||{}; s.idle.exp.tut=s.idle.exp.tut||{}; s.idle.exp.tut.trilha_interativa='concluido';
              window.regiao1.salvar(); window.regiaoExp.abrir('descanso');
            }""")
            page.locator('#modal-exp.aberto .ref-palco .ref-onirico').nth(3).wait_for(timeout=10000)
            page.wait_for_timeout(1200)
            report = page.evaluate("""() => {
              const r=e=>{const x=e.getBoundingClientRect();return{x:x.x,y:x.y,right:x.right,bottom:x.bottom,w:x.width,h:x.height}};
              const root=document.querySelector('.ref-cena'), stage=document.querySelector('.ref-palco');
              const units=[...document.querySelectorAll('.ref-onirico')].map(b=>({name:b.title,box:r(b),wrap:r(b.querySelector('.ref-sprite-wrap')),tag:r(b.querySelector('.ref-tag')),tier:b.querySelector('.ref-tag small')?.innerText,porte:getComputedStyle(b).getPropertyValue('--ref-porte').trim(),video:b.querySelector('video.ref-anim')?{readyState:b.querySelector('video.ref-anim').readyState,videoWidth:b.querySelector('video.ref-anim').videoWidth,paused:b.querySelector('video.ref-anim').paused,active:b.dataset.animAtivo==='1'}:null}));
              return {viewport:{w:innerWidth,h:innerHeight},bg:getComputedStyle(root).backgroundImage,stage:r(stage),units,scrollWidth:document.documentElement.scrollWidth,fullScreenVisible:!!document.querySelector('#btn-tela-cheia-global')};
            }""")
            shot=out/f"refugio-{name}.png"; page.screenshot(path=str(shot), full_page=False)
            joins=[abs(u['wrap']['bottom']-u['tag']['y']) for u in report['units']]
            report['spriteToGroundGapsPx']=[round(v,2) for v in joins]
            report['activeVideos']=sum(1 for u in report['units'] if u['video'] and u['video']['active'] and u['video']['videoWidth']>0)
            report['errors']=errors; report['httpErrors']=http_errors; report['screenshot']=str(shot)
            report['passed']=len(report['units'])==4 and all(gap<=2 for gap in joins) and report['scrollWidth']<=vp['width']+1 and all(u['box']['x']>=0 and u['box']['right']<=vp['width']+1 and u['box']['bottom']<=vp['height']+1 for u in report['units']) and report['activeVideos']==3 and not errors and not http_errors
            (out/f"refugio-{name}.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
            browser.close()
            return report
    finally:
        server.shutdown()

def main() -> int:
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--viewport',choices=VIEWPORTS,required=True)
    parser.add_argument('--out',type=Path,default=REPO_ROOT/'docs/qa/refugio-porte')
    args=parser.parse_args()
    result=run(args.viewport,args.out)
    print(json.dumps(result,ensure_ascii=False,indent=2))
    return 0 if result['passed'] else 1

if __name__=='__main__': sys.exit(main())
