"""Exercise the real Calabouços menu and handlers in Chromium, without other game renderers."""
import os
from pathlib import Path
from urllib.parse import unquote, urlparse

from playwright.sync_api import expect, sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server

SHELL = """<!doctype html><meta charset="utf-8">
<style>body{margin:0;padding:8px;background:#0b0917;color:#fff;font:14px system-ui}button{font:inherit}*{box-sizing:border-box}</style>
<main id="cal"></main><script type="module">
import { criarEstadoInicial } from './regiao1-estado.js';
import { renderizarPainelCalaboucos, tratarCliqueCalaboucos } from './regiao1-calaboucos-ui.js';
import { CALABOUCOS_CFG, calaboucosDe } from './regiao1-calaboucos-regras.js';
const panel = document.getElementById('cal');
const save = criarEstadoInicial(), st = { calId:null, nivel:1, elementoFiltro:'todos' };
const render = () => { panel.innerHTML=renderizarPainelCalaboucos(save,st); };
panel.addEventListener('click', e => { const b=e.target.closest('button');
  if(b) tratarCliqueCalaboucos(b.dataset,{save,st,render,salvar(){},mostrarToast(){}});
});
window.qa = { save, st, render, preco:CALABOUCOS_CFG.custoLojaReliquia, saldo(n) { calaboucosDe(save).moedas=n; render(); } };
render();
</script>"""


