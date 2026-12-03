#!/usr/bin/env python3
"""Checks the real arena UI with eight mixed-size Oníricos and the active HUD."""
from __future__ import annotations

import os
import re
from pathlib import Path

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server

PAGE = "/confusion/web/teste-quarteirao/qa-formacao.html"
ENTRADA = REPO_ROOT / "confusion/web/teste-quarteirao/regiao1.html"
ESTILOS = "".join(re.findall(r'<style>.*?</style>|<link rel="stylesheet"[^>]*>', ENTRADA.read_text(), re.S))
HTML = f"""<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
{ESTILOS}
<div id="tela-batalha" class="vis" data-previa-hud-mini-302></div>"""


CREATE = """async (slot = 0) => {
  const {criarArena} = await import('./regiao1-batalha-tela.js');
  const {criarBatalha, criarUnidade} = await import('./regiao1-estrategia-regras.js');
  const a = [['Abyssar', 5, 3], ['Noctarion', 5, 3], ['Gotalume', 1, 1], ['Ignaraz', 5, 3]];
  const i = [['Vaelirion', 5, 3], ['Florivel', 5, 3], ['Brasinha', 1, 1], ['Noctarn', 4, 2]];
  if (slot !== 0) {
    a[0] = ['Noctarion', 5, 3];
    const timeAbyssar = slot < 4 ? a : i;
    timeAbyssar[slot % 4] = ['Abyssar', 5, 3];
  }
  const time = (nomes, lado) => nomes.map(([especie, tier, formaFase], index) =>
    criarUnidade({id: lado + index, especie, nivel: 30, lado, tier, formaFase}));
  const b = criarBatalha(time(a, 'a'), time(i, 'i'), {campanhaMini: true});
  b.fila = b.ordem.map(x => x.id);
  b.aliados[0].hp = Math.round(b.aliados[0].hpMax * .55);
  const arena = window.qaArena ??= criarArena(document.querySelector('#tela-batalha'));
  const options = {titulo: 'Campanha Mini · 1-1', sub: 'Vale de Outono', auto: false,
    arena: 'assets/confusion/interface/estrategia/reinos/01/arena-chefe.webp',
    extraTopo: '<button type="button" data-sair>Fugir</button>'};
  arena.atualizar(b, options);
  window.qaProximo = () => { b.fila.shift(); arena.atualizar(b, options); };
}"""

MEASURE = """() => {
  const root = document.querySelector('#tela-batalha');
  const overlaps = (a,b) => Math.min(a.right,b.right) - Math.max(a.left,b.left) > 1
                             && Math.min(a.bottom,b.bottom) - Math.max(a.top,b.top) > 1;
  const within = r => r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
  const slots = [...root.querySelectorAll('.tb-campo > .un')].map(el => {
    const fig = el.querySelector('.un-fig'), loop = fig.querySelector('video.anim-loop');
    const sprite = fig.dataset.animAtivo === '1' && loop ? loop : fig.querySelector('img');
    return {name: el.dataset.especie + ':' + el.dataset.un, video: sprite === loop, rect: sprite.getBoundingClientRect(),
            escala: Number.parseFloat(getComputedStyle(el).getPropertyValue('--escala-evolucao')),
            label: el.querySelector('.un-hud').getBoundingClientRect()};
  });
  const bodyConflicts = slots.flatMap((s, j) => slots.slice(j+1).filter(o => overlaps(s.rect,o.rect))
                             .map(o => [s.name,o.name,s.rect.toJSON(),o.rect.toJSON()]));
  const hud = root.querySelector('.tb-base'), card = hud.querySelector('.tb-ativo'), commands = hud.querySelector('.tb-hab');
  const top = root.querySelector('.tb-topo');
  return {
    count: slots.length, activeLoops: slots.filter(x => x.video).length, bodyConflicts,
    abyssar: slots.find(s => s.name.startsWith("Abyssar:"))?.rect.width,
    factor: [...new Set(slots.map(x => x.escala))].sort(),
    small: Math.min(...slots.map(s => s.rect.height)), large: Math.max(...slots.map(s => s.rect.height)),
    withRoom: slots.every(s => within(s.rect) && within(s.label) &&
                   !overlaps(s.rect,hud.getBoundingClientRect()) && !overlaps(s.label,hud.getBoundingClientRect())),
    footer: card.querySelector('b').textContent,
    portrait: card.querySelector('img').naturalWidth,
    life: card.querySelector('small').textContent,
    bar: parseFloat(card.querySelector('.tb-ativo-hp i').style.width),
    skills: [...commands.querySelectorAll('[data-hab]')].map(el => el.title),
    controls: [...top.querySelectorAll('button'), ...commands.querySelectorAll('button')]
                .every(el => within(el.getBoundingClientRect())) &&
              !overlaps(card.getBoundingClientRect(), commands.getBoundingClientRect()),
  };
}"""


