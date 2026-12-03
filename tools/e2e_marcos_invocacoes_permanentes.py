"""Marcos de invocação Permanente, com save local descartável."""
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
    if path.is_file():
        return route.fulfill(path=str(path),content_type=guess_type(path.name)[0] or 'text/javascript')
    return route.fulfill(status=404,body='')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(1577,872),(740,360)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=w<1000)
        page.route('**/*',servir)
        page.goto(BASE+'confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1')
        for x in ['[data-acao=local]','[data-ini=Gotalume]','[data-acao=comecar-local]']:
            page.locator('#conta-gate '+x).click()
        page.evaluate("""() => {
            const s=window.regiao1.save();
            s.idle.exp.tut.trilha_interativa='concluido';
            s.idle.exp.pulls = 150;
            s.idle.exp.tickets = 3;
            (s.idle.hw ||= {}).total=250;
            document.body.classList.remove('cw-primeira-entrada');
            window.regiao1.salvar();
            window.regiaoExp.abrir('descanso');
        }""")
        def marcos():
            page.locator('#modal-exp [data-desc-pop=missoes]').click()
            page.locator('#modal-exp [data-desc-missoes="0"]').click()
            return page.locator('#modal-exp .mis-marcos')
        mod=marcos()
        card=mod.locator('.mis-marco').filter(has_text='Realize 150 invocações no Banner Permanente')
        expect(card).to_contain_text('+10 Tickets')
        expect(card).to_contain_text('2 marcos acumulados')
        mod.locator('[data-mis-coletar-tudo]').click()
        assert page.evaluate('window.regiao1.save().idle.exp.tickets')==13
        expect(mod.locator('.mis-marco').filter(has_text='Realize 200 invocações')).to_contain_text('150/200')
        page.reload()
        page.locator('#modal-exp.aberto [data-refugio]').wait_for()
        mod=marcos()
        assert page.evaluate('window.regiao1.save().idle.exp.tickets')==13
        expect(mod.locator('[data-mis-coletar="marco_invocacoes_permanentes_150"]')).to_have_count(0)
        print(w,h,'150 pulls acumulados → 10 Tickets; Coletar tudo, próximo marco 200 e reload sem duplicar',flush=True)
        page.close()
