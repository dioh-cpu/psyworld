#!/usr/bin/env python3
"""E2E do Auto formar por fase na Campanha Mini em desktop e telas mobile."""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import socketserver
import threading
from pathlib import Path
from typing import Any

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
GAME_PATH = "/confusion/web/teste-quarteirao/regiao1.html"
OUT = ROOT / "docs" / "qa-autoform-campanha-mini"
VIEWPORTS = {
    "1280x720": {"width": 1280, "height": 720, "is_mobile": False, "has_touch": False},
    "844x390": {"width": 844, "height": 390, "is_mobile": True, "has_touch": True},
    "740x360": {"width": 740, "height": 360, "is_mobile": True, "has_touch": True},
}


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self) -> None:
        if self.path.split("?", 1)[0] == "/api/confusion-config":
            body = b'{"enabled":false}'
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def log_message(self, format: str, *args: Any) -> None:
        pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def start_server() -> tuple[Server, str]:
    handler = functools.partial(Handler, directory=str(ROOT))
    server = Server(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}"


def run_viewport(base_url: str, name: str, cfg: dict[str, Any]) -> dict[str, Any]:
    OUT.mkdir(parents=True, exist_ok=True)
    result: dict[str, Any] = {"viewport": name, "checks": [], "console_errors": [], "page_errors": [], "http_errors": [], "screenshots": []}
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--disable-dev-shm-usage", "--disable-gpu"])
        context = browser.new_context(
            viewport={"width": cfg["width"], "height": cfg["height"]},
            is_mobile=cfg["is_mobile"],
            has_touch=cfg["has_touch"],
        )
        page = context.new_page()
        page.on("console", lambda msg: result["console_errors"].append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: result["page_errors"].append(str(err)))
        page.on("response", lambda resp: result["http_errors"].append({"status": resp.status, "url": resp.url}) if resp.status >= 400 and "/api/" not in resp.url else None)

        page.goto(f"{base_url}{GAME_PATH}", wait_until="domcontentloaded", timeout=30000)
        page.locator("#conta-gate.vis").wait_for(timeout=15000)
        page.locator('#conta-gate [data-acao="local"]').first.click()
        page.locator('#conta-gate [data-ini="Brasinha"]').first.wait_for(state="visible", timeout=8000)
        page.locator('#conta-gate [data-ini="Brasinha"]').first.click()
        page.locator('#conta-gate [data-acao="comecar-local"]').click()
        page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for(state="visible", timeout=12000)

        seed = page.evaluate("""() => {
          const s = window.regiao1.save();
          s.idle.exp ||= {}; s.idle.exp.tut ||= {}; s.idle.exp.tut.trilha_interativa = 'concluido';
          s.idle.equipe = [
            {uid:'u_ignavor', especie:'Ignavor', elemento:'fogo', nivel:80, tier:5, estrelas:3},
            {uid:'u_noctarn', especie:'Noctarn', elemento:'trevas', nivel:78, tier:5, estrelas:3},
            {uid:'u_solinho', especie:'Solinho', elemento:'luz', nivel:76, tier:5, estrelas:3},
            {uid:'u_brotavel', especie:'Brotavel', elemento:'planta', nivel:4, tier:1, estrelas:1},
            {uid:'u_sementil', especie:'Sementil', elemento:'planta', nivel:3, tier:1, estrelas:1},
            {uid:'u_gotalume', especie:'Gotalume', elemento:'planta', nivel:5, tier:1, estrelas:1}
          ];
          s.idle.formacao = ['u_ignavor','u_noctarn','u_solinho',null];
          s.idle.campanhaMini = {fases:{'1-1':{vencida:true,estrelas:1},'1-2':{vencida:true,estrelas:1}}};
          window.regiao1.salvar();
          return {equipe:s.idle.equipe.map(m=>m.uid), autoInicial:Boolean(s.idle.autoFormarCampanhaMini)};
        }""")
        result["checks"].append({"check": "save de teste preparado", "ok": len(seed["equipe"]) == 6 and not seed["autoInicial"], "detail": seed})

        page.locator('#modal-exp [data-desc-ir="campanhaMini"]').first.click()
        page.locator("#modal-campanha-mini.aberto").wait_for(timeout=10000)
        page.locator('#modal-campanha-mini [data-cm-cap="1"]').first.click()
        toggle = page.locator('#modal-campanha-mini [data-cm-auto-formar-continuo]')
        toggle.wait_for(state="visible", timeout=8000)
        toggle.check()
        page.wait_for_function("() => window.regiao1.save().idle.autoFormarCampanhaMini === true", timeout=5000)
        page.reload(wait_until="domcontentloaded", timeout=30000)
        page.wait_for_function("() => typeof window.regiaoCampanhaMini?.abrir === 'function' && typeof window.regiao1?.save === 'function'", timeout=15000)
        page.evaluate("() => window.regiaoCampanhaMini.abrir(1)")
        toggle = page.locator('#modal-campanha-mini [data-cm-auto-formar-continuo]')
        toggle.wait_for(state="visible", timeout=8000)
        persisted = toggle.is_checked() and page.evaluate("() => window.regiao1.save().idle.autoFormarCampanhaMini === true")
        page.screenshot(path=str(OUT / f"{name}-autoform-ativado.png"), full_page=False)
        result["screenshots"].append(f"docs/qa-autoform-campanha-mini/{name}-autoform-ativado.png")
        result["checks"].append({"check": "toggle persiste após recarregar", "ok": persisted})

        def iniciar_e_checar(fase: str, ids_esperados: list[str], slug: str) -> dict[str, Any]:
            page.locator(f'#modal-campanha-mini [data-cm-fase="{fase}"]').click()
            page.locator(f'#modal-campanha-mini [data-cm-lutar="{fase}"]').click()
            page.locator(".arena, .tb-campo").first.wait_for(state="visible", timeout=15000)
            formacao = page.evaluate("() => window.regiao1.save().idle.formacao.filter(Boolean)")
            elemento_gotalume = page.evaluate("() => document.querySelector('.arena .un.a[data-especie=\"Gotalume\"] .un-elemento')?.textContent.trim() || null")
            page.screenshot(path=str(OUT / f"{name}-{slug}-arena.png"), full_page=False)
            result["screenshots"].append(f"docs/qa-autoform-campanha-mini/{name}-{slug}-arena.png")
            elemento_ok = fase != "1-3" or elemento_gotalume == "Planta"
            check = {
                "fase": fase,
                "formacao": formacao,
                "esperados": ids_esperados,
                "elemento_gotalume_na_batalha": elemento_gotalume,
                "ok": all(uid in formacao for uid in ids_esperados) and elemento_ok,
            }
            result["checks"].append({"check": f"auto-form por requisito em {fase}", **check})
            fugir = page.locator(".arena [data-fugir]").first
            if fugir.is_visible():
                fugir.click(force=True)
            overlay = page.locator("#res-batalha-overlay").first
            try:
                overlay.wait_for(state="visible", timeout=8000)
                voltar = overlay.locator("[data-rb-voltar]").first
                if voltar.is_visible():
                    voltar.click(force=True)
                else:
                    overlay.locator("button").last.click(force=True)
            except Exception:
                # A batalha pode concluir automaticamente antes do clique de fuga.
                fim = page.locator(".tb-fim").first
                if fim.is_visible():
                    fim.locator("button").first.click(force=True)
                    page.locator("#res-batalha-overlay").wait_for(state="visible", timeout=8000)
                    page.locator("#res-batalha-overlay [data-rb-voltar]").first.click(force=True)
            page.wait_for_timeout(200)
            return check

        mago = iniciar_e_checar("1-2", ["u_gotalume"], "fase-1-2")
        planta = iniciar_e_checar("1-3", ["u_brotavel", "u_gotalume"], "fase-1-3")
        result["ok"] = (
            all(c.get("ok", False) for c in result["checks"])
            and mago["ok"]
            and planta["ok"]
            and not result["console_errors"]
            and not result["page_errors"]
            and not result["http_errors"]
        )
        browser.close()
        return result


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--viewport", choices=tuple(VIEWPORTS), action="append")
    args = parser.parse_args()
    server, base_url = start_server()
    results = []
    try:
        for name in args.viewport or list(VIEWPORTS):
            results.append(run_viewport(base_url, name, VIEWPORTS[name]))
    finally:
        server.shutdown()
    report_path = OUT / "resultado.json"
    previous = json.loads(report_path.read_text()) if report_path.exists() else []
    por_viewport = {entry["viewport"]: entry for entry in previous if isinstance(entry, dict) and entry.get("viewport")}
    por_viewport.update({entry["viewport"]: entry for entry in results})
    consolidated = [por_viewport[name] for name in VIEWPORTS if name in por_viewport]
    report_path.write_text(json.dumps(consolidated, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(consolidated, ensure_ascii=False, indent=2))
    if not all(r.get("ok") for r in results):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
