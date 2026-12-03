"""Real Mini chest and Equipe potion smoke test using Chromium and a disposable guest save."""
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
    w,h=shape
    p=browser.new_page(viewport={"width":w,"height":h}, has_touch=w<1000, reduced_motion="reduce")
    p.route("https://**/*", lambda r:r.abort())
    p.route("**/api/confusion-config", lambda r:r.fulfill(json={"configured":False}))
    p.route(re.compile(r"\.(?:mp4|webm|mp3|ogg)(?:\?.*)?$"), lambda r:r.abort())
    p.goto(base+PAGE+"/regiao1.html?mapa=C0", wait_until="domcontentloaded")
    for action in ['[data-acao="local"]','[data-ini="Gotalume"]','[data-acao="comecar-local"]']:
        p.locator('#conta-gate '+action).first.click()
    p.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    uid, antes = p.evaluate("""async () => {
      const {xpTotal}=await import('./regiao1-progressao.js');
      const {campanhaMiniDe,CAPITULOS_CAMPANHA_MINI}=await import('./regiao1-campanha-mini-regras.js');
      const {hwDe}=await import('./regiao1-halloween-regras.js');
      const save=window.regiao1.save(), jogador=save.idle.equipe[0], cm=campanhaMiniDe(save);
      Object.assign(jogador,{nivel:25,xp:xpTotal(25)+3});
      const h=hwDe(save); h.pocoes.pocao_xp_m=0; h.pocoes.pocao_xp_g=0;
      for(const cap of CAPITULOS_CAMPANHA_MINI.slice(0,8)) {
        for(const fase of cap.fases) cm.fases[fase.id]={vencida:true,estrelas:3};
      }
      save.idle.exp.tut.trilha_interativa='concluido';
      document.body.classList.remove('cw-primeira-entrada');
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
      return [jogador.uid,jogador.xp];
    }""")
    p.locator('#modal-exp [data-desc-ir="campanhaMini"]').click()
    mini=p.locator('#modal-campanha-mini.aberto')
    receipt=p.locator('dialog.cm-bau-recibo[open]')
    for cap, nome, xp in [(2,'pequena','80'),(3,'pequena','80'),(4,'média','1.100'),(7,'média','1.100'),(8,'grande','2.600')]:
        mini.locator(f'[data-cm-cap="{cap}"]').click()
        mini.locator('[data-cm-bau-cap="20"]').click()
        expect(receipt).to_contain_text(f'Poção de XP {nome}')
        expect(receipt).to_contain_text(f'{xp} XP')
        receipt.get_by_role('button',name='Continuar').click()
        mini.locator('[data-cm-voltar]').click()
    mini.locator('[data-cm-voltar]').click()
    expect(mini).to_be_hidden()
    p.locator('#modal-exp [data-desc-ir="equipe"]').click()
    eq=p.locator('#modal-exp.aberto[data-tela="equipe"]')
    eq.locator(f'.eq-col-ficha[data-ficha-abrir="{uid}"]').click()
    eq.locator("[data-eq-pocoes-toggle]").click()
    potion=eq.locator('[data-eq-pocao="pocao_xp_m"]')
    expect(potion).to_contain_text('+1.058 XP nesta dose')
    expect(potion).to_have_attribute('title',re.compile(r'1\.100 XP \(máx\. 2 níveis'))
    if screenshots:
        potion.scroll_into_view_if_needed()
        p.screenshot(path=screenshots/f'{w}x{h}-pocao.png',animations='disabled')
    potion.click()
    assert p.evaluate(f'{STATE}.idle.equipe[0].nivel') == 27
    assert p.evaluate(f'{STATE}.idle.equipe[0].xp') == antes + 1058
    inventario=p.evaluate(f'{STATE}.idle.hw.pocoes')
    assert inventario['pocao_xp_m'] == 1 and inventario['pocao_xp_g'] == 1
    print(f'{w}x{h}: Mini baús 2/3/4/7/8 e Equipe mostram valores certos, Nv25→27 com sobra preservada')
    p.close()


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
        for shape in ([args.shape] if args.shape else [(1577, 872), (740, 360)]):
            play(browser, base, shape, args.screenshots)
        browser.close()


if __name__ == '__main__':
    main()
