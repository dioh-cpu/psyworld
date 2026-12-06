"""A prévia de recompensas reflete relíquias equipadas e o espaço na bolsa."""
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
    page.locator('[data-desc-ir=calaboucos]').click()
    drops = page.locator('.cal-dg-premios div').filter(has_text='Peças de relíquia')
    expect(drops).to_contain_text('30%')
    for n, label in [(1, '36%'), (199, 'só resta 1 vaga'), (200, 'Bolsa cheia')]:
        page.evaluate("""n => {
          const s = regiao1.save();
          const uid = s.idle.equipe[0].uid;
          const r = s.idle.reliquias;
          r.bolsa = Array.from({length:n}, (_, i) => ({id:'qa-'+i, parte:'coroa'}));
          r.bolsa[0].secundarios = [{attr:'chance_drop', valor:.2}];
          r.equipadas[uid] = {coroa:'qa-0'};
          regiaoExp.abrir('descanso');
        }""", n)
        page.locator('[data-desc-ir=calaboucos]').click()
        expect(drops).to_contain_text(label)
        assert page.evaluate('regiao1.save().idle.reliquias.bolsa.length') == n
    expect(drops).not_to_contain_text('garantida')
    assert not errors, errors
    print(f'{width}×{height}: chance base, bônus da formação e 1/0 vagas na bolsa')
    page.close()


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM'),
                                    args=['--no-sandbox', '--disable-webgl'])
        for size in [(568, 320), (1280, 720)]:
            check(browser, *size)
        browser.close()
