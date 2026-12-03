"""Real Missões → Campanha roadmap smoke test using Chromium and a disposable guest save."""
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
    p.route(re.compile(r"/reinos/(?!01/)\d+/cidade-conceito\.webp$"), lambda r: r.abort())
    p.goto(base + PAGE + "/regiao1.html?mapa=C0", wait_until="domcontentloaded")
    for action in ['[data-acao="local"]', '[data-ini="Gotalume"]', '[data-acao="comecar-local"]']:
        p.locator('#conta-gate ' + action).first.click()
    p.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    p.evaluate("""async () => {
      const {campanhaMiniDe} = await import('./regiao1-campanha-mini-regras.js');
      const save = window.regiao1.save();
      save.idle.exp.tut.trilha_interativa = 'concluido';
      document.body.classList.remove('cw-primeira-entrada');
      const cm = campanhaMiniDe(save);
      cm.fases['1-1'] = {estrelas:2,vencida:true};
      cm.primeiraVitoriaPagas['1-1'] = true;
      cm.fases['1-2'] = {estrelas:3,vencida:true};
      cm.primeiraVitoriaPagas['1-2'] = true;
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
    }""")
    snap = f"JSON.stringify([{STATE}.idle.campanhaMini, {STATE}.idle.missoes, {STATE}.recompensas])"
    p.locator('#modal-exp [data-ref-guia-missoes]').click()
    p.locator('#modal-exp [data-desc-missoes="0"]').click()
    mis = p.locator('#modal-exp.aberto[data-tela="missoes"]')
    expect(mis.get_by_role('tab', name='Marcos')).to_have_attribute('aria-selected', 'true')
    expect(mis.get_by_text('Marcos de Progressão', exact=False)).to_be_visible()
    expect(mis.get_by_role('button', name='Diárias & Temporada', exact=False)).to_be_visible()
    mis.get_by_role('tab', name='Secundárias').click()
    expect(mis.get_by_text('Missões Secundárias · Capítulo 1', exact=False)).to_be_visible()
    antes = p.evaluate(snap)
    tab = mis.get_by_role('tab', name='Campanha')
    tab.press('Enter')
    expect(tab).to_be_focused()
    roteiro = mis.locator('[data-mis-normais]')
    expect(roteiro.get_by_role('heading', name='Vencer a fase 1-3')).to_be_visible()
    etapa = roteiro.locator('.mc-normal-detalhe')
    expect(etapa).to_contain_text('1 Onírico do elemento Planta')
    expect(etapa).to_contain_text('Recompensa base da primeira vitória')
    expect(etapa).to_contain_text('Poção de XP')
    expect(roteiro.locator('[data-mis-normal-fase="1-2"]')).to_have_attribute('data-estado', 'Concluída')
    expect(roteiro.locator('[data-mis-normal-fase="1-4"]')).to_have_attribute('data-estado', 'Bloqueada')
    atalho = roteiro.locator('[data-mis-normal-atalho]')
    if screenshots:
        p.screenshot(path=screenshots / f'{w}x{h}-missoes.png', animations='disabled')
    atalho.click()
    mini = p.locator('#modal-campanha-mini.aberto')
    expect(mini.locator('[data-cm-fase="1-3"]')).to_have_attribute('aria-pressed', 'true')
    expect(mini.locator('[data-cm-lutar="1-3"]')).to_be_enabled()
    p.keyboard.press('Escape')
    expect(mini).to_be_hidden()
    expect(tab).to_have_attribute('aria-selected', 'true')
    expect(atalho).to_be_focused()

    vencida = roteiro.locator('[data-mis-normal-fase="1-2"]')
    vencida.click()
    expect(vencida).to_be_focused()
    expect(etapa).to_contain_text('Melhor resultado: 3★')
    expect(etapa).to_contain_text('primeira vitória · recebida')
    abrir_fase = etapa.get_by_role('button', name='Abrir fase na Campanha Mini')
    abrir_fase.click()
    expect(mini.locator('[data-cm-fase="1-2"]')).to_have_attribute('aria-pressed', 'true')
    mini.get_by_role('button', name='← Missões').click()
    expect(abrir_fase).to_be_focused()

    cap = roteiro.get_by_role('combobox', name='Capítulo')
    cap.select_option('2')
    expect(cap).to_be_focused()
    expect(etapa).to_contain_text('Conclua o Capítulo 1')
    expect(abrir_fase).to_have_count(0)
    expect(atalho).to_have_attribute('data-mis-normal-ir', '1-3')
    assert p.evaluate(snap) == antes, 'Reading the roadmap or opening a phase changed the save'
    assert not p.locator('#modal-batalha:visible, #tela-batalha:visible').count()
    p.close()
    print(f'{w}x{h}: guia, capítulos, requisito, prêmio, acesso por fase, volta e foco, sem mudar save')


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
