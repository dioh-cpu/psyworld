"""Compra e uso de tickets da Mini em navegador isolado, inclusive após reload."""
import os
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = 'https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1'


def servir(route):
    url = urlsplit(route.request.url)
    if url.hostname != 'dioh-cpu.github.io' or route.request.resource_type in ('image', 'media', 'font'):
        return route.abort()
    caminho = ROOT / url.path.removeprefix('/psyworld/')
    if caminho.is_file():
        return route.fulfill(path=str(caminho), content_type=guess_type(caminho.name)[0] or 'text/javascript')
    return route.fulfill(status=404, body='')


def verificar(browser, largura, altura):
    page = browser.new_page(viewport={'width': largura, 'height': altura}, has_touch=largura < 900)
    page.set_default_timeout(8000)
    page.route('**/*', servir)
    page.goto(URL, wait_until='domcontentloaded')
    for seletor in ('[data-acao=local]', '[data-ini=Brasinha]', '[data-acao=comecar-local]'):
        page.locator('#conta-gate ' + seletor).click()
    page.locator('[data-refugio]').wait_for()
    page.evaluate("""() => {
      const s = window.regiao1.save();
      s.idle.exp.tut.trilha_interativa = 'concluido';
      document.body.classList.remove('cw-primeira-entrada');
      s.idle.campanhaMini.fases['1-1'] = { vencida:true, estrelas:3, concluidas:1 };
      s.idle.campanhaMini.primeiraVitoriaPagas['1-1'] = true;
      s.recompensas.diamantes = 413;
      window.regiao1.salvar();
      window.regiaoCampanhaMini.abrir(1, { faseId: '1-1' });
    }""")
    def saldo():
        return page.evaluate("""() => {
          const s = window.regiao1.save();
          return [s.recompensas.diamantes, s.idle.campanhaMini.ticketsBatalhaRapida || 0];
        }""")
    painel = page.locator('#modal-campanha-mini')
    rapida = painel.locator('[data-cm-rapida="1-1"]')
    expect(rapida).to_have_text('Comprar tickets')
    rapida.click()
    dialogo = page.get_by_role('dialog', name='Tickets de Batalha Rápida')
    qtd = dialogo.get_by_label('Quantidade')
    for n in (21, 20, 1):
        qtd.fill(str(n))
        dialogo.locator('button[type=submit]').click()
    expect(dialogo.get_by_role('status')).to_have_text('Diamantes insuficientes.')
    assert saldo() == [3, 41]
    dialogo.get_by_role('button', name='Voltar').click()
    expect(rapida).to_contain_text('(41)')
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('() => Boolean(window.regiaoCampanhaMini && window.regiao1?.save()?.idle?.campanhaMini?.ticketsBatalhaRapida)')
    page.locator('#modal-exp [data-desc-ir=campanhaMini]').click()
    painel.locator('[data-cm-fase="1-1"]').click()
    expect(rapida).to_contain_text('(41)')
    rapida.click()
    expect(page.locator('#res-batalha-overlay h3')).to_have_text('Batalha rápida concluída')
    assert saldo() == [3, 40]
    assert page.evaluate("window.regiao1.save().idle.campanhaMini.fases['1-1'].estrelas") == 3
    print(f'{largura}×{altura}: dois lotes, saldo insuficiente, reload e uso de 1 ticket', flush=True)
    page.close()


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CW_QA_CHROMIUM') or None, args=['--no-sandbox'])
        for w, h in [(568, 320), (844, 390), (1280, 720)]:
            verificar(browser, w, h)
