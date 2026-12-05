#!/usr/bin/env python3
"""E2E dos sistemas atuais pelo caminho real do jogador, nas telas novas.

Conta local nova → Refúgio do Farol → 1-1 pelo tutorial → 10 invocações grátis →
poção na Equipe → abre cada atalho do Refúgio. Em cada tela: sem erro de JS, sem
HTTP >= 400 (fora os arquivos de arte ainda pendentes listados abaixo) e sem rolagem
lateral da página. Roda em 1280×720, 844×390 e 740×360.
"""
from __future__ import annotations

import argparse
import functools
import http.server
import socketserver
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = "/confusion/web/teste-quarteirao/regiao1.html"
VIEWPORTS = {"1280x720": (1280, 720, False), "844x390": (844, 390, True), "740x360": (740, 360, True)}
# Arte do Banner Semanal da Nebulimperatriz ainda não está no repositório (pendente desde 854f9de4).
HTTP_PENDENTE = ("eventos/semanais/nebulimperatriz/",)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(ROOT), **k)

    def do_GET(self):
        if self.path.startswith("/api/"):
            body = b'{"enabled":false}'
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def log_message(self, *_):
        pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def dispensar_dicas(page) -> None:
    for _ in range(6):
        ok = page.locator("[data-tut-modo-ok]:visible").first
        if not ok.count():
            return
        ok.click(force=True)
        page.wait_for_timeout(150)


def sem_rolagem_lateral(page, onde: str, falhas: list[str]) -> None:
    larg = page.evaluate("() => [document.documentElement.scrollWidth, innerWidth]")
    if larg[0] > larg[1] + 1:
        falhas.append(f"{onde}: rolagem lateral ({larg[0]} > {larg[1]})")


def coberto(page, seletor: str, onde: str, falhas: list[str]) -> None:
    """Falha se o centro ou as pontas do primeiro alvo visível estão sob outro elemento."""
    quem = page.evaluate("""(sel) => {
      const el = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length);
      if (!el) return 'alvo não encontrado';
      const r = el.getBoundingClientRect();
      const y = r.top + r.height / 2;
      for (const x of [r.left + 4, r.left + r.width / 2, r.right - 4]) {
        const topo = document.elementFromPoint(Math.min(x, innerWidth - 1), Math.min(y, innerHeight - 1));
        if (!topo) return `fora da tela em x=${Math.round(x)}`;
        if (!el.contains(topo) && !topo.contains(el)) return `${topo.tagName.toLowerCase()}${topo.id ? '#' + topo.id : ''}.${String(topo.className).split(' ')[0]} em x=${Math.round(x)}`;
      }
      return '';
    }""", seletor)
    if quem:
        falhas.append(f"{onde}: {seletor} coberto por {quem}")


def voltar_refugio(page) -> None:
    page.evaluate("""() => {
      document.querySelectorAll('[id^=modal-].aberto').forEach((m) => { if (m.id !== 'modal-exp') m.querySelector('[data-fechar], .fechar, [aria-label=Fechar]')?.click?.(); });
      window.regiaoExp?.abrir?.('descanso');
    }""")
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for(timeout=8000)
    page.wait_for_timeout(300)


