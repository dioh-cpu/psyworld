"""Confere que Equipe reserva espaço para os filtros, sem cobrir a coleção."""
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
    page.set_default_timeout(10000)
    page.on("response", lambda r: print("módulo indisponível:",r.url,flush=True) if r.status>=400 and r.url.endswith(".js") else None)
    page.on("pageerror", lambda e: erros.append(str(e)))
    # Reproduz a origem da Lab em um navegador descartável, com arquivos locais.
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
    page.evaluate("""() => {
      const s = regiao1.save();
      s.idle.exp.tut.trilha_interativa = 'concluido';
      const nomes = ['Hortigardo','Sementil','Grifoneve','Cervomusgo'];
      for (let i = 0; i < 10; i++) s.idle.equipe.push({uid:'qa-eq-'+i, especie:nomes[i%4], nivel:10+i,
        tier:i<3?4:2, estrelas:1, forma:'natural', origem:'banner'});
      regiao1.salvar();
      regiaoExp.abrir('descanso');
    }""")
    page.locator('[data-desc-ir="equipe"]').first.click()
    # Celular deitado: a lista fica na aba "Oníricos".
    if page.locator('.cel-eq-abas').is_visible():
        page.locator('[data-cel-eq-aba="lista"]').click()
    menu = page.locator('.eq-filtros-menu')
    lista = page.locator('.eq-sheet-roster-list')
    primeiro = lista.locator('.eq-col').first
    antes = primeiro.bounding_box()['y']
    menu.locator('summary').press('Enter')
    filtros = menu.locator('.eq-filtros')
    assert filtros.is_visible()
    medidas = filtros.evaluate("""el => {
       const roster = el.closest('.eq-sheet-roster'), lista = roster.querySelector('.eq-sheet-roster-list');
       const f = el.getBoundingClientRect(), l = lista.getBoundingClientRect();
       return {f: f.bottom, l:l.top, height:l.height, pos:getComputedStyle(el).position, scroll:el.scrollHeight, vis:el.clientHeight};
    }""")
    assert medidas['pos'] == 'static' and medidas['f'] <= medidas['l'] and medidas['height'] >= 52, medidas
    assert primeiro.bounding_box()['y'] > antes
    seletor = menu.locator('[data-eq-filtro="tier"]')
    seletor.select_option('4')
    assert seletor.evaluate("e => document.activeElement===e") and menu.evaluate("e => e.open")
    assert '4/11' in page.locator('.eq-roster-top h4').inner_text()
    assert medidas['f'] <= lista.bounding_box()['y']
    if pasta := os.getenv("QA_EQUIPE_CAPTURA_DIR"):
        Path(pasta).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=f"{pasta}/filtro-{width}x{height}.png")
    for uid in ('qa-eq-2', 'qa-eq-1'):
        page.locator(f'.eq-sheet-roster-list [data-eq-foco="{uid}"]').click()
        assert page.locator(f'.eq-col.em-foco [data-eq-foco="{uid}"]').count() == 1
        if not menu.evaluate("e=>e.open"):
            menu.locator('summary').click()
    assert not erros, erros
    print(f"{width}x{height}: filtros acima da lista, {medidas['height']:.0f}px de coleção, foco e cards ativos", flush=True)
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE"),
                                     args=['--no-sandbox','--disable-webgl'])
        for size in ((1600,900), (844,390), (667,320)):
            verificar(browser, *size)
        browser.close()
