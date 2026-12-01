#!/usr/bin/env python3
"""Checks the real arena UI with eight mixed-size Oníricos and the active HUD."""
from __future__ import annotations

import os
from pathlib import Path

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server

PAGE = "/confusion/web/teste-quarteirao/qa-formacao.html"
HTML = """<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="regiao1-interface.css">
<div id="tela-batalha"></div>"""

CREATE = """async () => {
  const {criarArena} = await import('./regiao1-batalha-tela.js');
  const {criarBatalha, criarUnidade} = await import('./regiao1-estrategia-regras.js');
  const a = [['Abyssar', 5, 3], ['Noctarion', 5, 3], ['Gotalume', 1, 1], ['Ignaraz', 5, 3]];
  const i = [['Vaelirion', 5, 3], ['Florivel', 5, 3], ['Brasinha', 1, 1], ['Noctarn', 4, 2]];
  const time = (nomes, lado) => nomes.map(([especie, tier, formaFase], index) =>
    criarUnidade({id: lado + index, especie, nivel: 30, lado, tier, formaFase}));
  const b = criarBatalha(time(a, 'a'), time(i, 'i'));
  b.fila = b.ordem.map(x => x.id);
  b.aliados[0].hp = Math.round(b.aliados[0].hpMax * .55);
  const arena = criarArena(document.querySelector('#tela-batalha'));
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
    return {name: el.dataset.especie, video: sprite === loop, rect: sprite.getBoundingClientRect(),
            label: el.querySelector('.un-hud').getBoundingClientRect()};
  });
  const bodyConflicts = slots.flatMap((s, j) => slots.slice(j+1).filter(o => overlaps(s.rect,o.rect))
                             .map(o => [s.name,o.name]));
  const hud = root.querySelector('.tb-base'), card = hud.querySelector('.tb-ativo'), commands = hud.querySelector('.tb-hab');
  const top = root.querySelector('.tb-topo');
  return {
    count: slots.length, activeLoops: slots.filter(x => x.video).length, bodyConflicts,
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
            for w, h in [(1280, 720), (844, 390), (800, 360), (740, 360)]:
                page = browser.new_page(viewport={"width": w, "height": h}, is_mobile=w < 1000, has_touch=w < 1000)
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.route("**/qa-formacao.html", lambda route: route.fulfill(
                    status=200, content_type="text/html", body=HTML))
                page.goto(url + PAGE)
                page.evaluate(CREATE)
                page.wait_for_function("""() => document.querySelector('.tb-ativo img')?.naturalWidth > 0 &&
                    document.querySelectorAll('.un-fig img').length >= 8 &&
                    [...document.querySelectorAll('.un-fig img:not(.pose-ataque)')].every(im => im.complete && im.naturalWidth > 0) &&
                    document.querySelector('.un-fig[data-anim-ativo="1"]')""", timeout=8000)
                stats = page.evaluate(MEASURE)
                assert stats["count"] == 8 and stats["activeLoops"] >= 1, stats
                assert stats["controls"] and stats["withRoom"] and not stats["bodyConflicts"], stats
                assert stats["large"] > stats["small"] * 1.15, stats
                assert stats["footer"] == "Abyssar" and stats["portrait"] > 0 and 54 <= stats["bar"] <= 56, stats
                assert stats["life"].endswith(" HP") and len(stats["skills"]) == 3, stats
                page.evaluate("qaProximo()")
                following = page.evaluate(MEASURE)
                assert following["footer"] == "Noctarion" and following["skills"] != stats["skills"], following
                assert not errors, errors
                if target := os.getenv("QA_FORMACAO_CAPTURAS"):
                    page.screenshot(path=Path(target) / f"formacao-{w}x{h}.png")
                print(f"{w}×{h} OK: {stats}", flush=True)
                page.close()
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
