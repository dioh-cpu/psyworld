"""Confirma o recibo ao resgatar somente a trilha Premium do Passe."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from mimetypes import guess_type
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
BASE='https://dioh-cpu.github.io/psyworld/'
def servir(route):
    if not route.request.url.startswith(BASE):
        return route.abort()
    rel=urlsplit(route.request.url).path.removeprefix('/psyworld/')
    path=ROOT/rel
    tipo=guess_type(rel)[0] or 'text/javascript'
    if path.is_file():
        return route.fulfill(path=str(path),content_type=tipo)
    return route.fulfill(status=404,body='')

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM') or None,
                                args=['--no-sandbox', '--disable-dev-shm-usage'])
    for w, h in [(1280, 720), (740, 360)]:
        page = browser.new_page(viewport={'width': w, 'height': h}, has_touch=w < 900)
        page.route('**/*', servir)
        page.goto(BASE + 'confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1')
        gate = page.locator('#conta-gate')
        for x in ['[data-acao=local]', '[data-ini=Gotalume]', '[data-acao=comecar-local]']:
            gate.locator(x).click()
        page.evaluate("""async () => {
            const s = regiao1.save();
            const { passeDe } = await import('./regiao1-passe-regras.js');
            const p = passeDe(s);
            s.idle.exp.tut.trilha_interativa = 'concluido';
            document.body.classList.remove('cw-primeira-entrada');
            p.xp = 1000;
            s.recompensas.diamantes = 10_000;
            regiao1.salvar();
            regiao1.idleUI.abrirTemporada();
        }""")
        coletar = page.locator('#btn-passe-coletar')
        saldo = lambda: page.evaluate("regiao1.save().recompensas.diamantes")
        coletar.click()
        assert saldo() == 10_020
        page.locator('#btn-passe-premium').click()
        assert saldo() == 5_020
        coletar.click()
        assert saldo() == 5_060, "O prêmio deve realmente entrar"
        expect(page.locator('#aviso-saida')).to_contain_text('40 💎', timeout=1400)
        expect(page.locator('.rv-rapida').last).to_contain_text('40 💎', timeout=1200)
        coletar.click()
        assert saldo() == 5_060, "Um segundo clique nunca paga de novo"
        expect(page.locator('#aviso-saida')).to_contain_text('nenhum prêmio pendente')
        print(f'{w}x{h}: prêmio Premium puro aparece no aviso e não é pago duas vezes', flush=True)
        page.close()
