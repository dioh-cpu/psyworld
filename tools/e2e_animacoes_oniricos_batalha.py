#!/usr/bin/env python3
"""Playwright E2E para playback/alpha das formas confirmadas no renderizador de batalha."""
from __future__ import annotations

import argparse
import json
import os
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
ONIRICOS = [
    {"especie": "Âmbarasa", "slug": "ambarasa-f2", "forma": 2, "chroma": "verde"},
    {"especie": "Brasinha", "slug": "brasinha-f1", "forma": 1, "chroma": "magenta"},
    {"especie": "Bronzelo", "slug": "bronzelo-f2", "forma": 2, "chroma": "magenta"},
    {"especie": "Calquelon", "slug": "calquelon-f2", "forma": 2, "chroma": "verde"},
    {"especie": "Cobrabúfalo", "slug": "cobrabufalo-f2", "forma": 2, "chroma": "magenta"},
    {"especie": "Colmeiro", "slug": "colmeiro-f2", "forma": 2, "chroma": "verde"},
    {"especie": "Falesário", "slug": "falesario-f2", "forma": 2, "chroma": "verde"},
    {"especie": "Florivel", "slug": "florivel-f3", "forma": 3, "chroma": "magenta"},
    {"especie": "Gotalume", "slug": "gotalume-f1", "forma": 1, "chroma": "magenta"},
    {"especie": "Ignaraz", "slug": "ignaraz-f3", "forma": 3, "chroma": "magenta"},
    {"especie": "Ignavor", "slug": "ignavor-f2", "forma": 2, "chroma": "verde"},
    {"especie": "Latonhorn", "slug": "latonhorn-f2", "forma": 2, "chroma": "magenta"},
    {"especie": "Lavândria", "slug": "lavandria-f2", "forma": 2, "chroma": "magenta"},
    {"especie": "Melifalcão", "slug": "melifalcao-f2", "forma": 2, "chroma": "magenta"},
    {"especie": "Sementil", "slug": "sementil-f1", "forma": 1, "chroma": "magenta"},
    {"especie": "Tatuveludo", "slug": "tatuveludo-f2", "forma": 2, "chroma": "verde"},
    {"especie": "Trovoresta", "slug": "trovoresta-f2", "forma": 2, "chroma": "magenta"},
    {"especie": "Vaelirion", "slug": "vaelirion-f3", "forma": 3, "chroma": "magenta"},
    {"especie": "Ventassol", "slug": "ventassol-f2", "forma": 2, "chroma": "magenta"},
    {"especie": "Vesprata", "slug": "vesprata-f2", "forma": 2, "chroma": "verde"},
    {"especie": "Voltabelha", "slug": "voltabelha-f2", "forma": 2, "chroma": "magenta"},
    {"especie": "Xistolim", "slug": "xistolim-f1", "forma": 1, "chroma": "magenta"},
    {"especie": "Zunifaisca", "slug": "zunifaisca-f2", "forma": 2, "chroma": "verde"},
]


def chunks(items: list[dict[str, Any]], size: int) -> list[list[dict[str, Any]]]:
    return [items[i:i + size] for i in range(0, len(items), size)]


def mount_batch(page, batch: list[dict[str, Any]]) -> None:
    page.evaluate(
        """async batch => {
          const [{ criarArena, ARTE_ANIMACOES_V2 }, { criarUnidade, criarBatalha }, { ARTE_DA_ESPECIE }] = await Promise.all([
            import('./regiao1-batalha-tela.js'),
            import('./regiao1-estrategia-regras.js'),
            import('../species.js'),
          ]);
          const host = document.createElement('div');
          host.id = 'e2e-anim-battle';
          host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:block;background:#101521';
          document.body.append(host);
          const arena = criarArena(host);
          const aliados = batch.map((item, i) => {
            const u = criarUnidade({id:'e2e-a'+i, especie:item.especie, nivel:50, lado:'a', elemento:'neutro'});
            u.formaFase = item.forma;
            u.forma = item.forma;
            u.arte = ARTE_DA_ESPECIE[item.especie] || ARTE_ANIMACOES_V2[item.especie];
            return u;
          });
          const inimigos = batch.map((item, i) => {
            const u = criarUnidade({id:'e2e-i'+i, especie:item.especie, nivel:50, lado:'i', elemento:'neutro'});
            u.formaFase = item.forma;
            u.forma = item.forma;
            u.arte = ARTE_DA_ESPECIE[item.especie] || ARTE_ANIMACOES_V2[item.especie];
            return u;
          });
          const batalha = criarBatalha(aliados, inimigos);
          arena.montar(batalha);
          const chromaPorEspecie = Object.fromEntries(batch.map(item => [item.especie, item.chroma]));
          host.querySelectorAll('.un.a, .un.i').forEach(actor => { actor.dataset.chroma = chromaPorEspecie[actor.dataset.especie]; });
          arena.atualizar(batalha, {titulo:'Combate · animações', sub:'E2E visual', auto:false});
          return {hostId:host.id, aliados:aliados.map(u=>({especie:u.especie, forma:u.formaFase}))};
        }""",
        batch,
    )


