"""Ovo comum notifica no Refúgio e entra uma única vez no histórico."""
import os
from playwright.sync_api import expect, sync_playwright
from pathlib import Path
from urllib.parse import urlsplit
from mimetypes import guess_type

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://dioh-cpu.github.io/psyworld/"

def servir(route):
    if not route.request.url.startswith(BASE):
        return route.abort()
    path = ROOT / urlsplit(route.request.url).path.removeprefix("/psyworld/")
    if path.is_file():
        return route.fulfill(path=str(path), content_type=guess_type(path.name)[0] or "text/javascript")
    return route.fulfill(status=404, body="")


def check(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=width < 900)
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/*', servir)
    page.goto(BASE + 'confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1')
    gate = page.locator('#conta-gate')
    for selector in ('[data-acao=local]', '[data-ini=Gotalume]', '[data-acao=comecar-local]'):
        gate.locator(selector).click()
    page.evaluate("""() => {
      const s = regiao1.save();
      s.idle.exp.tut.trilha_interativa = 'concluido';
      document.body.classList.remove('cw-primeira-entrada');
      regiaoExp.abrir('descanso');
    }""")
    page.evaluate("""() => {
      const s = regiao1.save();
      s.idle.mochila.ovos.push({especie:'Cervomusgo', tier:2, origem:'caca'});
      regiao1.idleUI.abrirMochila('ovos');
    }""")
    page.locator('#btn-chocar-ovo').click()
    assert page.evaluate('regiao1.save().idle.incubadora.chocando.length') == 1
    page.locator('#modal-mochila [data-fechar=modal-mochila]').click()
    page.evaluate("""() => {
      const original = Date.now;
      Date.now = () => original() + 10*60_000 + 1000;
    }""")
    expect(page.locator('#nascimento-incubadora')).to_contain_text('Nasceu Cervomusgo')
    page.evaluate("regiao1.idleUI.abrirMochila('ovos')")
    expect(page.locator('.cw-nascimentos li')).to_have_count(1)
    page.reload()
    page.wait_for_function("!!window.regiao1?.idleUI")
    page.evaluate("regiao1.idleUI.abrirMochila('ovos')")
    expect(page.locator('.cw-nascimentos li')).to_have_count(1)
    assert page.evaluate("regiao1.save().idle.equipe.filter(m => m.especie==='Cervomusgo').length") == 1
    assert not errors, errors
    print(f'{width}×{height}: aviso no Refúgio; histórico e equipe sem duplicar após recarga')
    page.close()


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM'),
                                    args=['--no-sandbox', '--disable-webgl'])
        for size in [(568, 320), (1280, 720)]:
            check(browser, *size)
        browser.close()
