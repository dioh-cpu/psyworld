"""Real Campanha Mini victory smoke test using Chromium and a disposable guest save."""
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
EQUIPE = ["Xistolim", "Gotalume", "Melifalcão", "Trovoresta"]


def play(browser, base, shape, screenshots, mvp_only=False):
    w, h = shape
    p = browser.new_page(viewport={"width": w, "height": h}, has_touch=w < 1000,
                         reduced_motion="reduce")
    p.on("pageerror", lambda error: print("Page error:", error, flush=True))
    p.route("https://**/*", lambda r: r.abort())
    p.route("**/api/confusion-config", lambda r: r.fulfill(json={"configured": False}))
    p.route(re.compile(r"\.(?:mp4|webm|mp3|ogg)(?:\?.*)?$"), lambda r: r.abort())
    p.route(re.compile(r"/reinos/(?!01/)\d+/cidade-conceito\.webp$"), lambda r: r.abort())
    p.goto(base + PAGE + "/regiao1.html?mapa=C0", wait_until="domcontentloaded")
    for action in ['[data-acao="local"]', '[data-ini="Gotalume"]', '[data-acao="comecar-local"]']:
        p.locator('#conta-gate ' + action).first.click()
    p.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    p.evaluate("""async (especies) => {
      const {campanhaMiniDe} = await import('./regiao1-campanha-mini-regras.js');
      const save = window.regiao1.save(), idle = save.idle, original = {...idle.equipe[0]};
      idle.equipe = especies.map((especie, i) => ({...original, uid:'qa-res-'+i, especie, nivel:15,
          elemento: ['inseto','agua','voador','eletrico'][i], estrelas: 1}));
      idle.formacao = idle.equipe.map(u => u.uid);
      idle.exp.tut.trilha_interativa = 'concluido';
      const cm = campanhaMiniDe(save);
      cm.fases['1-1'] = {estrelas:2,vencida:true};
      cm.fases['1-2'] = {estrelas:2,vencida:true};
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
    }""", EQUIPE)
    p.locator('#modal-exp [data-desc-ir="campanhaMini"]').click()
    p.locator('[data-cm-cap="1"]').click()
    p.locator('[data-cm-fase="1-3"]').click()
    result = p.locator('#res-batalha-overlay[data-rb-vitoria-mini]')
    rows = result.locator('[data-rb-participante]')
    chest = result.locator('[data-rb-bau] button')

    def fight():
        p.locator('[data-cm-lutar="1-3"]').click()
        continue_button = p.locator('[data-continuar]:visible')
        dicas = p.get_by_role('button', name='Entendi ✓')
        if dicas.count() and dicas.first.is_visible():
            dicas.first.click()
        velocidade = p.locator('#tela-batalha [data-vel]').first
        for _ in range(2):
            if velocidade.is_visible() and velocidade.inner_text() != '×3':
                velocidade.click()
        expect(result.or_(continue_button).first).to_be_visible(timeout=45_000)
        if continue_button.count() and continue_button.is_visible():
            continue_button.click()
        expect(result).to_be_visible()

    def assert_metrics(names):
        expect(rows).to_have_count(4)
        assert sorted(rows.locator(".rb-mini-identidade b").all_text_contents()) == sorted(names)
        for i in range(len(names)):
            for stat in ('danoHp', 'hpRecuperado'):
                expect(rows.nth(i).locator(f'[data-rb-metrica="{stat}"]')).to_have_text(re.compile(r'^[\d.]+$'))
        danos = [int(t.replace('.', '')) for t in result.locator('[data-rb-metrica="danoHp"]').all_text_contents()]
        assert danos[0] > 0 and danos == sorted(danos, reverse=True), danos
        expect(result.locator('[data-rb-mvp]')).to_have_count(1)
        expect(rows.first.locator('[data-rb-mvp]')).to_have_text('MVP')
        assert rows.first.evaluate(""" row => row.querySelector('[data-rb-mvp]').getBoundingClientRect().bottom
          <= row.querySelector('.rb-mini-identidade b').getBoundingClientRect().top """)
        expect(result.get_by_text('Cura efetiva', exact=True)).to_have_count(4)
        expected = ['[data-rb-equipe]', '[data-rb-prox]', '[data-rb-rep]', '[data-rb-voltar]', '[data-rb-toggle-auto]']
        for selector in expected:
            box = result.locator(selector).bounding_box()
            assert box and 0 <= box['x'] < box['x'] + box['width'] <= w
            assert 0 <= box['y'] < box['y'] + box['height'] <= h
        box = result.locator('.rb-card').bounding_box()
        assert box['width'] > 560 and box['width'] > box['height'], (shape, box)

    fight()
    assert_metrics(EQUIPE)
    if mvp_only:
        if screenshots: p.screenshot(path=str(screenshots / f"mvp-{w}x{h}.png"))
        print(f"{w}x{h}: vitória real da Mini, dano decrescente e selo único acima do nome.", flush=True)
        p.close()
        return
    expect(result.get_by_role('img', name='2 de 3 estrelas')).to_be_visible()
    expect(chest).to_be_disabled()
    expect(result.locator('[data-bau-status]')).to_contain_text('Consiga 3★')
    repeat = result.locator('[data-cm-repetir-auto]')
    repeat.click()
    expect(repeat).to_have_attribute('aria-pressed', 'true')
    p.keyboard.press('Escape')
    expect(repeat).to_have_attribute('aria-pressed', 'false')
    if screenshots:
        p.screenshot(path=screenshots / f'{w}x{h}-2-estrelas.png', animations='disabled')
    repeat.click()
    expect(repeat).to_have_attribute('aria-pressed', 'true')
    result.locator('[data-rb-equipe]').click()
    expect(p.locator('#modal-exp.aberto[data-tela="equipe"]')).to_be_visible()
    p.wait_for_timeout(3150)  # Past the old 3-second repeat deadline.
    expect(p.locator('#tela-batalha')).to_be_hidden()
    p.locator('#exp-fechar').click()
    expect(p.locator('[data-cm-lutar="1-3"]')).to_be_visible()

    p.evaluate("""() => {
      const equipe=window.regiao1.save().idle.equipe;
      Object.assign(equipe[2], {especie:'Sementil', elemento:'planta'});
      Object.assign(equipe[3], {especie:'Brotavel', elemento:'planta'});
    }""")
    fight()
    assert_metrics([*EQUIPE[:2], 'Sementil', 'Brotavel'])
    expect(result.get_by_role('img', name='3 de 3 estrelas')).to_be_visible()
    expect(chest).to_be_enabled()
    expect(result.locator('[data-bau-status]')).to_contain_text('Disponível')
    diamonds = p.evaluate(f'{STATE}.recompensas.diamantes')
    result.locator('[data-rb-toggle-auto]').click()
    expect(result.locator('#rb-auto-timer')).to_contain_text('Próxima fase em')
    chest.click()
    expect(result.locator('#rb-auto-timer')).to_be_empty()
    receipt = p.locator('dialog[open]').filter(has_text='Baú da fase 1-3')
    expect(receipt).to_be_visible()
    expect(receipt).to_contain_text('Diamantes', timeout=8000)
    assert p.evaluate(f'{STATE}.recompensas.diamantes') == diamonds + 20
    p.wait_for_timeout(3150)  # Keep the receipt open past the next-phase deadline.
    expect(receipt).to_be_visible()
    expect(p.locator('#tela-batalha')).to_be_hidden()
    receipt.get_by_role('button', name='Continuar').click()
    expect(chest).to_be_focused()
    expect(result.locator('[data-bau-status]')).to_contain_text('Já aberto')
    chest.click()
    expect(receipt).to_contain_text('Diamantes', timeout=8000)
    receipt.get_by_role('button', name='Continuar').click()
    assert p.evaluate(f'{STATE}.recompensas.diamantes') == diamonds + 20
    result.locator('[data-rb-voltar]').click()
    map_chest = p.locator('#modal-campanha-mini [data-cm-bau-fase="1-3"]')
    expect(map_chest).to_have_accessible_name('Baú da fase · 3★: Ver resgate')
    p.locator('[data-cm-rapida="1-3"]').click()
    expect(result.locator('[data-rb-sem-stats]')).to_contain_text('não simula golpes nem curas')
    expect(rows).to_have_count(0)
    expect(result.locator('[data-bau-status]')).to_contain_text('Já aberto')
    p.close()
    print(f'{w}x{h}: fase 1-3 real (2★ e 3★), equipe, métricas, repetição/Escape, baú/recibo único e luta rápida sem métricas falsas')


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
    parser.add_argument('--mvp-only', action='store_true')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with server([ROOT, args.base_checkout, *args.fallback_checkout]) as base, sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.chromium,
            args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for shape in ([args.shape] if args.shape else [(1577, 872), (740, 360), (667, 300)]):
            play(browser, base, shape, args.screenshots, args.mvp_only)
        browser.close()


if __name__ == '__main__':
    main()
