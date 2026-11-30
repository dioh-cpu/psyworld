#!/usr/bin/env python3
"""E2E da regra de tela e layout (30/11) nas 3 resoluções obrigatórias + 1365×945 (PC do usuário).

Valida Refúgio, Equipe e Batalha em:
  - 1280×720 (PC 16:9)
  - 844×390 (celular landscape 20:9)
  - 740×360 (menor tela testada)
  - 1365×945 (janela do navegador no PC do usuário — checagem extra de bordas)

Gera prints em docs/qa-regra-tela/<res>/ e resumo JSON/stdout.
"""
from __future__ import annotations

import functools
import http.server
import json
import socketserver
import sys
import threading
import time
from pathlib import Path
from typing import Any

from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "docs" / "qa-regra-tela"

VIEWPORTS = [
    ("1280x720", 1280, 720, False),
    ("844x390", 844, 390, True),
    ("740x360", 740, 360, True),
    ("1365x945", 1365, 945, False),
]


class _SilentHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:
        pass


class _Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True


def start_server() -> tuple[_Server, str]:
    srv = _Server(("127.0.0.1", 0), functools.partial(_SilentHandler, directory=str(REPO_ROOT)))
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{port}"


def auditar_batalha(page: Any) -> dict[str, Any]:
    return page.evaluate(r"""() => {
      const vw = window.innerWidth, vh = window.innerHeight;
      const arena = document.querySelector('.arena');
      const rA = arena ? arena.getBoundingClientRect() : null;
      const uns = [...document.querySelectorAll('.arena .un')].filter(el => {
        const cs = getComputedStyle(el);
        return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().width > 4;
      });
      const fora = [];
      for (const u of uns) {
        const r = u.getBoundingClientRect();
        if (r.left < -4 || r.right > vw + 4 || r.top < -4 || r.bottom > vh + 4) {
          fora.push((u.textContent || 'un').trim().slice(0, 20));
        }
      }
      const ctrls = [...document.querySelectorAll('.arena .tb-hab button, .arena [data-auto], .arena [data-vel]')].filter(el => {
        const cs = getComputedStyle(el);
        return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().width > 4;
      });
      const ctrlFora = ctrls.filter(c => {
        const r = c.getBoundingClientRect();
        return r.left < -4 || r.right > vw + 4 || r.top < -4 || r.bottom > vh + 4;
      }).length;
      return {
        arenaVis: Boolean(rA && rA.width > 100 && rA.height > 100),
        unidades: uns.length,
        unidadesFora: fora,
        controles: ctrls.length,
        controlesFora: ctrlFora,
      };
    }""")


def rodar_vp(base_url: str, label: str, w: int, h: int, mob: bool) -> dict[str, Any]:
    pasta = OUT_DIR / label
    pasta.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=["--disable-dev-shm-usage", "--disable-gpu"])
        ctx = b.new_context(viewport={"width": w, "height": h}, is_mobile=mob, has_touch=mob)
        page = ctx.new_page()
        page_errors: list[str] = []
        http_errors: list[tuple[int, str]] = []
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on("response", lambda r: http_errors.append((r.status, r.url)) if r.status >= 400 and "/api/" not in r.url else None)

        page.goto(f"{base_url}/confusion/web/teste-quarteirao/regiao1.html?mapa=C0", wait_until="load", timeout=45000)
        page.locator("#conta-gate.vis").wait_for(state="visible", timeout=15000)
        if page.locator("#modal-tutorial.aberto #btn-tut-pular").first.is_visible():
            page.locator("#modal-tutorial.aberto #btn-tut-pular").first.click()
        page.locator('#conta-gate [data-acao="local"]').first.click()
        page.locator('#conta-gate [data-ini="Brasinha"]').first.click()
        page.locator('#conta-gate [data-acao="comecar-local"]').click()
        page.wait_for_selector("#modal-exp.aberto [data-refugio='1']", timeout=12000)
        page.evaluate("""() => {
          const s = window.regiao1.save();
          if (s?.idle?.exp?.tut) { s.idle.exp.tut.trilha_interativa = 'concluido'; window.regiao1.salvar(); }
          window.regiaoExp.abrir('descanso');
        }""")
        page.wait_for_timeout(400)

        # 1. Refúgio
        p_ref = pasta / "01-refugio.png"
        page.screenshot(path=str(p_ref))
        ref_ov = page.evaluate("() => Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth))")

        # 2. Equipe
        page.evaluate("() => window.regiaoExp.abrir('equipe')")
        page.wait_for_timeout(450)
        p_eq = pasta / "02-equipe.png"
        page.screenshot(path=str(p_eq))
        eq_ov = page.evaluate("() => Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth))")

        # 3. Batalha (Torre Andar 1)
        page.evaluate("() => window.regiaoExp.abrir('torres')")
        page.wait_for_timeout(400)
        page.locator('#modal-exp [data-tor-lutar-el]').first.click()
        page.locator('.arena').first.wait_for(state="visible", timeout=10000)
        page.wait_for_timeout(600)
        p_bat = pasta / "03-batalha.png"
        page.screenshot(path=str(p_bat))
        bat = auditar_batalha(page)

        b.close()

    ok = (
        len(page_errors) == 0
        and len(http_errors) == 0
        and ref_ov <= 2
        and eq_ov <= 2
        and bat["arenaVis"]
        and bat["unidades"] >= 2
        and len(bat["unidadesFora"]) == 0
        and bat["controles"] >= 2
        and bat["controlesFora"] == 0
    )
    return {
        "viewport": label,
        "ok": ok,
        "pageErrors": len(page_errors),
        "httpErrors": len(http_errors),
        "refOverflowX": ref_ov,
        "eqOverflowX": eq_ov,
        "batalha": bat,
        "prints": [
            str(p_ref.relative_to(REPO_ROOT)),
            str(p_eq.relative_to(REPO_ROOT)),
            str(p_bat.relative_to(REPO_ROOT)),
        ],
    }


def main() -> int:
    srv, base_url = start_server()
    resultados: list[dict[str, Any]] = []
    try:
        for label, w, h, mob in VIEWPORTS:
            for t in range(8):
                try:
                    res = rodar_vp(base_url, label, w, h, mob)
                    resultados.append(res)
                    st = "PASS" if res["ok"] else "FAIL"
                    print(f"[{label}] {st} units={res['batalha']['unidades']} fora={len(res['batalha']['unidadesFora'])} ctrls={res['batalha']['controles']} ctrlFora={res['batalha']['controlesFora']} pageErr={res['pageErrors']} httpErr={res['httpErrors']}", flush=True)
                    break
                except Exception as exc:
                    if t == 7:
                        raise
                    print(f"[{label}] retry {t + 1}: {exc}", flush=True)
                    time.sleep(2)
    finally:
        srv.shutdown()

    print("RESUMO_JSON=" + json.dumps(resultados, ensure_ascii=False), flush=True)
    return 0 if all(r["ok"] for r in resultados) else 1


if __name__ == "__main__":
    sys.exit(main())
