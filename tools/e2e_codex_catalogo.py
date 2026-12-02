"""Real Refúgio → Coleção Codex smoke test using Chromium and a disposable guest save."""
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
      save.idle.codex = {especies:{Cristalino:{visto:true,abates:2}, Abyssar:{visto:true,capturas:1}},
                         areasVisitadas:{c0:true}, bosses:{}};
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
    }""")
    save_snap = f"JSON.stringify([{STATE}.idle.codex, {STATE}.idle.equipe, {STATE}.recompensas])"
    antes = p.evaluate(save_snap)
    p.locator('#modal-exp [data-desc-ir="codex"]').click()
    modal = p.locator('#modal-codex.aberto')
    grade = modal.get_by_role('region', name='Catálogo de Oníricos: lista rolável')
    cards = grade.locator('article')
    expect(modal.locator('[data-cx-contagem]')).to_have_text('207 de 207 Oníricos listados')
    expect(cards).to_have_count(207)
    expect(modal.locator('#codex-resumo')).to_contain_text('40 pontos')
    expect(modal.locator('#codex-resumo')).to_contain_text('Bônus permanentes da conta')
    expect(grade.locator('[data-cx-nome="Gotalume"]')).to_have_attribute('data-cx-estado','obtido')
    expect(grade.locator('[data-cx-nome="Cristalino"]')).to_have_attribute('data-cx-estado','visto')
    expect(grade.locator('[data-cx-nome="Vaelith"]')).to_have_attribute('data-cx-estado','desconhecido')
    expect(grade.locator('[data-cx-nome="Tiranox"]')).to_have_count(1)
    assert p.evaluate("document.querySelector('#modal-codex .modal-card').getBoundingClientRect().width") == w
    assert grade.bounding_box()['width'] >= w * .9
    if screenshots:
        p.screenshot(path=screenshots / f'{w}x{h}-codex.png', animations='disabled')
    expect(cards.first.locator('h4')).to_be_in_viewport()
    expect(cards.first.locator('.cx-arte')).to_be_in_viewport(ratio=.95)
    assert grade.evaluate('x => x.scrollHeight > x.clientHeight * 2')
    assert grade.evaluate("""g => {
      const cards = [...g.children], primeiro = cards[0].getBoundingClientRect();
      const proxima = cards.find(c => c.getBoundingClientRect().top > primeiro.top + 1)?.getBoundingClientRect();
      return primeiro.height >= 130 && proxima && proxima.top >= primeiro.bottom;
    }"""), 'Grid cards fit the art and never overlap the next row'
    assert "codex-arquivo-farol-v2.webp" in modal.locator('.modal-card').evaluate('x => getComputedStyle(x).backgroundImage')
    assert p.request.get(base + '/assets/confusion/interface/telas-v2/codex-arquivo-farol-v2.webp').ok
    more = modal.get_by_role('button', name='Role para ver mais', exact=False)
    expect(more).to_be_visible()
    more.click()
    assert grade.evaluate('x => x.scrollTop') > 0
    grade.evaluate('x => x.scrollTop = x.scrollHeight')
    inicio = modal.get_by_role('button', name='Voltar ao início', exact=False)
    expect(inicio).to_be_visible()
    expect(cards.last).to_be_in_viewport()
    inicio.press('Enter')
    assert grade.evaluate('x => x.scrollTop') == 0

    busca = modal.get_by_role('searchbox', name='Buscar Onírico')
    busca.fill('gotALUME')
    card = grade.locator('[data-cx-nome="Gotalume"]')
    expect(card).to_be_visible()
    expect(cards).to_have_count(1)
    assert card.locator('img').evaluate('el => getComputedStyle(el).objectFit') == 'contain'
    p.wait_for_function("() => document.querySelector('[data-cx-nome=Gotalume] img')?.naturalWidth > 0")
    card.get_by_text('Ficha do Códex').press('Enter')
    expect(card.get_by_text('Habilidades:', exact=False)).to_be_visible()
    status = modal.get_by_role('combobox', name='Status')
    status.select_option('visto')
    expect(cards).to_have_count(0)
    expect(grade.get_by_text('Nenhum Onírico', exact=False)).to_be_visible()
    busca.fill('cristalino')
    elemento = modal.get_by_role('combobox', name='Elemento')
    elemento.select_option('gelo')
    expect(cards).to_have_count(1)
    expect(grade.locator('[data-cx-nome="Cristalino"]')).to_have_attribute('data-cx-estado','visto')
    modal.get_by_role('button',name='Limpar').click()
    expect(busca).to_be_focused()
    expect(cards).to_have_count(207)
    p.keyboard.press('Escape')
    expect(modal).to_be_hidden()
    expect(p.locator('#modal-exp.aberto [data-refugio="1"]')).to_be_visible()
    assert p.evaluate(save_snap) == antes
    p.close()
    print(f'{w}x{h}: 207 entradas, arte inteira, rolagem, filtros e bônus/descobertas preservados')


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
