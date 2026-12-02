"""Real Equipe skill details browser smoke test (Python Playwright and Chromium)."""
import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def check(browser, base, w, h):
    page = browser.new_page(viewport={"width": w, "height": h}, has_touch=w < 1000)
    page.route("https://**/*", lambda r: r.abort())
    page.route("**/api/confusion-config", lambda r: r.fulfill(json={"configured": False}))
    page.route(re.compile(r"\.(?:mp4|webm|mp3|ogg)(?:\?.*)?$"), lambda r: r.abort())
    page.goto(base + "/confusion/web/teste-quarteirao/regiao1.html?mapa=C0", wait_until="domcontentloaded")
    for selector in ['[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]']:
        page.locator('#conta-gate ' + selector).first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    page.evaluate("""() => {
      const save = window.regiao1.save(), u = save.idle.equipe[0];
      save.idle.equipe.push(
        {...u, uid:'qa-vaelith', especie:'Vaelith', elemento:'agua', nivel:13},
        {...u, uid:'qa-abyssar', especie:'Abyssar', elemento:'trevas', nivel:9},
        {...u, uid:'qa-mortalio', especie:'Mortálio', elemento:'fantasma', nivel:7},
        {...u, uid:'qa-brotavel', especie:'Brotavel', elemento:'planta', nivel:8},
      );
      save.idle.exp.tut.trilha_interativa = 'concluido';
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
    }""")
    page.locator('#modal-exp [data-desc-ir="equipe"]').click()
    equipe = page.locator('#modal-exp.aberto[data-tela="equipe"]')
    expect(equipe.locator('[data-eq-hab-abrir]')).to_have_count(3)

    def check_details(uid, skill, text, keyboard=False):
        if uid:
            equipe.locator(f'[data-eq-foco="{uid}"]').click()
        skill_row = equipe.get_by_role('button', name=f'Detalhes de {skill}')
        equipment = equipe.locator('.eq-gear')
        expect(equipment).to_have_count(4)
        skill_row.scroll_into_view_if_needed()
        left = equipe.locator('.eq-sheet-left')
        scroll = left.evaluate('node => node.scrollTop')
        before = page.evaluate('JSON.stringify(window.regiao1.save().idle.equipe)')
        if keyboard:
            skill_row.focus()
            skill_row.press('Enter')
        elif w < 1000:
            skill_row.locator('.eq-hab-icone').tap()
        else:
            skill_row.get_by_text(skill, exact=True).click()
        dialog = page.get_by_role('dialog', name=skill, exact=True)
        expect(dialog).to_be_visible()
        close = dialog.get_by_role('button', name='Fechar', exact=True)
        expect(close).to_be_focused()
        for term in text:
            expect(dialog).to_contain_text(term)
        box = dialog.bounding_box()
        assert box and 0 <= box['x'] < box['x']+box['width'] <= w
        assert 0 <= box['y'] < box['y']+box['height'] <= h
        if keyboard:
            page.keyboard.press('Escape')
        else:
            close.click()
        expect(dialog).to_be_hidden()
        expect(equipe).to_be_visible()
        expect(skill_row).to_be_focused()
        assert left.evaluate('node => node.scrollTop') == scroll
        assert page.evaluate('JSON.stringify(window.regiao1.save().idle.equipe)') == before

    check_details(None, 'Brasa Imperial', ['Um inimigo', 'Fogo', '1 rodada', '1,25 × Ataque',
                  'defesa e escudos', 'crítico', 'Queimadura · 3 turnos · 70%', '60% do Ataque'], keyboard=True)
    check_details('qa-vaelith', 'Véu Gelado', ['Todos os aliados vivos', 'Água', '3 rodadas',
                   '20% do HP máximo do alvo + 60% do Ataque', 'Remove os efeitos negativos'])
    check_details('qa-brotavel', 'Espora Verde', ['Apoio', 'Escudo', '10% do HP máximo', 'Regeneração', '7% do HP máximo'])
    check_details('qa-abyssar', 'Perseguição', ['2 × Ataque por golpe', '5 golpes', '+ 20% de dano', '3 vezes', '50% do dano'])
    check_details('qa-mortalio', 'Retorno da Alma', ['Ressurreição', '50% do HP máximo', '20% do HP máximo'])
    print(f'{w}x{h}: dano, cura, escudo, golpes múltiplos e ressurreição; toque, teclado, Escape e retorno de foco')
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
