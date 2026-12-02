"""Real Formação browser smoke test (Python Playwright and Chromium)."""
import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def check(browser, base, w, h):
    page = browser.new_page(viewport={"width": w, "height": h}, has_touch=w < 800)
    page.route("https://**/*", lambda r: r.abort())
    page.route("**/api/confusion-config", lambda r: r.fulfill(json={"configured": False}))
    page.route(re.compile(r"\.(?:mp4|webm|mp3|ogg)(?:\?.*)?$"), lambda r: r.abort())
    page.goto(base + "/confusion/web/teste-quarteirao/regiao1.html?mapa=C0", wait_until="domcontentloaded")
    for selector in ['[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]']:
        page.locator('#conta-gate ' + selector).first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    s = "window.regiao1.save().idle"
    page.evaluate("""() => {
      const s = window.regiao1.save(), original = s.idle.equipe[0];
      s.idle.equipe.push(
        {...original,uid:'qa-agua',especie:'Abyssar',nivel:10,tier:5,estrelas:4,elemento:'agua'},
        {...original,uid:'qa-fogo',especie:'Brasinha',nivel:10,tier:5,estrelas:4,elemento:'fogo'},
        {...original,uid:'qa-agua-tier',especie:'Abyssar',nivel:10,tier:4,estrelas:4,elemento:'agua'},
        {...original,uid:'qa-agua-estrela',especie:'Abyssar',nivel:10,tier:5,estrelas:3,elemento:'agua'},
        {...original,uid:'qa-agua-nivel',especie:'Abyssar',nivel:5,tier:5,estrelas:4,elemento:'agua'},
      );
      for (let i=0;i<24;i++) s.idle.equipe.push({...original,uid:'qa-brasinha-'+i});
      s.idle.formacao = [original.uid,null,null,null];
      s.idle.exp.tut.trilha_interativa='concluido';
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
    }""")
    page.locator('#modal-exp [data-desc-ir="formacao"]').click()
    roster = page.locator('[data-form-colecao]')
    controls = roster.locator('[data-form-filtro]')
    search = roster.get_by_role('searchbox')
    clear = roster.get_by_role('button', name='Limpar busca e filtros da coleção')
    summary = roster.get_by_role('status')
    visible = roster.locator('[data-form-uid]:visible')
    expect(controls).to_have_count(4)
    expect(clear).to_be_disabled()
    expect(summary).to_have_text('30 de 30')
    for control in [search, clear] + controls.all():
        bound = control.bounding_box()
        assert bound and 0 <= bound['x'] < bound['x']+bound['width'] <= w
        assert 0 <= bound['y'] < bound['y']+bound['height'] <= h
        if w < 800:
            assert bound['height'] >= 44, bound
    roster_snapshot = f'JSON.stringify([{s}.equipe, {s}.formacao, {s}.formacoesSalvas])'
    before = page.evaluate(roster_snapshot)
    controls.nth(0).focus()
    controls.nth(0).press('End')
    expect(controls.nth(0)).to_have_value('10')
    expect(summary).to_have_text('4 de 30')
    controls.nth(1).select_option('5')
    expect(summary).to_have_text('3 de 30')
    controls.nth(2).select_option('4')
    expect(summary).to_have_text('2 de 30')
    controls.nth(3).select_option('agua')
    expect(summary).to_have_text('1 de 30')
    expect(visible).to_have_attribute('data-form-uid', 'qa-agua')
    expect(visible).to_contain_text('Nv. 10 · T5 · 4★ · Água')
    search.fill('não existe')
    expect(visible).to_have_count(0)
    expect(roster.get_by_text('Nenhum Onírico encontrado.')).to_be_visible()
    search.fill('Ábyssar')
    expect(summary).to_have_text('1 de 30')
    assert page.evaluate(roster_snapshot) == before
    slot = lambda n: page.locator(f'[data-form-vaga="{n}"]')
    slot(1).click()
    expect(controls.nth(3)).to_have_value('agua')
    expect(search).to_have_value('Ábyssar')
    visible.press('Enter')
    expect(slot(1)).to_contain_text('Abyssar')
    clear.click()
    expect(search).to_be_focused()
    expect(visible).to_have_count(30)
    expect(clear).to_be_disabled()

    # Existing scroll restoration and pointer drag continue using stable UID rows.
    listbox = roster.locator('.formacao-lista')
    read_scroll = 'node => node.scrollTop'
    listbox.evaluate('node => node.scrollTop = 120')
    offset = listbox.evaluate(read_scroll)
    assert offset > 0
    slot(2).click()
    assert listbox.evaluate(read_scroll) == offset
    search.fill('Abyssar')
    origin = roster.locator('[data-form-uid="qa-agua-nivel"] [data-form-puxador]')
    origin.scroll_into_view_if_needed()
    a, b = origin.bounding_box(), slot(2).bounding_box()
    page.mouse.move(a['x']+a['width']/2, a['y']+a['height']/2)
    page.mouse.down()
    page.mouse.move(b['x']+b['width']/2, b['y']+b['height']/2, steps=12)
    page.mouse.up()
    expect(slot(2)).to_have_attribute('data-form-origem', '2')
    assert page.evaluate(f'{s}.formacao[2]') == 'qa-agua-nivel'

    options = page.locator('.formacao-opcoes details')
    options.nth(0).locator('summary').click()
    options.nth(0).locator('[data-form-auto]').click()
    assert len([uid for uid in page.evaluate(f'{s}.formacao') if uid]) == 4
    expect(search).to_have_value('Abyssar')
    options.nth(1).locator('summary').click()
    options.nth(1).locator('[data-form-nome-preset]').fill('QA time')
    options.nth(1).locator('[data-form-salvar-preset]').click()
    expect(options.nth(1).locator('summary')).to_contain_text('1/8')
    if not options.nth(1).evaluate('node => node.open'):
        options.nth(1).locator('summary').click()
    options.nth(1).locator('[data-form-preset]').select_option('QA time')
    options.nth(1).locator('[data-form-aplicar]').click()
    expect(search).to_have_value('Abyssar')
    print(f'{w}x{h}: filtros combinados, teclado, vazio, limpar, seleção, arraste, scroll, autoformar e time salvo')
    page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-checkout', type=Path, default=ROOT)
    parser.add_argument('--chromium')
    args = parser.parse_args()

    class Overlay(SimpleHTTPRequestHandler):
        def translate_path(self, path):
            rel = Path(super().translate_path(path)).relative_to(Path(self.directory))
            candidate = ROOT / rel
            return str(candidate if candidate.is_file() else args.base_checkout / rel)

        def copyfile(self, source, out):
            try:
                super().copyfile(source, out)
            except (BrokenPipeError, ConnectionResetError):
                pass

        def log_message(self, *args):
            pass

    with ThreadingHTTPServer(('127.0.0.1', 0), Overlay) as server, sync_playwright() as p:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path=args.chromium,
            args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for size in [(1566, 878), (667, 300), (740, 360)]:
            check(browser, f'http://127.0.0.1:{server.server_port}', *size)
        browser.close()
        server.shutdown()


if __name__ == '__main__':
    main()
