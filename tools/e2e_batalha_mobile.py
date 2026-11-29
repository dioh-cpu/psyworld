#!/usr/bin/env python3
"""Checks the responsive battle arena with four allies and multiple enemies."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server

VIEWPORTS = {
    "1280x720": {"width": 1280, "height": 720, "mobile": False},
    "844x390": {"width": 844, "height": 390, "mobile": True},
    "740x360": {"width": 740, "height": 360, "mobile": True},
    "390x844": {"width": 390, "height": 844, "mobile": True},
}


def run(viewport_name: str, screenshot_dir: Path) -> dict:
    viewport = VIEWPORTS[viewport_name]
    screenshot_dir.mkdir(parents=True, exist_ok=True)
    server, base_url = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True, executable_path="/usr/bin/chromium", args=["--disable-dev-shm-usage", "--disable-gpu"])
            context = browser.new_context(
                viewport={"width": viewport["width"], "height": viewport["height"]},
                is_mobile=viewport["mobile"],
                has_touch=viewport["mobile"],
            )
            page = context.new_page()
            page_errors: list[str] = []
            http_errors: list[dict[str, str | int]] = []
            page.on("pageerror", lambda error: page_errors.append(str(error)))
            page.on(
                "response",
                lambda response: http_errors.append({"status": response.status, "url": response.url})
                if response.status >= 400 and "/api/" not in response.url
                else None,
            )

            page.goto(f"{base_url}/", wait_until="load", timeout=30000)
            page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
            page.reload(wait_until="load")
            page.locator("#conta-gate.vis").wait_for(timeout=12000)
            if page.locator("#btn-continuar-pe").is_visible():
                page.locator("#btn-continuar-pe").click(force=True)
            skip_tutorial = page.locator("#modal-tutorial.aberto #btn-tut-pular").first
            if skip_tutorial.count():
                try:
                    skip_tutorial.click(timeout=1500)
                except Exception:
                    pass
            page.locator('#conta-gate [data-acao="local"]').first.click()
            page.locator('#conta-gate [data-ini="Brasinha"]').wait_for(timeout=8000)
            page.locator('#conta-gate [data-ini="Brasinha"]').click()
            page.locator('#conta-gate [data-acao="comecar-local"]').click()
            page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for(timeout=10000)

            seeded = page.evaluate(
                """() => {
                  const s = window.regiao1.save(), idle = s.idle, template = idle.equipe[0];
                  const especies = ['Brasinha', 'Gotalume', 'Sementil', 'Ignavor'];
                  idle.equipe = especies.map((especie, i) => ({
                    ...template, uid: `cw-e2e-${i}`, especie, nivel: 2, xp: 15,
                    inicial: i === 0, forma: 1
                  }));
                  idle.formacao = idle.equipe.map(m => m.uid);
                  idle.exp = idle.exp || {}; idle.exp.tut = idle.exp.tut || {};
                  idle.exp.tut.trilha_interativa = 'concluido';
                  window.regiao1.salvar(); window.regiaoExp?.abrir?.('descanso');
                  return { equipe: idle.equipe.map(m => m.especie), formacao: idle.formacao };
                }"""
            )

            page.locator('#modal-exp [data-desc-ir="torres"]').first.click()
            page.locator('#modal-exp [data-tor-el="mare"]').first.wait_for(state="visible", timeout=8000)
            page.locator('#modal-exp [data-tor-el="mare"]').first.click()
            page.locator('#modal-exp [data-tor-lutar-el="mare:1"]').first.wait_for(state="visible", timeout=8000)
            page.locator('#modal-exp [data-tor-lutar-el="mare:1"]').first.click()
            page.locator(".arena.aberta, .arena, .tb-campo").first.wait_for(state="visible", timeout=15000)
            page.locator(".tb-hab button").first.wait_for(state="visible", timeout=10000)
            page.evaluate("""() => {
              const campo = document.querySelector('#tela-batalha .tb-campo');
              for (const el of campo?.children || []) if (!el.classList.contains('un')) el.style.visibility = 'hidden';
              for (const el of document.querySelectorAll(`#tela-batalha [class*="fx-"], #tela-batalha > video, #tela-batalha > canvas`)) el.style.visibility = 'hidden';
            }""")
            prefix = f"batalha-{viewport_name}"
            page.screenshot(path=str(screenshot_dir / f"{prefix}-arena.png"), full_page=False)
            layout = page.evaluate("""() => {
              const rect = s => { const e = document.querySelector(s); if (!e) return null; const r=e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}; };
              const root = document.querySelector('.arena');
              const box = e => { const r=e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}; };
              return { viewport:{w:innerWidth,h:innerHeight}, arena:rect('.arena'), field:rect('.tb-campo'), title:rect('.tb-tit'), order:rect('.tb-ordem'), buttons:rect('.tb-btns'), tip:rect('.tb-tut-dom'), footer:rect('.tb-base'), footerControls:[...document.querySelectorAll('.tb-hab button')].map(e=>({text:e.innerText.trim(),...box(e)})), units:[...root.querySelectorAll('.un')].map(e=>({name:e.dataset.especie,...box(e),sprite:[...e.querySelectorAll('.un-fig img,.un-fig video')].filter(x=>getComputedStyle(x).visibility!=='hidden' && getComputedStyle(x).display!=='none').map(x=>({tag:x.tagName,...box(x)})),labels:[...e.querySelectorAll('.un-hud')].map(box)})) };
            }""")
            layout['semUnidadesForaDaArena'] = all(u['x'] >= -1 and u['right'] <= layout['viewport']['w']+1 and u['y'] >= -1 and u['bottom'] <= layout['viewport']['h']+1 for u in layout['units'])
            layout['semUnidadesForaDoCampo'] = all(u['x'] >= layout['field']['x']-1 and u['right'] <= layout['field']['right']+1 and u['y'] >= layout['field']['y']-1 and u['bottom'] <= layout['field']['bottom']+1 for u in layout['units'])
            inside = lambda r: r['x'] >= layout['field']['x']-1 and r['right'] <= layout['field']['right']+1 and r['y'] >= layout['field']['y']-1 and r['bottom'] <= layout['field']['bottom']+1
            layout['spritesInteirosNoCampo'] = all(inside(sprite) for unit in layout['units'] for sprite in unit['sprite'])
            layout['labelsInteirasNoCampo'] = all(inside(label) for unit in layout['units'] for label in unit['labels'])
            tip = layout.get('tip')
            layout['semUnidadesSobreADica'] = not tip or all(not (u['x'] < tip['right'] and u['right'] > tip['x'] and u['y'] < tip['bottom'] and u['bottom'] > tip['y']) for u in layout['units'])
            layout['controlesDoRodapeVisiveis'] = (bool(layout['footerControls']) and all(c['y'] >= 0 and c['right'] <= layout['viewport']['w']+1 and c['bottom'] <= layout['viewport']['h']+1 for c in layout['footerControls'])) if viewport_name != '1280x720' else True

            result = {
                "viewport": viewport_name,
                "passou": layout["semUnidadesForaDaArena"] and layout["semUnidadesForaDoCampo"] and layout["spritesInteirosNoCampo"] and layout["labelsInteirasNoCampo"] and layout["semUnidadesSobreADica"],
                "layoutArena": layout,
                "captura": str(screenshot_dir / f"{prefix}-arena.png"),
                "errosConsolePagina": page_errors,
                "errosHttp": http_errors,
            }
            browser.close()
            return result
    finally:
        server.shutdown()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--viewport", choices=VIEWPORTS, required=True)
    parser.add_argument("--screenshot-dir", type=Path, default=REPO_ROOT / "docs/qa/batalha-mobile")
    args = parser.parse_args()
    report = run(args.viewport, args.screenshot_dir)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["passou"] else 1


if __name__ == "__main__":
    sys.exit(main())
