"""Travas de atributos secundários na Bolsa, com save local descartável."""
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
        rel_id=page.evaluate("""async ()=> {
            const s=window.regiao1.save();
            s.idle.exp.tut.trilha_interativa='concluido';
            document.body.classList.remove('cw-primeira-entrada');
            const {concederReliquia}=await import('./regiao1-reliquias-regras.js');
            const {reliquia:r}=concederReliquia(s,{raridade:'mitica',parte:'coroa',elemento:'agua'});
            (s.idle.calaboucos ||= {}).moedas=600;
            window.regiao1.salvar();
            window.regiaoExp.abrir('descanso');
            return r.id;
        }""")
        def bolsa():
            page.locator('#modal-exp [data-desc-ir=reliquias]').click()
            box=page.locator(f'[data-rel-travas-sec="{rel_id}"]')
            box.locator('summary').click()
            return box
        saldo='window.regiao1.save().idle.calaboucos.moedas'
        box=bolsa()
        expect(box.locator('[data-rel-trava-indice="0"]')).to_contain_text('150 moedas')
        box.locator('[data-rel-trava-indice="0"]').click()
        expect(box.locator('summary')).to_contain_text('1/10 protegidos')
        assert page.evaluate(saldo)==450
        expect(box.locator('[data-rel-trava-indice="1"]')).to_contain_text('390 moedas')
        box.locator('[data-rel-trava-indice="1"]').click()
        expect(box.locator('summary')).to_contain_text('2/10 protegidos')
        expect(box.locator('[data-rel-trava-indice="2"]')).to_be_disabled()
        assert page.evaluate(saldo)==60
        page.reload()
        page.locator('#modal-exp.aberto [data-refugio]').wait_for()
        box=bolsa()
        expect(box.locator('summary')).to_contain_text('2/10 protegidos')
        expect(box.locator('[data-rel-trava-indice="0"]')).to_contain_text('Grátis')
        box.locator('[data-rel-trava-indice="0"]').click()
        expect(box.locator('summary')).to_contain_text('1/10 protegidos')
        expect(box.locator('[data-rel-trava-indice="0"]')).to_contain_text('390 moedas')
        assert page.evaluate(saldo)==60
        print(w,h,'trava, preço progressivo, saldo insuficiente, persistência, destrava gratuita sem estorno',flush=True)
        page.close()
