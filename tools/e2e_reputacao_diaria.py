"""Diárias fixas pela entrada real de Missões, com navegador e save descartáveis."""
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


def verificar(browser, w, h):
    page = browser.new_page(viewport={'width': w, 'height': h}, has_touch=w < 900)
    page.set_default_timeout(8000)
    erros = []
    page.on('pageerror', lambda e: erros.append(str(e)))
    page.route('**/*', servir)
    page.goto(URL, wait_until='domcontentloaded')
    for sel in ('[data-acao=local]', '[data-ini=Brasinha]', '[data-acao=comecar-local]'):
        page.locator('#conta-gate ' + sel).click()
    page.locator('#modal-exp [data-refugio]').wait_for()
    page.evaluate("""() => {
      const s = window.regiao1.save();
      s.idle.exp.tut.trilha_interativa = 'concluido';
      document.body.classList.remove('cw-primeira-entrada');
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
    }""")
    def diarias():
        page.locator('#modal-exp [data-ref-guia-missoes]').click()
        page.locator('#modal-exp [data-desc-missoes="0"]').click()
        page.locator('#modal-exp [data-mis-abrir="diarias"]').click()
    diarias()
    painel = page.locator('#temp-diarias')
    expect(painel.locator('progress')).to_have_attribute('value', '0')
    expect(painel.locator('.card-row')).to_have_count(8)
    expect(painel.get_by_role('button', name='Trocar')).to_have_count(0)
    painel.get_by_role('button', name='Abrir Login').click()
    page.locator('#btn-login-7d-coletar').click()
    page.locator('#btn-login-7d-voltar').click()
    expect(painel.locator('progress')).to_have_attribute('value', '20')
    antes = page.evaluate('window.regiao1.save().recompensas.gold')
    painel.locator('[data-marco-diario="20"]').click()
    expect(painel.locator('[data-marco-diario="20"]')).to_be_disabled()
    assert page.evaluate('window.regiao1.save().recompensas.gold') == antes + 144
    page.reload(wait_until='domcontentloaded')
    page.locator('#modal-exp [data-refugio]').wait_for()
    diarias()
    expect(painel.locator('progress')).to_have_attribute('value', '20')
    expect(painel.locator('[data-marco-diario="20"]')).to_be_disabled()
    expect(painel.locator('[data-marco-diario="20"]')).to_have_attribute('aria-label', 'Resgatado marco diário de 20 pontos')
    assert not erros, erros
    print(f'{w}x{h}: Missões, Login real, +20 pontos, marco único persistido', flush=True)
    page.close()


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM') or None, args=['--no-sandbox'])
        for w,h in [(568, 320), (844, 390), (1280, 720)]:
            verificar(browser, w, h)
