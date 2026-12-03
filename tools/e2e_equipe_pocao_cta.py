"""Testa a seta do tutorial de poções no fluxo real Equipe → Ficha."""
import os
from pathlib import Path
from mimetypes import guess_type
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
from e2e_jogador_novo import GAME_PATH, REPO_ROOT


def verificar(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=width < 1000, has_touch=width < 1000)
    erros = []
    page.set_default_timeout(12000)
    page.on("pageerror", lambda e: erros.append(str(e)))
    def servir(route):
        url = urlsplit(route.request.url)
        if url.netloc != 'dioh-cpu.github.io' or not url.path.startswith('/psyworld/'):
            return route.abort()
        arq = REPO_ROOT / url.path.removeprefix('/psyworld/')
        if arq.is_file():
            return route.fulfill(path=str(arq), content_type=guess_type(arq.name)[0] or 'application/octet-stream')
        return route.fulfill(status=404, body='')
    page.route("**/*", servir)
    page.goto("https://dioh-cpu.github.io/psyworld" + GAME_PATH + "?mapa=C0&testeLocal=1",
              wait_until="domcontentloaded")
    for seletor in ('[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]'):
        page.locator(f'#conta-gate {seletor}').first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    page.evaluate("""async () => {
      const s = regiao1.save();
      const { concederReliquia } = await import('./regiao1-reliquias-regras.js');
      const { ELEMENTO_DA_ESPECIE } = await import('../species.js');
      concederReliquia(s, {elemento:ELEMENTO_DA_ESPECIE.Grifoneve || 'neutro', parte:'coroa'});
      const { darPocao } = await import('./regiao1-halloween-regras.js');
      s.idle.equipe.push({uid:'qa-grifoneve', especie:'Grifoneve', nivel:10, xp:0,
        tier:4, estrelas:1, forma:'natural', origem:'banner'});
      for(let i=1;i<=5;i++) s.idle.equipe.push({uid:'qa-copia-'+i, especie:'Sementil', nivel:20+i, xp:0, tier:4, estrelas:1});
      darPocao(s, 'pocao_xp_p');
      s.idle.exp.tut.trilha_interativa = 'pocao';
      regiao1.salvar();
      regiaoExp.abrir('equipe');
    }""")
    page.locator('[data-eq-foco="qa-grifoneve"]').click()
    filtros = page.locator('.eq-filtros-menu')
    filtros.locator('summary').click()
    filtros.locator('[data-eq-filtro="tier"]').select_option('4')
    cta = page.locator('.eq-sheet-roster-list .eq-col-ficha[data-cw-tut-alvo]')
    assert cta.get_attribute('data-ficha-abrir') == 'qa-grifoneve'
    assert page.locator('button.eq-leitura-ficha').count() == 0
    assert page.locator('.eq-col.em-foco .eq-col-ficha[data-ficha-abrir="qa-grifoneve"]').count() == 1
    auto = page.locator('.eq-sheet-left .eq-classe-acoes [data-eq-auto-equipar]')
    assert auto.evaluate("""e => {
      const b=e.getBoundingClientRect(), linha=e.parentElement.getBoundingClientRect();
      return Math.abs(b.right-linha.right)<1 && b.bottom<=innerHeight;
    }""")
    auto.click()
    if not filtros.evaluate('e=>e.open'):
        filtros.locator('summary').click()
    assert page.evaluate("Boolean(regiao1.save().idle.reliquias.equipadas['qa-grifoneve']?.coroa)")
    assert cta.evaluate("""e => {
      const r = e.getBoundingClientRect(), pt = document.elementFromPoint(r.x+r.width/2, r.y+r.height/2);
      return r.top>=0 && r.bottom<=innerHeight && r.height>=32 && e.contains(pt);
    }""")
    if pasta := os.getenv("QA_EQUIPE_CAPTURA_DIR"):
        Path(pasta).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=f"{pasta}/pocao-cta-{width}x{height}.png")
    assert not page.locator('.eq-pocao-guia button').count()
    cta.click()
    dose = page.locator('.equipe-pocoes [data-cw-tut-alvo][data-eq-pocao-alvo="qa-grifoneve"]')
    assert dose.is_visible()
    antes = page.evaluate("regiao1.save().idle.equipe.find(m=>m.uid==='qa-grifoneve').xp")
    dose.click()
    assert page.evaluate("regiao1.save().idle.exp.tut.trilha_interativa") == 'concluido'
    assert page.evaluate("regiao1.save().idle.equipe.find(m=>m.uid==='qa-grifoneve').xp") > antes
    assert not erros, erros
    print(f"{width}x{height}: CTA visível, filtro preservado, ficha certa e poção usada", flush=True)
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE"),
                                     args=['--no-sandbox','--disable-webgl'])
        for size in ((1920,950), (740,360)):
            verificar(browser, *size)
        browser.close()
