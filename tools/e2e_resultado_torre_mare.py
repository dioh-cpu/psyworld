#!/usr/bin/env python3
"""Playwright E2E for the Torre da Maré victory result with a four-Onírico team."""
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
}


def run(viewport_name: str, screenshot_dir: Path) -> dict:
    viewport = VIEWPORTS[viewport_name]
    screenshot_dir.mkdir(parents=True, exist_ok=True)
    server, base_url = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True, args=["--disable-dev-shm-usage", "--disable-gpu"])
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
                    ...template, uid: `cw-e2e-${i}`, especie, nivel: 80, xp: 80000,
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
            page.wait_for_timeout(350)

            speed = page.locator(".arena [data-vel]").first
            for _ in range(3):
                try:
                    if not speed.is_visible() or "3" in (speed.inner_text(timeout=700) or ""):
                        break
                    speed.click(force=True, timeout=1200)
                    page.wait_for_timeout(80)
                except Exception:
                    break
            auto = page.locator(".arena [data-auto]").first
            try:
                if auto.is_visible() and "on" not in (auto.get_attribute("class") or "").split():
                    auto.click(force=True)
            except Exception:
                pass

            finish = page.locator(".tb-fim").first
            finish.wait_for(state="visible", timeout=60000)
            finish_text = finish.inner_text()
            victory = "vitória" in finish_text.lower() or "vitoria" in finish_text.lower() or "🏆" in finish_text
            finish.locator("button").first.click(force=True)
            page.locator("#res-batalha-overlay").wait_for(state="visible", timeout=10000)
            page.wait_for_timeout(250)

            result = page.evaluate(
                """() => {
                  const root = document.querySelector('#res-batalha-overlay');
                  const card = root?.querySelector('.rb-card');
                  const performance = [...(root?.querySelectorAll('.rb-sec') || [])]
                    .find(el => el.querySelector('.rb-sec-tit')?.textContent.toLowerCase().includes('desempenho'));
                  const statRows = [...(performance?.querySelectorAll('span[style*="width:92px"]') || [])]
                    .map(name => ({nome: name.textContent.trim(), dano: Number(name.parentElement.querySelector('span[style*="width:44px"]')?.textContent || 0)}));
                  const top = [...(root?.querySelectorAll('.rb-top-reward') || [])].map(el => ({
                    texto: el.innerText, imagem: el.querySelector('img')?.getAttribute('src'), carregada: el.querySelector('img')?.naturalWidth > 0
                  }));
                  const loot = [...(root?.querySelectorAll('.rb-loot-card') || [])].map(el => ({
                    texto: el.innerText, imagem: el.querySelector('img')?.getAttribute('src'), carregada: el.querySelector('img')?.naturalWidth > 0
                  }));
                  return {
                    titulo: root?.querySelector('h3')?.innerText,
                    topo: top,
                    danoLider: performance?.querySelector('.rb-chip')?.textContent.trim(),
                    estatisticas: statRows,
                    formacao: [...(root?.querySelectorAll('.rb-xp-card b') || [])].map(el => el.textContent.trim()),
                    loot,
                    scroll: {altura: card?.scrollHeight || 0, janela: card?.clientHeight || 0}
                  };
                }"""
            )

            prefix = f"torre-mare-{viewport_name}"
            page.screenshot(path=str(screenshot_dir / f"{prefix}-top.png"), full_page=False)
            scroll = page.locator(".rb-card")
            scroll.evaluate("element => element.scrollTop = element.scrollHeight")
            page.wait_for_timeout(150)
            if result["scroll"]["altura"] > result["scroll"]["janela"]:
                page.screenshot(path=str(screenshot_dir / f"{prefix}-bottom.png"), full_page=False)
            scroll_bottom = scroll.evaluate("element => element.scrollTop")

            result["scroll"]["fim"] = scroll_bottom
            result["iconesCarregados"] = all(item["carregada"] for item in result["topo"] + result["loot"] if item["imagem"])
            result["passou"] = bool(
                victory
                and "Torre da Maré" in (result["titulo"] or "")
                and len(result["formacao"]) == 4
                and result["danoLider"]
                and sum(row["dano"] for row in result["estatisticas"]) > 0
                and result["iconesCarregados"]
                and not page_errors
                and not http_errors
            )
            report = {
                "viewport": viewport_name,
                "passou": result["passou"],
                "equipe": seeded,
                "fimBatalha": finish_text,
                "resultado": result,
                "errosConsolePagina": page_errors,
                "errosHttp": http_errors,
            }
            browser.close()
            return report
    finally:
        server.shutdown()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--viewport", choices=VIEWPORTS, required=True)
    parser.add_argument("--screenshot-dir", type=Path, default=REPO_ROOT / "docs/qa/resultado-batalha-torre-mare")
    args = parser.parse_args()
    report = run(args.viewport, args.screenshot_dir)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["passou"] else 1


if __name__ == "__main__":
    sys.exit(main())
