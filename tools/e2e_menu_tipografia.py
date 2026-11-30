#!/usr/bin/env python3
"""Confere rótulos legíveis nos menus em resoluções de paisagem exigidas."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, VIEWPORTS, start_static_server

MENUS = (
    ("torres", "torres", "#modal-exp .torres-arte .torre-filtros button, #modal-exp .torres-lista > div:first-child b, #modal-exp .torres-unicas-lista > div:first-child b"),
    ("reliquias", "reliquias", '#modal-exp[data-tela="reliquias"] .exp-corpo :is(p,small,label,button,span,b,strong,h1,h2,h3,h4,li,summary)'),
    ("oniricos", "invocacao", "#modal-exp .inv-stage-head small, #modal-exp .inv-ator-info span, #modal-exp .inv-marco, #modal-exp .inv-cadencia-arte figcaption"),
)
VIEWPORTS_TESTE = ("1280x720", "844x390", "740x360")


def testar() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots", type=Path, default=None)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    falhas: list[str] = []
    server, base_url = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            for vp_name in VIEWPORTS_TESTE:
                vp = VIEWPORTS[vp_name]
                browser = p.chromium.launch(headless=True, args=["--disable-dev-shm-usage", "--disable-gpu"])
                page = browser.new_page(viewport={"width": vp["width"], "height": vp["height"]}, is_mobile=vp["is_mobile"], has_touch=vp["has_touch"])
                page_errors: list[str] = []
                http_errors: list[str] = []
                page.on("pageerror", lambda exc: page_errors.append(str(exc)))
                page.on("response", lambda res: http_errors.append(f"{res.status} {res.url}") if res.status >= 400 and "/api/" not in res.url else None)
                page.goto(base_url + "/", wait_until="load")
                page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
                page.goto(base_url + "/", wait_until="load")
                page.locator('#conta-gate [data-acao="local"]').click()
                page.locator('#conta-gate [data-ini="Brasinha"]').wait_for(state="visible")
                page.locator('#conta-gate [data-ini="Brasinha"]').click()
                page.locator('#conta-gate [data-acao="comecar-local"]').click()
                page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for(state="visible")
                page.evaluate("() => { const s=window.regiao1.save(); if(s.idle?.exp?.tut) s.idle.exp.tut.trilha_interativa='concluido'; window.regiao1.salvar(); window.regiaoExp.abrir('descanso'); }")
                for action, screen, selectors in MENUS:
                    page.locator(f'#modal-exp [data-desc-ir="{action}"]').first.click(force=True)
                    page.locator(f'#modal-exp[data-tela="{screen}"]').wait_for(state="visible")
                    sizes = page.locator(selectors).evaluate_all("els => els.map(el => parseFloat(getComputedStyle(el).fontSize)).filter(Number.isFinite)")
                    minimum = min(sizes) if sizes else 0
                    print(json.dumps({"viewport": vp_name, "menu": screen, "rótulos": len(sizes), "min_px": minimum}, ensure_ascii=False))
                    if not sizes or minimum < 13:
                        falhas.append(f"{vp_name}/{screen}: min font {minimum}px em {len(sizes)} rótulos")
                    if args.screenshots:
                        page.screenshot(path=str(args.screenshots / f"{vp_name}-{screen}.png"))
                    page.evaluate("() => window.regiaoExp.abrir('descanso')")
                if page_errors or http_errors:
                    falhas.extend([f"{vp_name}: pageerror {x}" for x in page_errors])
                    falhas.extend([f"{vp_name}: HTTP não API {x}" for x in http_errors])
                print(json.dumps({"viewport": vp_name, "page_errors": page_errors, "http_errors": http_errors}, ensure_ascii=False))
                browser.close()
    finally:
        server.shutdown()
    if falhas:
        print("FAIL " + "; ".join(falhas))
        return 1
    print("PASS tipografia ≥13px nas três telas e resoluções de paisagem")
    return 0


if __name__ == "__main__":
    raise SystemExit(testar())
