"""Real Refúgio → Códex Halloween forms smoke test using Chromium and a disposable guest save."""
import argparse
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PAGE = "/confusion/web/teste-quarteirao"
STATE = "window.regiao1.save()"


def play(browser, base, shape, screenshots):
    w, h = shape
    p = browser.new_page(viewport={"width": w, "height": h}, has_touch=w < 1000,
                         reduced_motion="reduce")
    p.route("https://**/*", lambda r: r.abort())
    p.route("**/api/confusion-config", lambda r: r.fulfill(json={"configured": False}))
    p.route(re.compile(r"\.(?:mp4|webm|mp3|ogg)(?:\?.*)?$"), lambda r: r.abort())
    p.goto(base + PAGE + "/regiao1.html?mapa=C0", wait_until="domcontentloaded")
    for action in ['[data-acao="local"]', '[data-ini="Gotalume"]', '[data-acao="comecar-local"]']:
        p.locator('#conta-gate ' + action).first.click()
    p.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    p.evaluate("""() => {
      const save = window.regiao1.save();
      save.idle.exp.tut.trilha_interativa = 'concluido';
      document.body.classList.remove('cw-primeira-entrada');
      save.idle.codex = {especies:{Abobrisco:{visto:true,abates:2}, Abyssar:{visto:true,capturas:1}},
                         areasVisitadas:{c0:true}, bosses:{}};
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
    }""")
    snap = f"JSON.stringify([{STATE}.idle.codex, {STATE}.idle.equipe, {STATE}.recompensas])"
    antes = p.evaluate(snap)
    p.locator('#modal-exp [data-desc-ir="codex"]').click()
    modal = p.locator('#modal-codex.aberto')
    grade = modal.locator('[data-cx-grade]')
    expect(grade.locator('article')).to_have_count(245)
    expect(grade.locator('[data-cx-formas]')).to_have_count(4)
    search = modal.get_by_role('searchbox', name='Buscar Onírico')
    score = modal.locator('#codex-resumo').inner_text()
    assets = '/assets/confusion/interface/eventos/halloween/oniricos'

    def assert_art(card, pasta, numero):
        url = f'{assets}/{pasta}/0{numero}.png'
        img = card.locator('[data-cx-forma-arte]')
        img.scroll_into_view_if_needed()
        expect(img).to_have_attribute('src', '../../..' + url)
        expect(img).to_be_in_viewport()
        assert img.evaluate("""async e => {
          try { await e.decode(); return e.naturalWidth > 0 && getComputedStyle(e).objectFit === 'contain'; }
          catch { return false; }
        }"""), url

    search.fill('Abobrisco')
    card = grade.locator('[data-cx-nome="Abobrisco"]')
    expect(card).to_have_attribute('data-cx-estado', 'visto')
    ficha = card.locator('details').filter(has=p.get_by_text('Ficha do Códex', exact=True))
    forms = card.locator('[data-cx-formas]')
    expect(ficha).to_have_count(1)
    stats = ficha.locator('.cx-stats')
    expect(stats).to_be_hidden()
    ficha.locator('summary').click()
    expect(stats).to_be_visible()
    expect(stats.locator('dt')).to_have_text(['HP', 'Ataque', 'Defesa', 'Velocidade'])
    valores = stats.locator('dd').all_text_contents()
    assert len(valores) == 4 and all(int(v) > 0 for v in valores), valores
    expect(stats).to_contain_text('Nv. 1')
    expect(stats).to_contain_text('Sem bônus da conta ou equipamentos')
    ficha.locator('summary').click()
    picker = forms.get_by_role('combobox', name='Forma exibida')
    expect(picker).to_be_hidden()
    summary = forms.locator('summary')
    if w < 1000:
        summary.tap()
    else:
        summary.press('Enter')
    expect(picker).to_be_visible()
    for i, nome in enumerate(['Abobrisco', 'Abobruxo', 'Abobralto']):
        picker.select_option(str(i))
        expect(picker.locator('option:checked')).to_contain_text(nome)
        expect(forms.locator('[data-cx-forma-legenda]')).to_contain_text(nome)
        assert_art(card, 'abobrisco', i+1)
        expect(card).to_have_attribute('data-cx-estado','visto')
    if screenshots:
        p.screenshot(path=screenshots / f'{w}x{h}-abobralto.png', animations='disabled')

    for termo, nome, pasta, idx, rotulo in [
        ('abobruxo', 'Abobrisco', 'abobrisco', 2, 'Abobruxo'),
        ('abobralto', 'Abobrisco', 'abobrisco', 3, 'Abobralto'),
        ('mortereo', 'Mortálio', 'mortalio', 2, 'Mortéreo'),
        ('mortuario', 'Mortálio', 'mortalio', 3, 'Mortuário'),
        ('velabrasa', 'Velalume', 'velalume', 2, 'Velabrasa'),
        ('velafantasma', 'Velalume', 'velalume', 3, 'Velafantasma'),
        ('vitraguarda', 'Vitrarco', 'vitrarco', 2, 'Vitraguarda'),
        ('vitrabastiao', 'Vitrarco', 'vitrarco', 3, 'Vitrabastião'),
    ]:
        search.fill(termo)
        expect(grade.locator('article')).to_have_count(1)
        item = grade.locator(f'[data-cx-nome="{nome}"]')
        expect(item.locator('[data-cx-formas][open]')).to_have_count(1)
        expect(item.locator('[data-cx-forma-select] option:checked')).to_contain_text(rotulo)
        assert_art(item, pasta, idx)

    search.fill('Velalume')
    item = grade.locator('[data-cx-nome="Velalume"]')
    expect(item.locator('[data-cx-forma-select] option')).to_have_count(3)
    item.locator('[data-cx-formas] summary').click()
    item.locator('[data-cx-forma-select]').select_option('2')
    assert_art(item, 'velalume', 3)
    search.fill('Abyssar')
    abyssar = grade.locator('[data-cx-nome="Abyssar"]')
    expect(abyssar.locator('[data-cx-formas]')).to_have_count(0)
    expect(abyssar.locator('.cx-arte img')).to_have_attribute('src', re.compile('abyssar/03-capa.png$'))
    expect(abyssar).to_have_attribute('data-cx-estado', 'obtido')

    modal.get_by_role('button',name='Limpar').click()
    expect(grade.locator('article')).to_have_count(245)
    assert modal.locator('#codex-resumo').inner_text() == score
    assert p.evaluate(snap) == antes
    p.close()
    print(f'{w}x{h}: formas oficiais, aliases, imagens, estados e 245 cartões preservados')


