"""Valida filtros Shiny nas listas de Oníricos, por navegação real e conta descartável."""
import os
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
    page.evaluate("""() => {
      const s = regiao1.save();
      s.idle.exp.tut.trilha_interativa = 'concluido';
      s.idle.equipe.push(
        { uid:'qa-shiny', especie:'Sementil', shiny:true, tier:4,nivel:10 },
        { uid:'qa-brilhante', especie:'Gotalume', brilhante:true,tier:4,nivel:10 },
        { uid:'qa-normal', especie:'Sementil', shiny:'true',tier:4,nivel:10 }
      );
      regiaoExp.abrir('descanso');
    }""")
    def abrir(atalho):
        page.evaluate("regiaoExp.abrir('descanso')")
        page.locator(f'[data-desc-ir="{atalho}"]').first.click()
    def uids(seletor, atributo):
        return set(page.locator(seletor).evaluate_all(f"els=>els.map(e=>e.getAttribute('{atributo}'))"))
    esperados = {'qa-shiny','qa-brilhante'}

    abrir('equipe')
    # Celular deitado: a lista fica na aba "Oníricos" e os filtros da Formação atrás de um botão.
    if page.locator('.cel-eq-abas').is_visible():
        page.locator('[data-cel-eq-aba="lista"]').click()
    page.locator('.eq-filtros-menu summary').click()
    shiny = page.locator('select[data-eq-filtro="shiny"]')
    shiny.select_option('brilhante')
    assert uids('.eq-sheet-roster-list [data-eq-foco]', 'data-eq-foco') == esperados
    shiny.select_option('normal')
    assert not esperados & uids('.eq-sheet-roster-list [data-eq-foco]', 'data-eq-foco')
    shiny.select_option('')
    assert len(uids('.eq-sheet-roster-list [data-eq-foco]', 'data-eq-foco')) == 4

    abrir('formacao')
    if page.locator('.cel-form-filtros').is_visible():
        page.locator('.cel-form-filtros').click()
    shiny = page.locator('select[data-form-filtro="shiny"]')
    shiny.select_option('brilhante')
    assert uids('[data-form-colecao] [data-form-uid]:visible','data-form-uid') == esperados
    shiny.select_option('normal')
    assert not esperados & uids('[data-form-colecao] [data-form-uid]:visible','data-form-uid')
    page.locator('[data-form-limpar]').click()
    assert len(uids('[data-form-colecao] [data-form-uid]:visible','data-form-uid')) == 4

    abrir('torres')
    page.get_by_role('tab',name='Fusão',exact=True).click()
    mais = page.locator('[data-fus-filtros-mais]')
    if mais.is_visible():
        mais.click()
    page.locator('select[data-fus-filtro="shiny"]').select_option('brilhante')
    assert uids('.fus-inventario [data-fus-item]','data-fus-item') == esperados

    abrir('codex')
    shiny = page.locator('select[data-cx-filtro="shiny"]')
    shiny.select_option('brilhante')
    assert uids('[data-cx-nome]','data-cx-nome') == {'Sementil','Gotalume'}
    shiny.select_option('normal')
    assert uids('[data-cx-nome]','data-cx-nome') == {'Sementil','Brasinha'}
    assert not erros, erros
    print(f"{width}x{height}: Equipe, Formação, Fusão e Códex respeitam flags booleanas de Shiny", flush=True)
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE"),
                                     args=['--no-sandbox','--disable-webgl'])
        for size in ((1600,900), (740,360)):
            verificar(browser, *size)
        browser.close()