def wait_for_phase(page, batch: list[dict[str, Any]], phase: str) -> list[dict[str, Any]]:
    expected = [
        {
            "especie": x["especie"],
            "path": f"assets/confusion/animacoes/{x['slug']}/{phase}-direita.webm",
        }
        for x in batch
    ]
    page.wait_for_function(
        """expected => expected.every(item => ['a','i'].every(side => {
          const actor = [...document.querySelectorAll(`#e2e-anim-battle .un.${side}`)].find(el => el.dataset.especie === item.especie);
          const video = actor?.querySelector('video.anim-loop');
          return video && video.currentSrc.includes(item.path) && video.readyState >= 2 && !video.paused && video.currentTime > 0.05;
        }))""",
        arg=expected,
        timeout=20000,
    )
    return page.evaluate(
        """() => [...document.querySelectorAll('#e2e-anim-battle .un.a, #e2e-anim-battle .un.i')].map(actor => {
          const video = actor.querySelector('video.anim-loop');
          const c = document.createElement('canvas');
          c.width = video.videoWidth; c.height = video.videoHeight;
          const ctx = c.getContext('2d', {willReadFrequently:true});
          ctx.drawImage(video, 0, 0);
          const data = ctx.getImageData(0, 0, c.width, c.height).data;
          let opaque=0, chromaPixels=0;
          for (let i=0; i<data.length; i+=4) {
            if (data[i+3] <= 64) continue;
            opaque++;
            const r=data[i], g=data[i+1], b=data[i+2];
            if (actor.dataset.chroma === 'verde' ? g-Math.max(r,b)>55 : Math.min(r,b)-g>55) chromaPixels++;
          }
          const p = [[2,2],[c.width-3,2],[2,c.height-3],[c.width-3,c.height-3]]
            .map(([x,y]) => ctx.getImageData(Math.max(0,x), Math.max(0,y), 1, 1).data[3]);
          return {especie:actor.dataset.especie, lado:actor.classList.contains('i')?'i':'a', path:new URL(video.currentSrc).pathname,
            readyState:video.readyState, paused:video.paused, currentTime:video.currentTime,
            animAtivo:actor.querySelector('.un-fig')?.dataset.animAtivo === '1', alphaCantose: p,
            espelhado:video.style.transform.includes('scaleX(-1)'),
            opaquePct:100*opaque/(c.width*c.height),
            chromaResidualPct: opaque ? 100*chromaPixels/opaque : 100};
        })"""
    )


def validate_overlay_handoff(page) -> dict[str, Any]:
    page.evaluate(
        """async () => {
          const { criarTelaBatalha } = await import('./regiao1-batalha-tela.js');
          const screen = window.__animBattleScreen || (window.__animBattleScreen = criarTelaBatalha());
          screen.abrir({
            aliados:[{especie:'Ignavor', nivel:50, formaFase:2}],
            inimigos:[['Bronzelo',50,'neutro',{forma:2}]],
            regiao:2, auto:false, ritmo:90000, titulo:'Handoff de forma',
          });
        }"""
    )
    page.wait_for_function(
        """() => {
          const a = document.querySelector('#tela-batalha .un.a[data-especie="Ignavor"] video.anim-loop');
          const i = document.querySelector('#tela-batalha .un.i[data-especie="Bronzelo"] video.anim-loop');
          return a && a.readyState >= 2 && !a.paused && a.currentTime > 0.05 && i && i.readyState >= 2 && !i.paused && i.currentTime > 0.05;
        }""",
        timeout=20000,
    )
    result = page.evaluate(
        """() => {
          const a = document.querySelector('#tela-batalha .un.a[data-especie="Ignavor"]');
          const av = a.querySelector('video.anim-loop');
          const i = document.querySelector('#tela-batalha .un.i[data-especie="Bronzelo"]');
          return {aliado:{especie:a.dataset.especie, src:new URL(av.currentSrc).pathname, form:a.className,
            animAtivo:a.querySelector('.un-fig')?.dataset.animAtivo === '1'},
            inimigo:{especie:i.dataset.especie, src:new URL(i.querySelector('video.anim-loop').currentSrc).pathname,
              temVideo:Boolean(i.querySelector('video.anim-loop')), animAtivo:i.querySelector('.un-fig')?.dataset.animAtivo === '1',
              espelhado:i.querySelector('video.anim-loop').style.transform.includes('scaleX(-1)')}};
        }"""
    )
    page.evaluate("() => window.__animBattleScreen?.encerrarSilencioso()")
    return result