def check(browser, base, size):
    width, height = size
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=width < 900, is_mobile=width < 900)
    page.set_default_timeout(10000)
    # Keep browser pixel layout honest on mobile as in the live app.
    shell = SHELL.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">')
    page.route("**/regiao1.html", lambda r: r.fulfill(content_type="text/html", body=shell))
    # Load the genuine element icon resources without checking out the large asset library.
    def servir_icone(route):
        rel = unquote(urlparse(route.request.url).path).lstrip("/")
        fonte = REPO_ROOT / rel
        if not fonte.exists() and (repo_assets := os.environ.get("CALABOUCO_REPO_ASSETS")):
            fonte = Path(repo_assets) / rel
        if fonte.exists():
            route.fulfill(path=str(fonte), content_type="image/png")
        else:
            route.abort()
    page.route("**/assets/**/*.png", servir_icone)
    page.goto(base + "/confusion/web/teste-quarteirao/regiao1.html", wait_until="domcontentloaded")
    menu = page.locator(".cal-dg")
    expect(menu.locator("[data-cal-id]")).to_have_count(9)
    expect(menu.locator("[data-cal-nv]")).to_have_count(13)
    expect(menu.locator("[data-cal-filtro-el]")).to_have_count(19)
    campo = lambda el: menu.locator(f'[data-cal-filtro-el="{el}"]')
    campo("agua").click()
    expect(campo("agua")).to_be_focused()
    expect(menu.locator("[data-cal-id]")).to_have_count(1)
    expect(menu.locator("[data-cal-id]")).to_contain_text("Gruta das Marés")
    campo("voador").click()
    expect(menu.locator("[data-cal-id]")).to_contain_text("Gruta das Marés")
    campo("aco").click()
    expect(menu.locator("[data-cal-id]")).to_contain_text("Aço")
    campo("todos").click()
    expect(menu.locator("[data-cal-id]")).to_have_count(9)
    if width < 900:
        ultimo = menu.locator('[data-cal-id="santuario-arcano"]')
        ultimo.click()
        assert ultimo.evaluate("""botao => {
          const card = botao.getBoundingClientRect(), lista = botao.parentElement.getBoundingClientRect();
          return card.top >= lista.top && card.bottom <= lista.bottom + 1;
        }"""), 'selected location stays visible in the mobile directory'
    menu.locator('[data-cal-id="gruta-mares"]').click()
    expect(menu.locator('[data-cal-id="gruta-mares"]')).to_have_attribute("aria-pressed", "true")
    menu.locator('[data-cal-nv="2"]').click()
    expect(menu.locator('[data-cal-nv="2"]')).to_be_focused()
    expect(menu.locator("[data-cal-moedas-vitoria]")).to_have_text("+9")
    expect(menu.get_by_text("1 garantida · 30% de chance de uma segunda")).to_have_count(1)
    expect(menu.locator(".cal-dg-raridades")).to_contain_text("60%")
    expect(menu.locator(".cal-dg-raridades")).to_contain_text("Limite de melhoria: +10")
    expect(menu.locator(".cal-dg-raridades")).to_contain_text("35%")
    expect(menu.locator(".cal-dg-raridades")).to_contain_text("5%")
    expect(menu.locator("[data-cal-lutar]")).to_be_disabled()
    menu.locator('[data-cal-nv="13"]').click()
    expect(menu.locator("[data-cal-moedas-vitoria]")).to_have_text("+31")
    expect(menu.locator(".cal-dg-raridades")).to_contain_text("45%")
    expect(menu.locator(".cal-dg-raridades")).to_contain_text("15%")
    expect(menu.locator(".cal-dg-raridades")).to_contain_text("Limite de melhoria: +80")
    loja = menu.locator(".cal-dg-loja")
    preco = page.evaluate("window.qa.preco")
    expect(loja).to_contain_text(f"{preco} moedas por peça")
    expect(loja).to_contain_text("75% Rara · 25% Épica")
    compra = loja.locator("[data-cal-comprar]").first
    expect(compra).to_be_disabled()
    page.evaluate("(preco) => window.qa.saldo(preco - 1)", preco)
    expect(compra).to_be_disabled()
    expect(loja).to_contain_text("Falta 1 moeda.")
    page.evaluate("(preco) => window.qa.saldo(preco)", preco)
    expect(compra).to_be_enabled()
    compra.click()
    expect(compra).to_be_disabled()
    expect(menu.locator(".cal-dg-saldo")).to_contain_text("0 moedas")
    assert page.evaluate("window.qa.save.idle.reliquias.bolsa.length") == 1
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), size
    assert page.evaluate(r"""async () => {
      const image = new Image();
      image.src = getComputedStyle(document.querySelector('.cal-dg')).backgroundImage.match(/url\("([^"]+)"/)[1];
      await image.decode(); return image.naturalWidth > 1000;
    }"""), 'background decodes'
    pg = menu.locator('.cal-dg-inimigos')
    expect(pg).to_contain_text('Desbloqueie este andar')
    page.evaluate("""() => {
      window.qa.save.idle.calaboucos.maiorNivel['forja-rubra']=2;
      window.qa.st.calId='forja-rubra'; window.qa.st.nivel=3; window.qa.render();
    }""")
    expect(pg.locator('.cal-dg-inimigo')).to_have_count(3)
    expect(pg.locator('.cal-dg-inimigo b')).to_have_text(['Salamandra-forja','Cobrabúfalo','Cerifogo'])
    expect(pg.locator('[data-chefe]')).to_contain_text('Nv. 55')
    pg.scroll_into_view_if_needed()
    assert pg.evaluate("""el => {
      const palco = el.getBoundingClientRect(), info = document.querySelector('.cal-dg-andar').getBoundingClientRect();
      const fotos = Array.from(el.querySelectorAll('.cal-dg-arte-inimigo'), node => node.getBoundingClientRect());
      return (innerWidth > 1050 ? palco.left >= info.right : palco.top >= info.bottom)
        && fotos.every(r => Math.abs(r.width-r.height) < 1 && r.right <= innerWidth);
    }"""), size
    if os.environ.get("CALABOUCO_REPO_ASSETS"):
        page.wait_for_function("Array.from(document.querySelectorAll('.cal-dg-arte-inimigo img')).filter(img=>img.naturalWidth>0 && img.dataset.carregado==='1').length===3")
    if (saida := os.environ.get("CALABOUCO_SHOTS")):
        page.evaluate("scrollTo(0,0)")
        page.screenshot(path=str(Path(saida) / f"calaboucos-{width}x{height}.png"), full_page=True)
    page.close()
    print(f'{width}×{height}: catálogo, 18 filtros, recompensas, níveis, loja e fundo OK.')


if __name__ == "__main__":
    srv, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"),
                                        args=["--disable-dev-shm-usage", "--disable-gpu", "--renderer-process-limit=1"])
            for size in [(1516, 857), (740, 360), (390, 844)]:
                check(browser, base, size)
            browser.close()
    finally:
        srv.shutdown()
