#!/usr/bin/env python3
"""Banner real e revelação com artes largas/altas, sem usar sorteio ou saldo real."""
import os

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, VIEWPORTS, start_static_server


GEOMETRIA = """(n, { moldura, etiquetas }) => {
  const img = n.getBoundingClientRect();
  const pai = n.parentElement.getBoundingClientRect();
  const cs = getComputedStyle(n);
  const escala = Math.min(img.width / n.naturalWidth, img.height / n.naturalHeight);
  const w = n.naturalWidth * escala, h = n.naturalHeight * escala;
  const arte = { left: img.x + (img.width-w)/2, right: img.x + (img.width+w)/2,
    top: img.y + (img.height-h)/2, bottom: img.y + (img.height+h)/2 };
  return n.naturalWidth > 0 && cs.objectFit === 'contain' &&
    arte.left >= pai.left - 1 && arte.right <= pai.right + 1 &&
    arte.top >= pai.top - 1 && arte.bottom <= pai.bottom + 1 &&
    (!moldura || Number(cs.zIndex) > Number(getComputedStyle(n.parentElement.querySelector(moldura)).zIndex)) &&
    (!etiquetas || Array.from(n.parentElement.querySelectorAll(etiquetas)).every(e => {
      const r = e.getBoundingClientRect(); return arte.bottom <= r.top + 1 || arte.top >= r.bottom - 1;
    }));
}"""


def validar(page, seletor, moldura=None, etiquetas=None, total=1):
    conjunto = page.locator(seletor)
    assert conjunto.count() >= total, seletor
    for n in conjunto.all()[:total]:
        n.scroll_into_view_if_needed()
        n.evaluate("n => n.decode()")
        assert n.evaluate(GEOMETRIA, {"moldura": moldura, "etiquetas": etiquetas}), seletor


def main():
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, executable_path=os.getenv("CW_CHROMIUM"),
                                        args=["--no-sandbox", "--disable-dev-shm-usage"])
            for nome, cfg in VIEWPORTS.items():
                page = browser.new_page(viewport={k: cfg[k] for k in ("width", "height")},
                                        is_mobile=cfg["is_mobile"], has_touch=cfg["has_touch"], reduced_motion="reduce")
                page.goto(f"{base}/jogar?mapa=C0")
                pular = page.locator("#modal-tutorial.aberto #btn-tut-pular").first
                if pular.is_visible():
                    pular.click()
                page.locator('#conta-gate [data-acao="local"]').first.click()
                page.locator('#conta-gate [data-ini="Brasinha"]').click()
                page.locator('#conta-gate [data-acao="comecar-local"]').click()
                page.locator("#modal-exp [data-refugio='1']").wait_for()
                page.evaluate("window.regiao1.save().idle.exp.tut.trilha_interativa = 'concluido'")
                page.locator('#modal-exp .ref-dock[data-desc-ir="oniricos"]').click()
                page.locator(".inv-ator img").first.wait_for(timeout=5000)
                validar(page, '.inv-ator img[alt="Tatuveludo"]')
                validar(page, '.inv-ator img[alt="Cervomusgo"]')
                validar(page, ".inv-extra .mini-mold img.sp", ".ov", total=8)
                assert page.locator(".inv-thumb img").first.evaluate(
                    "n => getComputedStyle(n).objectFit === 'contain' && "
                    "n.getBoundingClientRect().bottom <= n.nextElementSibling.getBoundingClientRect().top")
                page.evaluate("window.regiaoHW.abrir(0)")
                validar(page, '.hw-ator img[alt="Abyssar"]')
                assert page.locator(".hw-thumb img").first.evaluate(
                    "n => getComputedStyle(n).objectFit === 'contain' && "
                    "n.getBoundingClientRect().bottom <= n.nextElementSibling.getBoundingClientRect().top")
                page.evaluate("""async () => {
                  const m = await import('./regiao1-revelacao.js');
                  void m.revelarInvocacao({ edicao: 'halloween', cartas: [
                    {nome:'Abyssar', tier:5, nivel:1, estrelas:1,
                     arte:'assets/confusion/interface/eventos/halloween/oniricos/abyssar/03-capa.png'},
                    {nome:'Cervomusgo', tier:4, nivel:1, estrelas:1,
                     arte:'assets/confusion/interface/invocacao-v1/elenco/cervomusgo.webp'},
                  ]});
                }""")
                page.locator(".rv [data-pular]").click()
                validar(page, ".rv-carta.aberta .rv-arte", ".rv-moldura", ".rv-nome,.rv-tier", total=2)
                if os.getenv("CW_BANNER_SHOTS"):
                    page.screenshot(path=f"{os.environ['CW_BANNER_SHOTS']}/{nome}-revelacao.png")
                page.close()
                print(f"PASS {nome}: palco, miniaturas, elenco e revelação com asas/corpo inteiro")
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