def run_viewport(viewport_name: str, screenshot_dir: Path, oniricos=ONIRICOS) -> dict[str, Any]:
    viewport = VIEWPORTS[viewport_name]
    screenshot_dir.mkdir(parents=True, exist_ok=True)
    server, base_url = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True, executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"), args=["--disable-dev-shm-usage", "--disable-gpu"])
            context = browser.new_context(
                viewport={"width": viewport["width"], "height": viewport["height"]},
                is_mobile=viewport["mobile"], has_touch=viewport["mobile"],
            )
            page = context.new_page()
            page_errors: list[str] = []
            console_errors: list[str] = []
            http_errors: list[dict[str, Any]] = []
            page.on("pageerror", lambda error: page_errors.append(str(error)))
            page.on("console", lambda message: console_errors.append(message.text) if message.type == "error" else None)
            page.on("response", lambda response: http_errors.append({"status":response.status,"url":response.url}) if response.status >= 400 else None)
            page.goto(f"{base_url}{GAME_PATH}", wait_until="load", timeout=30000)
            page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
            page.reload(wait_until="load", timeout=30000)
            page.wait_for_function("() => document.readyState === 'complete'", timeout=15000)
            page.wait_for_timeout(300)

            batches = chunks(oniricos, 4)
            results = []
            for batch_index, batch in enumerate(batches, start=1):
                mount_batch(page, batch)
                idle = wait_for_phase(page, batch, "idle")
                if batch_index == 1:
                    page.screenshot(path=str(screenshot_dir / f"{viewport_name}.png"), full_page=False)
                page.evaluate("""() => [...document.querySelectorAll('#e2e-anim-battle .un.a, #e2e-anim-battle .un.i')].forEach(actor => actor._anim?.definirAcao('andar'))""")
                walk = wait_for_phase(page, batch, "andar")
                results.append({"batch":batch_index,"especies":[x['especie'] for x in batch],"idle":idle,"andar":walk})
                page.evaluate("() => document.getElementById('e2e-anim-battle')?.remove()")

            handoff = validate_overlay_handoff(page)
            animation_http_errors = [e for e in http_errors if "/assets/confusion/animacoes/" in e["url"]]
            browser_alpha_ok = all(
                row["animAtivo"] and row["readyState"] >= 2 and not row["paused"] and row["currentTime"] > 0.05
                and len(row["alphaCantose"]) == 4 and min(row["alphaCantose"]) == 0
                and row["espelhado"] == (row["lado"] == "i")
                and row["opaquePct"] >= 1 and row["chromaResidualPct"] <= 2
                for batch in results for phase in ("idle", "andar") for row in batch[phase]
            )
            handoff_ok = handoff["aliado"]["src"].endswith("/assets/confusion/animacoes/ignavor-f2/idle-direita.webm") and handoff["aliado"]["animAtivo"] and handoff["inimigo"]["src"].endswith("/assets/confusion/animacoes/bronzelo-f2/idle-direita.webm") and handoff["inimigo"]["temVideo"] and handoff["inimigo"]["animAtivo"] and handoff["inimigo"]["espelhado"]
            report = {
                "viewport": viewport_name,
                "batches": results,
                "especiesValidadas": sum(len(batch["especies"]) for batch in results),
                "playbackIdleEAndar": browser_alpha_ok,
                "alphaTransparenteNoChromium": browser_alpha_ok,
                "handoffDeFormaNoOverlay": handoff,
                "handoffOk": handoff_ok,
                "errosPagina": page_errors,
                "errosConsole": console_errors,
                "errosHttp": http_errors,
                "errosHttpAnimacao": animation_http_errors,
                "passou": browser_alpha_ok and handoff_ok and not page_errors and not console_errors and not animation_http_errors,
                "screenshot": str(screenshot_dir / f"{viewport_name}.png"),
            }
            context.close()
            browser.close()
            return report
    finally:
        server.shutdown()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--viewport", choices=VIEWPORTS, action="append", help="Viewport; pode repetir para executar os três")
    parser.add_argument("--screenshot-dir", type=Path, default=REPO_ROOT / "docs/qa/animacoes-oniricos-batalha")
    parser.add_argument("--report", type=Path, default=REPO_ROOT / "docs/qa/animacoes-oniricos-batalha/e2e.json")
    parser.add_argument("--especie", choices=[x["especie"] for x in ONIRICOS], help="Valida apenas a espécie selecionada")
    args = parser.parse_args()
    names = args.viewport or list(VIEWPORTS)
    oniricos = [x for x in ONIRICOS if not args.especie or x["especie"] == args.especie]
    reports = [run_viewport(name, args.screenshot_dir, oniricos) for name in names]
    result = {"passou": all(r["passou"] for r in reports), "viewports": reports}
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["passou"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