def main() -> None:
    server, url = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"),
                args=["--disable-dev-shm-usage"],
            )
            for w, h in [(1774, 744), (1365, 945), (1920, 1080), (1280, 720), (844, 390), (800, 360), (740, 360), (667, 320)]:
                page = browser.new_page(viewport={"width": w, "height": h}, is_mobile=w < 1000, has_touch=w < 1000)
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.route("**/qa-formacao.html", lambda route: route.fulfill(
                    status=200, content_type="text/html", body=HTML))
                page.goto(url + PAGE)
                page.evaluate(CREATE, 0)
                page.wait_for_function("""() => document.querySelector('.tb-ativo img')?.naturalWidth > 0 &&
                    document.querySelectorAll('.un-fig img').length >= 8 &&
                    [...document.querySelectorAll('.un-fig img:not(.pose-ataque)')].every(im => im.complete && im.naturalWidth > 0) &&
                    document.querySelector('.un-fig[data-anim-ativo="1"]')""", timeout=8000)
                stats = page.evaluate(MEASURE)
                assert stats["count"] == 8 and stats["activeLoops"] >= 1, stats
                assert stats["controls"] and stats["withRoom"] and not stats["bodyConflicts"], stats
                assert stats["large"] > stats["small"] * 1.15, stats
                assert stats["footer"] == "Abyssar" and stats["portrait"] > 0 and 54 <= stats["bar"] <= 56, stats
                assert " / " in stats["life"] and len(stats["skills"]) == 4, stats
                assert "Suprema" in stats["skills"][3], stats
                page.evaluate("qaProximo()")
                following = page.evaluate(MEASURE)
                assert following["footer"] == "Noctarion" and following["skills"] != stats["skills"], following
                assert stats["factor"] == [1, 1.12, 1.24], stats
                for slot in range(8):
                    page.evaluate(CREATE, slot)
                    page.wait_for_function("""() => document.querySelectorAll('.un-fig img').length >= 8 &&
                        [...document.querySelectorAll('.un-fig img:not(.pose-ataque)')].every(im => im.complete && im.naturalWidth > 0) &&
                        document.querySelector('[data-especie="Abyssar"] .un-fig[data-anim-ativo="1"]')""")
                    quadro = page.evaluate(MEASURE)
                    assert quadro["count"] == 8 and quadro["withRoom"] and not quadro["bodyConflicts"], (w, h, slot, quadro)
                    assert quadro["abyssar"] >= w * .09, (w, h, slot, quadro)
                    page.evaluate("document.querySelectorAll('.un').forEach(el => el._anim?.destruir())")
                    estatico = page.evaluate(MEASURE)
                    assert estatico["count"] == 8 and not estatico["activeLoops"], (w, h, slot, estatico)
                    assert estatico["withRoom"] and not estatico["bodyConflicts"], (w, h, slot, estatico)
                assert not errors, errors
                if target := os.getenv("QA_FORMACAO_CAPTURAS"):
                    page.evaluate(CREATE, 0)
                    page.wait_for_timeout(150)
                    page.screenshot(path=Path(target) / f"formacao-{w}x{h}.png")
                print(f"{w}×{h} OK: {stats}", flush=True)
                page.close()
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
