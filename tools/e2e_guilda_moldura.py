#!/usr/bin/env python3
"""Playwright screenshots and layout checks for the Guild contracts panel."""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server

VIEWPORTS = {
    "1280x720": {"width": 1280, "height": 720, "mobile": False},
    "844x390": {"width": 844, "height": 390, "mobile": True},
    "740x360": {"width": 740, "height": 360, "mobile": True},
    "390x844": {"width": 390, "height": 844, "mobile": True},
}

def run(name: str, out: Path, label: str) -> dict:
    viewport = VIEWPORTS[name]
    out.mkdir(parents=True, exist_ok=True)
    server, base_url = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, executable_path="/usr/bin/chromium", args=["--disable-dev-shm-usage", "--disable-gpu"])
            context = browser.new_context(viewport={"width": viewport["width"], "height": viewport["height"]}, is_mobile=viewport["mobile"], has_touch=viewport["mobile"])
            page = context.new_page()
            errors = []
            http_errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("response", lambda r: http_errors.append({"status": r.status, "url": r.url}) if r.status >= 400 and "/api/" not in r.url else None)
            page.goto(f"{base_url}/", wait_until="load", timeout=30000)
            page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
            page.reload(wait_until="load")
            page.locator("#conta-gate.vis").wait_for(timeout=12000)
            if page.locator("#btn-continuar-pe").is_visible():
                page.locator("#btn-continuar-pe").click(force=True)
            skip = page.locator("#modal-tutorial.aberto #btn-tut-pular").first
            if skip.count():
                try: skip.click(timeout=1500)
                except Exception: pass
            page.locator('#conta-gate [data-acao="local"]').first.click()
            page.locator('#conta-gate [data-ini="Brasinha"]').wait_for(timeout=8000)
            page.locator('#conta-gate [data-ini="Brasinha"]').click()
            page.locator('#conta-gate [data-acao="comecar-local"]').click()
            page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for(timeout=10000)
            page.evaluate("""() => {
              const s=window.regiao1.save(); s.idle.exp=s.idle.exp||{}; s.idle.exp.visitouCidade=true;
              window.regiao1.salvar(); window.regiaoExp.abrir('guilda',0,'refugio');
            }""")
            page.locator('#modal-exp[data-tela="guilda"]').wait_for(state="visible", timeout=10000)
            page.locator('#modal-exp[data-tela="guilda"] .exp-corpo > .bl').first.wait_for(state="visible", timeout=5000)
            page.wait_for_timeout(250)
            cards = page.locator('#modal-exp[data-tela="guilda"] .exp-corpo > .bl')
            first = cards.first
            data = page.evaluate("""() => {
              const root=document.querySelector('#modal-exp[data-tela="guilda"]');
              const cards=[...root.querySelectorAll('.exp-corpo > .bl')];
              const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
              const fs=rect(document.querySelector('#btn-tela-cheia-global'));
              const overlaps=cards.flatMap(c=>[...c.querySelectorAll('h4,p')].map(e=>({text:e.innerText.trim(),box:rect(e)}))).filter(e=>e.box.w&&e.box.h&&e.box.x<fs.right&&e.box.right>fs.x&&e.box.y<fs.bottom&&e.box.bottom>fs.y);
              return {viewport:{w:innerWidth,h:innerHeight},fullscreen:fs,fullscreenOverlapsText:overlaps,cards:cards.map(c=>({rect:rect(c),title:rect(c.querySelector('h4')),paragraph:rect(c.querySelector('p')),text:c.innerText.trim()})),scroll:{height:root.querySelector('.exp-corpo').scrollHeight,client:root.querySelector('.exp-corpo').clientHeight}};
            }""")
            screenshot=out/f"{label}-{name}.png"
            page.screenshot(path=str(screenshot), full_page=False)
            data["semSobreposicao"] = len(data["fullscreenOverlapsText"]) == 0
            data["passou"] = len(data["cards"]) >= 1 and all(c["rect"]["x"] >= 0 and c["rect"]["right"] <= data["viewport"]["w"]+1 for c in data["cards"]) and data["semSobreposicao"] and not errors and not http_errors
            result={"viewport":name,"passou":data["passou"],"captura":str(screenshot),"layout":data,"errosPagina":errors,"errosHttp":http_errors}
            browser.close()
            return result
    finally:
        server.shutdown()

def main() -> int:
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--viewport',choices=VIEWPORTS,required=True)
    parser.add_argument('--out',type=Path,default=REPO_ROOT/'docs/qa/guilda-moldura')
    parser.add_argument('--result',type=Path)
    parser.add_argument('--label',default='after')
    args=parser.parse_args()
    result=run(args.viewport,args.out,args.label)
    rendered=json.dumps(result,ensure_ascii=False,indent=2)
    if args.result:
        args.result.parent.mkdir(parents=True,exist_ok=True)
        args.result.write_text(rendered+'\n',encoding='utf-8')
    print(rendered)
    return 0 if result['passou'] else 1
if __name__=='__main__':
    sys.exit(main())