def executar(base: str, nome: str, w: int, h: int, mobile: bool, pasta: Path | None) -> list[str]:
    falhas: list[str] = []
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--disable-dev-shm-usage"])
        ctx = browser.new_context(viewport={"width": w, "height": h}, is_mobile=mobile, has_touch=mobile)
        page = ctx.new_page()
        page.add_init_script("localStorage.setItem('cw_batalha_vel','3'); localStorage.setItem('cw_fx_reduzir','true'); localStorage.setItem('cw_auto_prox','0');")
        page.on("pageerror", lambda e: falhas.append(f"JS: {str(e)[:180]}"))
        page.on("response", lambda r: falhas.append(f"HTTP {r.status} {r.url.split('/teste-quarteirao/')[-1][:120]}")
                if r.status >= 400 and "/api/" not in r.url and not any(x in r.url for x in HTTP_PENDENTE) else None)
        foto = lambda arq: pasta and page.screenshot(path=str(pasta / f"{nome}-{arq}.png"))

        # A. Conta local nova até o Refúgio
        page.goto(base + URL, wait_until="domcontentloaded")
        page.locator("#conta-gate.vis").wait_for(timeout=20000)
        pular = page.locator("#modal-tutorial.aberto #btn-tut-pular").first
        if pular.is_visible():
            pular.click()
        page.locator('#conta-gate [data-acao="local"]').first.click()
        page.locator('#conta-gate [data-ini="Brasinha"]').click()
        page.locator('#conta-gate [data-acao="comecar-local"]').click()
        page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for(timeout=15000)
        page.wait_for_timeout(600)
        foto("01-refugio")
        sem_rolagem_lateral(page, "Refúgio", falhas)

        # B. Tutorial: 1-1 pela Campanha Mini
        page.locator('#modal-exp [data-desc-ir="campanhaMini"][data-cw-tut-alvo], #modal-exp [data-desc-ir="campanhaMini"]').first.click()
        page.locator("#modal-campanha-mini.aberto").wait_for(timeout=8000)
        dispensar_dicas(page)
        if not page.locator('#modal-campanha-mini [data-cm-lutar="1-1"]').is_visible():
            page.locator('#modal-campanha-mini [data-cm-cap="1"]').first.click()
            page.locator('#modal-campanha-mini [data-cm-fase="1-1"]').first.click()
        foto("02-campanha")
        sem_rolagem_lateral(page, "Campanha Mini", falhas)
        page.locator('#modal-campanha-mini [data-cm-lutar="1-1"]').click()
        page.locator("#tela-batalha").wait_for(state="visible", timeout=15000)
        res = page.locator("#res-batalha-overlay")
        res.wait_for(state="visible", timeout=90000)
        titulo = page.locator("#rb-vitoria-titulo").first
        if not titulo.count() or "vit" not in titulo.inner_text().lower():
            falhas.append("1-1: o resultado não mostra Vitória")
        foto("03-resultado-1-1")
        if not page.evaluate("() => !!window.regiao1.save().idle.campanhaMini?.fases?.['1-1']?.vencida"):
            falhas.append("1-1 não ficou marcada como vencida")
        resgatar = res.locator("[data-rb-voltar]").first
        if "invoca" not in resgatar.inner_text().lower():
            falhas.append(f"Resultado da 1-1 sem o botão do tutorial das invocações: {resgatar.inner_text()[:60]}")
        resgatar.click()
        page.wait_for_timeout(1200)

        # C. Tutorial: 10 invocações grátis
        antes = page.evaluate("() => window.regiao1.save().idle.equipe.length")
        if not page.locator("#modal-exp.aberto[data-tela='invocacao']").count():
            voltar_refugio(page)
            page.locator('#modal-exp [data-desc-ir="oniricos"]').first.click()
        page.wait_for_timeout(800)
        entendi = page.locator("#modal-exp .exp-tut-ok:visible, #modal-exp [data-tut-ok]:visible").first
        if entendi.count():
            entendi.click(force=True)
        dispensar_dicas(page)
        foto("05-invocacao")
        sem_rolagem_lateral(page, "Invocação", falhas)
        botao10 = page.locator("#modal-exp [data-invocar='10']:visible, #modal-exp [data-inv-tut11]:visible").first
        coberto(page, "#modal-exp [data-invocar-premio]", "Invocação (tutorial)", falhas)
        if not botao10.count():
            falhas.append("Invocação: botão Invocar ×10 (grátis) não encontrado")
        else:
            botao10.click()
            page.wait_for_function("() => document.querySelectorAll('.rv .rv-carta').length >= 10", timeout=15000)
            page.locator(".rv [data-pular]").click(force=True)
            page.locator(".rv [data-fim]").click(force=True)
            page.wait_for_selector(".rv", state="detached", timeout=10000)
            depois = page.evaluate("() => window.regiao1.save().idle.equipe.length")
            if depois != antes + 10:
                falhas.append(f"Invocação ×10 grátis: equipe {antes} → {depois}")
            foto("06-invocacao-resultado")
        voltar_refugio(page)

        # D0. Última etapa da trilha: usar a poção de XP na Equipe. Até lá o
        # Refúgio só deixa abrir o destino do tutorial (de propósito).
        try:
            page.locator('#modal-exp [data-desc-ir="equipe"]').first.click(timeout=6000)
            page.locator("#modal-exp.aberto[data-tela='equipe']").wait_for(state="attached", timeout=8000)
            dispensar_dicas(page)
            if not page.locator("#modal-exp [data-eq-pocao]:not([disabled])").count():
                page.locator("#modal-exp [data-ficha-abrir]").first.click(timeout=6000)
            page.locator("#modal-exp [data-eq-pocao]:not([disabled])").first.click(timeout=6000)
            page.wait_for_timeout(800)
            etapa = page.evaluate("() => window.regiao1.save().idle.exp.tut.trilha_interativa")
            if etapa != "concluido":
                falhas.append(f"Poção do tutorial usada, mas a trilha ficou em '{etapa}'")
            foto("07-equipe-pocao")
        except Exception as ex:
            falhas.append(f"Poção do tutorial na Equipe: {str(ex).splitlines()[0][:120]}")
        voltar_refugio(page)

        # D. Cada atalho do Refúgio abre uma tela
        destinos = {
            "equipe": "#modal-exp.aberto[data-tela='equipe']",
            "reliquias": "#modal-exp.aberto[data-tela='reliquias']",
            "formacao": "#modal-exp.aberto[data-tela='formacao']",
            "codex": "#modal-codex.aberto",
            "mochila": "#modal-mochila.aberto",
            "idle": "#modal-idle-hunts.aberto, #modal-idle-hunts[open]",
            "torres": "#modal-exp.aberto[data-tela='torres']",
            "calaboucos": "#modal-exp.aberto[data-tela='calaboucos']",
            "eventos": "#modal-hw.aberto",
        }
        for ir, alvo in destinos.items():
            try:
                page.locator(f'#modal-exp [data-desc-ir="{ir}"]').first.click(timeout=6000)
                page.locator(alvo).first.wait_for(state="attached", timeout=8000)
                page.wait_for_timeout(700)
                pular_ab = page.locator(".abertura-banner [data-pular]:visible, button:has-text('Pular'):visible").first
                if pular_ab.count():
                    pular_ab.click(force=True)
                    page.wait_for_timeout(300)
                dispensar_dicas(page)
                if ir == "idle":
                    coberto(page, "#modal-idle-hunts .ih-cap", "Idle", falhas)
                foto(f"07-{ir}")
                sem_rolagem_lateral(page, ir, falhas)
            except Exception as ex:
                falhas.append(f"{ir}: não abriu ({str(ex).splitlines()[0][:120]})")
            voltar_refugio(page)

        ctx.close()
        browser.close()
    return falhas


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--viewport", choices=list(VIEWPORTS))
    ap.add_argument("--shots", type=Path)
    args = ap.parse_args()
    if args.shots:
        args.shots.mkdir(parents=True, exist_ok=True)
    server = Server(("127.0.0.1", 0), functools.partial(Handler))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    total = 0
    try:
        for nome, (w, h, mobile) in VIEWPORTS.items():
            if args.viewport and nome != args.viewport:
                continue
            falhas = executar(base, nome, w, h, mobile, args.shots)
            total += len(falhas)
            print(f"{'PASS' if not falhas else 'FAIL'} {nome}: {len(falhas)} problema(s)")
            for f in falhas:
                print("   -", f)
    finally:
        server.shutdown()
    return 1 if total else 0


if __name__ == "__main__":
    raise SystemExit(main())
