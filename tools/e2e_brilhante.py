#!/usr/bin/env python3
"""Visual Brilhante: mesma caixa, mesmo encaixe e mesma animação; só a paleta muda.

Abre a mesma fase 1-1 da Campanha Mini duas vezes (equipe normal e equipe com brilhante: true), compara as caixas
de cada sprite/clipe na arena e confere que o filtro está aplicado. Tira capturas do Refúgio,
da Equipe e da arena nas duas versões.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server

ESPECIES = ['Brasinha', 'Gotalume', 'Sementil', 'Penumbrio']

SEED = """(brilhante) => {
  const s = window.regiao1.save(), idle = s.idle, template = idle.equipe[0];
  idle.equipe = %s.map((especie, i) => ({ ...template, uid: `cw-br-${i}`, especie, nivel: 2, xp: 15,
    inicial: i === 0, forma: 1, arte: undefined, ...(brilhante ? { brilhante: true } : {}) }));
  idle.formacao = idle.equipe.map(m => m.uid);
  idle.exp = idle.exp || {}; idle.exp.tut = idle.exp.tut || {}; idle.exp.tut.trilha_interativa = 'concluido';
  window.regiao1.salvar(); window.regiaoExp?.abrir?.('descanso');
}""" % json.dumps(ESPECIES)

CAIXAS = """() => [...document.querySelectorAll('#tela-batalha .un.a')].map(e => {
  // Caixa de layout (sem transform): é o encaixe e o ponto de referência; a respiração/golpe animam por transform.
  const r = (x) => { const b = x.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(v => Math.round(v * 10) / 10); };
  const vis = [...e.querySelectorAll('.un-fig img, .un-fig video')].filter(x => getComputedStyle(x).visibility !== 'hidden' && getComputedStyle(x).display !== 'none');
  return { especie: e.dataset.especie, paleta: e.dataset.brilhante || null, un: r(e),
    sprites: vis.map(x => ({ tag: x.tagName, caixa: [x.offsetLeft, x.offsetTop, x.offsetWidth, x.offsetHeight], src: (x.currentSrc || x.src || '').split('/').slice(-2).join('/'), filtro: getComputedStyle(x).filter })) };
})"""


def abrir_jogo(page, base):
    page.goto(f"{base}/", wait_until="load", timeout=30000)
    page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
    page.reload(wait_until="load")
    page.locator("#conta-gate.vis").wait_for(timeout=12000)
    page.evaluate("document.body.classList.add('ignorar-giro')")
    page.locator('#conta-gate [data-acao="local"]').first.click()
    page.locator('#conta-gate [data-ini="Brasinha"]').click()
    page.locator('#conta-gate [data-acao="comecar-local"]').click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for(timeout=10000)


def rodada(browser, base, brilhante, pasta, vp):
    ctx = browser.new_context(viewport=vp, device_scale_factor=1)
    page = ctx.new_page()
    erros = []
    page.on("pageerror", lambda e: erros.append(str(e)))
    abrir_jogo(page, base)
    page.evaluate(SEED, brilhante)
    nome = 'brilhante' if brilhante else 'normal'
    page.wait_for_timeout(1500)
    page.screenshot(path=str(pasta / f"refugio-{nome}.png"))
    page.locator('#modal-exp [data-desc-ir="equipe"]').first.click()
    page.locator('#modal-exp .eq-sheet-art img').first.wait_for(timeout=8000)
    page.wait_for_timeout(1500)
    page.screenshot(path=str(pasta / f"equipe-{nome}.png"))
    equipe = page.evaluate("""() => ({
      palco: document.querySelector('#modal-exp .eq-sheet-art')?.dataset.brilhantePalco || null,
      filtroPalco: getComputedStyle(document.querySelector('#modal-exp .eq-sheet-art > img')).filter,
      retratos: [...document.querySelectorAll('#modal-exp .eq-retrato')].map(e => e.dataset.brilhantePalco || null),
      moldura: getComputedStyle(document.querySelector('#modal-exp .eq-retrato img[data-moldura-tier]')).filter })""")
    page.evaluate("window.regiaoCampanhaMini.abrir(1, { faseId: '1-1' })")
    page.locator('[data-cm-lutar="1-1"]').first.click()
    page.locator(".tb-hab button").first.wait_for(state="visible", timeout=15000)
    page.wait_for_timeout(2500)
    caixas = page.evaluate(CAIXAS)
    page.screenshot(path=str(pasta / f"arena-{nome}.png"))
    ctx.close()
    return {"equipe": equipe, "arena": caixas, "erros": erros}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--pasta", type=Path, default=REPO_ROOT / "docs/qa/brilhante")
    a = ap.parse_args()
    a.pasta.mkdir(parents=True, exist_ok=True)
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path="/opt/pw-browsers/chromium") if Path("/opt/pw-browsers/chromium").exists() else p.chromium.launch()
            vp = {"width": 1280, "height": 720}
            normal = rodada(browser, base, False, a.pasta, vp)
            brilho = rodada(browser, base, True, a.pasta, vp)
            browser.close()
    finally:
        server.shutdown()
    falhas = []
    if normal["erros"] or brilho["erros"]:
        falhas.append(f"erros de página: {normal['erros'] + brilho['erros']}")
    for n, b in zip(normal["arena"], brilho["arena"]):
        if n["especie"] != b["especie"]:
            falhas.append(f"ordem diferente {n['especie']} x {b['especie']}")
            continue
        if n["un"] != b["un"]:
            falhas.append(f"{n['especie']}: caixa da unidade mudou {n['un']} -> {b['un']}")
        cn = [(s["caixa"], s["src"]) for s in n["sprites"]]
        cb = [(s["caixa"], s["src"]) for s in b["sprites"]]
        if cn != cb:
            falhas.append(f"{n['especie']}: caixa ou clipe do sprite mudou {cn} -> {cb}")
        if not b["paleta"] or not all("url(" in s["filtro"] for s in b["sprites"]):
            falhas.append(f"{b['especie']}: filtro brilhante ausente {b['sprites']}")
        if any("url(" in s["filtro"] for s in n["sprites"]):
            falhas.append(f"{n['especie']}: normal recebeu filtro")
    e = brilho["equipe"]
    if not e["palco"] or "url(" not in e["filtroPalco"] or not all(e["retratos"]) or "url(" in e["moldura"]:
        falhas.append(f"Equipe sem filtro correto: {e}")
    if normal["equipe"]["palco"] or any(normal["equipe"]["retratos"]):
        falhas.append("Equipe normal recebeu brilhante")
    print(json.dumps({"normal": normal, "brilhante": brilho, "falhas": falhas}, ensure_ascii=False, indent=1))
    return 1 if falhas else 0


if __name__ == "__main__":
    sys.exit(main())
