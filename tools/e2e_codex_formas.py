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
    total = p.evaluate("""async () => { const C = await import('./regiao1-codex-ui.js');
      return C.entradasCodexComEvolucoes(C.entradasCodex(window.regiao1.save().idle)).length; }""")
    expect(grade.locator('article')).to_have_count(total)
    expect(grade.locator('[data-cx-formas], [data-cx-forma-select]')).to_have_count(0)  # formas são cartões, sem menu
    # Numeração: #001–#009 são as três linhas iniciais, forma a forma.
    ids = grade.locator('.cx-id').all_inner_texts()[:9]
    nomes = grade.locator('h4').all_inner_texts()[:9]
    assert ids == [f'#{i:03d}' for i in range(1, 10)], ids
    assert nomes == ['Brasinha','Ignavor','Ignaraz','Gotalume','Vaelith','Vaelirion','Sementil','Brotavel','Florivel'], nomes
    search = modal.get_by_role('searchbox', name='Buscar Onírico')
    score = modal.locator('#codex-resumo').inner_text()
    assets = '/assets/confusion/interface/eventos/halloween/oniricos'

    def cartao(nome, pasta, numero, estado):
        search.fill(nome)
        card = grade.locator(f'[data-cx-nome="{nome}"]')
        expect(card).to_have_count(1)
        expect(card).to_have_attribute('data-cx-estado', estado)
        img = card.locator('.cx-arte img')
        expect(img).to_have_attribute('src', f'../../..{assets}/{pasta}/0{numero}.png')
        assert img.evaluate("""async e => { try { await e.decode(); return e.naturalWidth > 0; } catch { return false; } }"""), nome
        return card

    for nome, pasta, numero, estado in [
        ('Abobrisco', 'abobrisco', 1, 'visto'), ('Abobruxo', 'abobrisco', 2, 'desconhecido'), ('Abobralto', 'abobrisco', 3, 'desconhecido'),
        ('Mortéreo', 'mortalio', 2, 'desconhecido'), ('Mortuário', 'mortalio', 3, 'desconhecido'),
        ('Velabrasa', 'velalume', 2, 'desconhecido'), ('Velafantasma', 'velalume', 3, 'desconhecido'),
        ('Vitraguarda', 'vitrarco', 2, 'desconhecido'), ('Vitrabastião', 'vitrarco', 3, 'desconhecido'),
    ]:
        cartao(nome, pasta, numero, estado)
    if screenshots:
        search.fill('Abob')
        p.screenshot(path=screenshots / f'{w}x{h}-abobrisco-cartoes.png', animations='disabled')
    # Linha em sequência: as três formas do Abobrisco têm números seguidos.
    search.fill('Abob')
    seq = [int(t.strip('#')) for t in grade.locator('.cx-id').all_inner_texts()]
    assert len(seq) == 3 and seq == list(range(seq[0], seq[0] + 3)), seq
    search.fill('Abyssar')
    abyssar = grade.locator('[data-cx-nome="Abyssar"]')
    expect(abyssar.locator('.cx-arte img')).to_have_attribute('src', re.compile('abyssar/03-capa.png$'))
    expect(abyssar).to_have_attribute('data-cx-estado', 'obtido')
    # F4 que entram no Banner Semanal no Beta já aparecem marcadas.
    search.fill('Ramaprimevo')
    beta = grade.locator('[data-cx-nome="Ramaprimevo"]')
    expect(beta.locator('.cx-beta')).to_have_text('Beta · Banner Semanal')
    expect(beta.locator('.cx-arte img')).to_have_attribute('src', re.compile('semanal/f4/ramaprimevo.webp$'))

    modal.get_by_role('button',name='Limpar').click()
    expect(grade.locator('article')).to_have_count(total)
    assert modal.locator('#codex-resumo').inner_text() == score
    assert p.evaluate(snap) == antes
    p.close()
    print(f'{w}x{h}: formas em cartões, numeração das linhas, F4 do Beta e {total} cartões')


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
