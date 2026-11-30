#!/usr/bin/env python3
"""E2E da reprodução idle/andar no Refúgio em três resoluções landscape."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server

GAME_PATH = "/confusion/web/teste-quarteirao/regiao1.html"
VIEWPORTS = {
    "1280x720": {"width": 1280, "height": 720, "mobile": False},
    "844x390": {"width": 844, "height": 390, "mobile": True},
    "740x360": {"width": 740, "height": 360, "mobile": True},
}


def run(name: str, out: Path) -> dict[str, Any]:
    vp = VIEWPORTS[name]
    out.mkdir(parents=True, exist_ok=True)
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, executable_path="/usr/bin/chromium", args=["--no-sandbox", "--disable-dev-shm-usage"])
            page = browser.new_page(viewport={"width": vp["width"], "height": vp["height"]}, is_mobile=vp["mobile"], has_touch=vp["mobile"])
            page_errors: list[str] = []
            console_errors: list[str] = []
            http_errors: list[dict[str, Any]] = []
            page.on("pageerror", lambda exc: page_errors.append(str(exc)))
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("response", lambda resp: http_errors.append({"status": resp.status, "url": resp.url}) if resp.status >= 400 else None)
            page.goto(f"{base}{GAME_PATH}", wait_until="load", timeout=30000)
            page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
            page.reload(wait_until="load", timeout=30000)
            page.locator("#conta-gate.vis").wait_for(timeout=15000)
            skip = page.locator("#modal-tutorial.aberto #btn-tut-pular").first
            if skip.is_visible():
                skip.click()
            page.locator('#conta-gate [data-acao="local"]').first.click()
            page.locator('#conta-gate [data-ini="Brasinha"]').wait_for(timeout=8000)
            page.locator('#conta-gate [data-ini="Brasinha"]').click()
            page.locator('#conta-gate [data-acao="comecar-local"]').click()
            page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for(timeout=12000)
            page.evaluate("""async () => {
              const { ARTE_DA_ESPECIE } = await import('../species.js');
              const s=window.regiao1.save();
              const defs=[
                ['Sementil', 'qa-sementil', 4, 1],
                ['Cervomusgo', 'qa-cervo', 5, 3],
                ['Fanalino', 'qa-fanalino', 1, 1],
                ['Xistolim', 'qa-xistolim', 2, 1],
              ];
              const roster=defs.map(([especie,uid,tier,formaFase])=>({uid,especie,tier,formaFase,nivel:10,xp:0,estrelas:1,arte:ARTE_DA_ESPECIE[especie]}));
              s.idle.equipe=roster; s.idle.formacao=roster.map(m=>m.uid); s.idle.equipeCombate=[0,1,2,3];
              s.idle.exp ||= {}; s.idle.exp.tut ||= {}; s.idle.exp.tut.trilha_interativa='concluido';
              window.regiao1.salvar(); window.regiaoExp.abrir('descanso');
            }""")
            page.locator('#modal-exp.aberto .ref-palco .ref-onirico').nth(3).wait_for(timeout=10000)
            page.locator('#modal-exp .ref-onirico video.ref-anim').first.wait_for(timeout=10000)
            page.wait_for_function("""() => {
              const v=document.querySelector('#modal-exp .ref-onirico video.ref-anim');
              return v && v.readyState >= 2 && !v.paused && v.currentTime > .04 && v.closest('.ref-onirico')?.dataset.animAtivo==='1';
            }""", timeout=12000)
            idle = page.evaluate("""() => [...document.querySelectorAll('#modal-exp .ref-onirico')].map(b=>({
              name:b.querySelector('.ref-tag b')?.textContent,
              hasVideo:Boolean(b.querySelector('video.ref-anim')),
              active:b.dataset.animAtivo==='1',
              readyState:b.querySelector('video.ref-anim')?.readyState||0,
              paused:b.querySelector('video.ref-anim')?.paused??true,
              src:b.querySelector('video.ref-anim')?.currentSrc||'',
              poster:b.querySelector('img.ref-sprite')?.getAttribute('src')||''
            }))""")
            # Hover enters walk on desktop; touch presses switch briefly to walk.
            first = page.locator('#modal-exp .ref-onirico').first
            if vp["mobile"]:
                first.dispatch_event("pointerdown", {"pointerType": "touch", "bubbles": True})
            else:
                first.hover()
            page.wait_for_function("""() => {
              const v=document.querySelector('#modal-exp .ref-onirico video.ref-anim');
              return v && v.currentSrc.includes('/andar-frente.webm') && !v.paused && v.currentTime > .03;
            }""", timeout=10000)
            walk_src = page.locator('#modal-exp .ref-onirico video.ref-anim').first.evaluate("v=>v.currentSrc")
            if vp["mobile"]:
                first.dispatch_event("pointerup", {"pointerType": "touch", "bubbles": True})
            else:
                page.mouse.move(1, 1)
            page.wait_for_function("""() => document.querySelector('#modal-exp .ref-onirico video.ref-anim')?.currentSrc.includes('/idle-frente.webm')""", timeout=10000)
            idle_return = page.locator('#modal-exp .ref-onirico video.ref-anim').first.evaluate("v=>v.currentSrc")
            layout = page.evaluate("""() => {
              const box=e=>{const r=e.getBoundingClientRect();return{x:r.x,right:r.right,y:r.y,bottom:r.bottom}};
              const root=document.querySelector('#modal-exp [data-refugio="1"]');
              return {viewport:{width:innerWidth,height:innerHeight},scrollWidth:document.documentElement.scrollWidth,
                root:root?box(root):null,units:[...document.querySelectorAll('#modal-exp .ref-onirico')].map(box)};
            }""")
            page.evaluate("""async () => {
              const { ARTE_DA_ESPECIE } = await import('../species.js');
              const s=window.regiao1.save(), m=s.idle.equipe[3];
              m.especie='Cerifogo'; m.uid='qa-cerifogo'; m.arte=ARTE_DA_ESPECIE.Cerifogo;
              s.idle.formacao=s.idle.equipe.map(x=>x.uid); s.idle.equipeCombate=[0,1,2,3];
              window.regiao1.salvar(); window.regiaoExp.abrir('descanso');
            }""")
            page.locator('#modal-exp .ref-onirico').filter(has_text="Cerifogo").wait_for(timeout=8000)
            cerifogo_has_video = page.locator('#modal-exp .ref-onirico').filter(has_text="Cerifogo").locator('video.ref-anim').count() > 0
            screenshot = out / f"refugio-animacoes-{name}.png"
            page.screenshot(path=str(screenshot), full_page=False)
            report = {
                "viewport": name,
                "idle": idle,
                "walkSrc": walk_src,
                "idleReturnSrc": idle_return,
                "layout": layout,
                "fallbackSemVideo": [x["name"] for x in idle if not x["hasVideo"]],
                "cerifogoFallbackSemVideo": not cerifogo_has_video,
                "pageErrors": page_errors,
                "consoleErrors": console_errors,
                "httpErrors": http_errors,
                "screenshot": str(screenshot),
            }
            report["passed"] = (
                len(idle) == 4
                and all(x["hasVideo"] and x["active"] and x["readyState"] >= 2 and not x["paused"] for x in idle[:2])
                and all(not x["hasVideo"] for x in idle[2:])
                and not cerifogo_has_video
                and "/andar-frente.webm" in walk_src
                and "/idle-frente.webm" in idle_return
                and layout["scrollWidth"] <= vp["width"] + 1
                and all(u["x"] >= 0 and u["right"] <= vp["width"] + 1 and u["bottom"] <= vp["height"] + 1 for u in layout["units"])
                and not page_errors and not console_errors and not http_errors
            )
            browser.close()
            return report
    finally:
        server.shutdown()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--viewport", choices=VIEWPORTS, action="append")
    parser.add_argument("--out", type=Path, default=REPO_ROOT / "docs/qa/refugio-animacoes")
    parser.add_argument("--report", type=Path, default=REPO_ROOT / "docs/qa/refugio-animacoes/e2e.json")
    args = parser.parse_args()
    reports = [run(name, args.out) for name in (args.viewport or list(VIEWPORTS))]
    result = {"passed": all(r["passed"] for r in reports), "viewports": reports}
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
