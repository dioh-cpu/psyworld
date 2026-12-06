"""Altar pelo inventário: Luz e Trevas antes do C8, com moedas de teste."""
import os

from playwright.sync_api import expect, sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, w, h):
    page = browser.new_page(viewport={'width': w, 'height': h}, has_touch=w < 900)
    page.set_default_timeout(8000)
    page.route('https://**/*', lambda route: route.abort())
    page.goto(base + '/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1', wait_until='domcontentloaded')
    for seletor in ('[data-acao=local]', '[data-ini=Brasinha]', '[data-acao=comecar-local]'):
        page.locator('#conta-gate ' + seletor).click()
    page.locator('#modal-exp [data-refugio]').wait_for()
    page.evaluate("""() => {
      const s = window.regiao1.save();
      s.idle.exp.tut.trilha_interativa = 'concluido';
      s.idle.calaboucos.moedas = 2000;
      document.body.classList.remove('cw-primeira-entrada');
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
    }""")
    page.locator('#modal-exp [data-desc-ir=reliquias]').click()
    page.locator('#modal-exp [data-rel-invocar-abrir]').click()
    dlg = page.locator('dialog[data-rel-invocacao]')
    dlg.locator('[data-rel-invocar-aba=moedas]').click()
    escolher = dlg.locator('[data-rel-invocar-local]')
    for cid in ('templo-alvorecer', 'cripta-velada'):
        escolher.select_option(cid)
        dlg.locator(f'[data-cal-invocar^="{cid}:"]').first.click()
        expect(dlg.get_by_role('status')).to_contain_text('Enviada à bolsa')
        dlg.locator('[data-cal-fechar-invocacao]').click()
    assert page.evaluate('window.regiao1.save().idle.calaboucos.moedas') == 0
    expect(dlg.locator('[data-cal-invocar]').first).to_be_disabled()
    assert page.evaluate("""() => {
      const idle=window.regiao1.save().idle;
      return !idle.campanhaMini.capitulosConcluidos[8] &&
        idle.reliquias.bolsa.filter(r=>r.fonte?.startsWith('cal-invocacao:')).length === 2;
    }""")
    print(f'{w}x{h}: dois sorteios independentes de capítulo, saldo e bolsa corretos', flush=True)
    page.close()


if __name__ == '__main__':
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM') or None, args=['--no-sandbox'])
            for w,h in [(568, 320), (1280, 720)]:
                verificar(browser, base, w, h)
    finally:
        server.shutdown()
