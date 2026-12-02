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
            route.fulfill(path=str(fonte), content_type="image/webp" if fonte.suffix == ".webp" else "image/png")
        else:
            route.abort()
    page.route("**/assets/**/*.png", servir_icone)
    page.route("**/assets/**/*.webp", servir_icone)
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
    if os.environ.get("CALABOUCO_REPO_ASSETS"):
        # Resolve an independent alpha bbox at a higher resolution and project
        # each corner into the painted square. The visible pixels must fit.
        medir = """() => Array.from(document.querySelectorAll('.cal-dg-arte-inimigo img'), im => {
          const c=document.createElement('canvas'); c.width=256; c.height=256;
          const ctx=c.getContext('2d'); ctx.drawImage(im,0,0,256,256);
          const d=ctx.getImageData(0,0,256,256).data;
          let x0=256,y0=256,x1=0,y1=0;
          for(let y=0;y<256;y++) for(let x=0;x<256;x++) if(d[(y*256+x)*4+3]>20){
            x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y);
          }
          const r=im.getBoundingClientRect(), f=im.parentElement.getBoundingClientRect();
          const p=[r.left-f.left+r.width*x0/256,r.top-f.top+r.height*y0/256,
                   r.left-f.left+r.width*(x1+1)/256,r.top-f.top+r.height*(y1+1)/256];
          return im.dataset.calCentralizado==='1' &&
            p[0]>.02*f.width && p[1]>.02*f.height && p[2]<.98*f.width && p[3]<.98*f.height &&
            Math.abs(p[0]+p[2]-f.width)<.08*f.width && Math.abs(p[1]+p[3]-f.height)<.08*f.height;
        })"""
        assert page.evaluate(medir) == [True, True, True], 'visible alpha at the center of all floor 3 cards'
        menu.locator('[data-cal-nv="1"]').click()
        expect(pg.locator('.cal-dg-inimigo b')).to_have_text(['Salamandra-forja','Titã de Cinza','Cobrabúfalo'])
        pg.scroll_into_view_if_needed()
        page.wait_for_function("Array.from(document.querySelectorAll('.cal-dg-arte-inimigo img[data-cal-centralizado]')).length===3")
        assert page.evaluate(medir) == [True, True, True], 'user example: visible alpha at the center of all floor 1 cards'
    if (saida := os.environ.get("CALABOUCO_SHOTS")):
        page.evaluate("scrollTo(0,0)")
        page.screenshot(path=str(Path(saida) / f"calaboucos-{width}x{height}.png"), full_page=True)
    campo("luz").click()
    expect(menu.locator("[data-cal-id]")).to_contain_text("Capítulo 8")
    expect(menu.locator(".cal-dg-inimigos")).to_contain_text("Conclua o capítulo 8")
    expect(menu.locator(".cal-dg-inimigo")).to_have_count(0)
    expect(menu.locator("[data-cal-lutar]")).to_be_disabled()
    expect(menu.locator("[data-cal-rapida]")).to_be_disabled()
    preco = page.evaluate("window.qa.preco")
    page.evaluate("(preco) => window.qa.saldo(preco)", preco)
    expect(menu.locator("[data-cal-comprar]").first).to_be_disabled()
    campo("fantasma").click()
    expect(menu.locator("[data-cal-id]")).to_contain_text("Cripta Velada")
    expect(menu.locator("[data-cal-comprar]").first).to_be_disabled()
    page.evaluate("""() => {
      const idle=window.qa.save.idle;
      (idle.campanhaMini ||= {}).capitulosConcluidos = { 8:true };
      window.qa.render();
    }""")
    expect(menu.locator(".cal-dg-inimigo")).to_have_count(3)
    expect(menu.locator("[data-cal-lutar]")).to_be_enabled()
    expect(menu.locator("[data-cal-comprar]").first).to_be_enabled()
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
