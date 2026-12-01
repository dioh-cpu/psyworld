#!/usr/bin/env python3
"""Checks the real Noctarn clip over a moving target in the responsive battle field."""
from __future__ import annotations

import io
import os

from PIL import Image
from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server

ROOT = "/confusion/web/teste-quarteirao"
VIEWPORTS = [(1280, 720), (844, 390), (800, 360), (740, 360)]
GOLPES = [("Noctarn", "chama_violeta", 2.6), ("Vaelith", "arco_ciano", 3.4)]

FIXTURE = """
<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="regiao1-interface.css">
<style>
html,body { margin:0; }
#tela-batalha.arena {position:fixed;inset:0;background:#6688a0;--altura-botao:44px;}
.arena .tb-campo {position:absolute;will-change:transform;}
.tb-campo > .un {position:absolute;top:50%;width:calc(13.28125cqw * var(--escala-sprite-mobile, 1) * var(--escala-sprite-desktop, 1) * var(--escala-evolucao, 1));height:calc(13.28125cqw * var(--escala-sprite-mobile, 1) * var(--escala-sprite-desktop, 1) * var(--escala-evolucao, 1));}
.tb-campo > .a {left:12%;}
.tb-campo > .i {left:67.5%;}
.un-fig, .un-fig img {width:100%;height:100%;}
</style>
<div class="arena" id="tela-batalha"><div class="tb-campo">
 <div class="un a" data-un="atacante" data-especie="Noctarn"><div class="un-fig"><img alt=""></div></div>
 <div class="un i" data-un="alvo"><div class="un-fig"><img alt=""></div></div>
</div></div>
"""

RUN = """async ({especie, id}) => {
  const {criarCtx, tocarEvento} = await import('./regiao1-vfx.js');
  const {KITS} = await import('./regiao1-batalha-habilidades.js');
  const arena = document.querySelector('#tela-batalha'), campo = arena.querySelector('.tb-campo');
  const no = id => campo.querySelector('[data-un="' + id + '"]');
  const alvo = no('alvo'), hab = KITS[especie].find(h => h.id === id);
  alvo.style.setProperty('--escala-evolucao', 1.24);
  no('atacante').dataset.especie = especie;
  const ctx = criarCtx({arena, campo, no, aplicarHp: id => {
    const el = campo.querySelector('video'), v = el.getBoundingClientRect(), a = alvo.querySelector('img').getBoundingClientRect();
    window.impacto = {id, dx: (v.left + v.width / 2) - (a.left + a.width / 2),
      dy: (v.top + v.height / 2) - (a.top + a.height / 2),
      escala: v.width / a.width * 1.24 * (parseFloat(getComputedStyle(alvo).getPropertyValue('--escala-sprite-mobile')) || 1) *
        (parseFloat(getComputedStyle(alvo).getPropertyValue('--escala-sprite-desktop')) || 1)};
  }, velocidade: 1});
  ctx.som = false;
  new MutationObserver((_, obs) => {
    const v = campo.querySelector('video');
    if (!v) return;
    obs.disconnect();
    v.addEventListener('playing', () => setTimeout(() => {
      alvo.style.left = '57%'; alvo.style.top = '38%';
      campo.style.transform = 'scale(1.04)';
    }, 200), {once:true});
  }).observe(campo, {childList:true});
  window.golpe = tocarEvento(ctx, {tipo:'habilidade', ator:'atacante', alvo:'alvo', hab, alvos:[{id:'alvo', valor:12}]});
}"""

FREEZE = """async (momento) => {
  const campo = document.querySelector('.tb-campo'), v = campo.querySelector('video');
  v.pause();
  if (Math.abs(v.currentTime - momento) > .002) {
    const seek = new Promise(resolve => v.addEventListener('seeked', resolve, {once:true}));
    v.currentTime = momento;
    await seek;
  }
  for (const el of campo.children) if (el !== v) el.style.visibility = 'hidden';
  for (const a of v.getAnimations()) a.cancel();
  v.style.cssText += ';opacity:1;mask:none;-webkit-mask:none;clip-path:none;transform:none;mix-blend-mode:normal';
  // Find dark and bright source pixels away from the frame edge. The CSS key
  // must preserve the arena at the former and keep the latter visible.
  const cv = document.createElement('canvas'); cv.width = 160; cv.height = 90;
  const g = cv.getContext('2d'); g.drawImage(v, 0, 0, 160, 90);
  const pix = g.getImageData(0, 0, 160, 90).data;
  const r = v.getBoundingClientRect();
  const escuro = [], claro = [];
  for (let y=10; y<80; y++) for (let x=16; x<144; x++) {
    const i = (160*y+x)*4, point = [Math.floor(r.left+r.width*(x+.5)/160), Math.floor(r.top+r.height*(y+.5)/90)];
    const R = pix[i], G = pix[i+1], B = pix[i+2];
    if (Math.max(R, G, B) < 16) escuro.push(point);
    if (B>220 && (B>G+20 || G>200)) claro.push(point);
  }
  return {escuro, claro};
}"""


def main() -> None:
    server, url = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"),
                args=["--disable-dev-shm-usage"]
            )
            for width, height in VIEWPORTS:
                for especie, golpe, escala in GOLPES:
                    page = browser.new_page(viewport={"width": width, "height": height},
                                            is_mobile=width < 1000, has_touch=width < 1000)
                    errors: list[str] = []
                    page.on("pageerror", lambda e: errors.append(str(e)))
                    page.route("**/qa-chama.html", lambda route: route.fulfill(
                        status=200, content_type="text/html", body=FIXTURE))
                    page.goto(f"{url}{ROOT}/qa-chama.html")
                    proporcao = page.eval_on_selector(".tb-campo", "c => c.clientWidth / c.clientHeight")
                    assert (proporcao > 2.3 if width < 1000 else proporcao > 1.85), proporcao
                    page.evaluate(RUN, {"especie": especie, "id": golpe})
                    page.wait_for_function("window.impacto?.id === 'alvo'", timeout=5000)
                    impact = page.evaluate("window.impacto")
                    assert abs(impact["dx"]) < 2 and abs(impact["dy"]) < 2, impact
                    assert abs(impact["escala"] - escala) < 0.03, impact
                    points = page.evaluate(FREEZE, .65 if golpe == "chama_violeta" else .60)
                    image = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
                    dark = [image.getpixel(tuple(p)) for p in points["escuro"]]
                    bright = [image.getpixel(tuple(p)) for p in points["claro"]]
                    assert dark and sum(all(abs(got - want) < 5 for got, want in zip(p, (102, 136, 160)))
                                        for p in dark) / len(dark) > 0.9, (len(dark), golpe)
                    assert bright and max(p[2] for p in bright) >= 200, (len(bright), golpe)
                    assert not errors, errors
                    print(f"{width}×{height} {golpe}: mira {impact}, transparência e cor OK")
                    page.close()
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