@contextmanager
def server(checkouts):
    class Overlay(SimpleHTTPRequestHandler):
        def translate_path(self, path):
            rel = Path(super().translate_path(path)).relative_to(Path(self.directory))
            candidates = [path / rel for path in checkouts]
            return str(next((candidate for candidate in candidates if candidate.is_file()), candidates[0]))

        def copyfile(self, source, out):
            try:
                super().copyfile(source, out)
            except (BrokenPipeError, ConnectionResetError):
                pass

        def log_message(self, *args):
            pass

    with ThreadingHTTPServer(('127.0.0.1', 0), Overlay) as http:
        Thread(target=http.serve_forever, daemon=True).start()
        yield f'http://127.0.0.1:{http.server_port}'
        http.shutdown()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-checkout', type=Path, default=ROOT)
    parser.add_argument('--fallback-checkout', type=Path, action='append', default=[])
    parser.add_argument('--chromium')
    parser.add_argument('--shape', nargs=2, type=int, metavar=('WIDTH','HEIGHT'))
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with server([ROOT, args.base_checkout, *args.fallback_checkout]) as base, sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.chromium,
            args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for shape in ([args.shape] if args.shape else [(1577, 872), (740, 360), (667, 300)]):
            play(browser, base, shape, args.screenshots)
        browser.close()


if __name__ == '__main__':
    main()
