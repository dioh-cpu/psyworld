"""Reinício de teste no host/path da Lab, sem rede nem contas reais."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from mimetypes import guess_type
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
HOST='https://dioh-cpu.github.io/psyworld/'
URL=HOST+'confusion/web/teste-quarteirao/regiao1.html?mapa=C0'
SAVE='psyworld_regiao1_save_v1'
TESTE='cw-partida-teste-local'

def servir(route):
    if not route.request.url.startswith(HOST):
        return route.abort()
    rel=urlsplit(route.request.url).path.removeprefix('/psyworld/')
    path=ROOT/rel
    if path.is_file():
        return route.fulfill(path=str(path),content_type=guess_type(path.name)[0] or 'text/javascript')
    return route.fulfill(status=404,body='')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CW_QA_CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(1280,720),(740,360)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=w<1000)
        page.route('**/*',servir)
        page.goto(URL)
        gate=page.locator('#conta-gate')

        def entrada(nome):
            gate.locator('[data-acao=local]').click()
            gate.locator(f'[data-ini="{nome}"]').click()
            gate.locator('[data-acao=comecar-local]').click()
            page.locator('#modal-exp.aberto [data-refugio]').wait_for()

        def abrir_gate_por_configuracoes():
            page.evaluate("""() => {
                window.regiao1.save().idle.exp.tut.trilha_interativa='concluido';
                document.body.classList.remove('cw-primeira-entrada');
            }""")
            page.locator('#modal-exp [data-desc-pop="atalhos"]').click()
            page.locator('#modal-exp [data-desc-ir="config"]').click()
            page.locator('#btn-sair-conta').click()
            expect(gate).to_be_visible()

        entrada('Brasinha')
        abrir_gate_por_configuracoes()
        gate.get_by_role('button',name='Nova partida de teste').click()
        page.wait_for_url('**testeLocal=1')
        expect(gate.locator('[data-acao=local]')).to_have_text('Escolher inicial')
        principal_before=page.evaluate("k => ['', '.backup', '.corrompido'].map(s => localStorage.getItem(k+s))",SAVE)
        assert principal_before[0]
        entrada('Gotalume')
        page.evaluate("""k => {
            sessionStorage.setItem('outro-dado-da-aba','preservar');
            sessionStorage.setItem(k+'.backup',sessionStorage.getItem(k));
            sessionStorage.setItem(k+'.corrompido','fixture de teste');
            window.regiao1.save().idle.equipe[0].nivel=85;
            window.regiao1.salvar();
        }""",TESTE)
        # Test with a live page: it must autosave on pagehide, as it does on Lab.
        page.wait_for_timeout(800)
        abrir_gate_por_configuracoes()
        with page.expect_navigation(wait_until='domcontentloaded'):
            gate.get_by_role('button',name='Recomeçar este teste do zero').click()
        expect(gate.locator('[data-acao=local]')).to_have_text('Escolher inicial')
        assert page.evaluate("k=>['.backup','.corrompido'].every(s=>sessionStorage.getItem(k+s)===null)",TESTE)
        assert page.evaluate("k=>['','.backup','.corrompido'].map(s=>localStorage.getItem(k+s))",SAVE)==principal_before
        assert page.evaluate("sessionStorage.getItem('outro-dado-da-aba')")=='preservar'
        assert urlsplit(page.url).path==urlsplit(URL).path and 'testeLocal=1' in page.url
        entrada('Sementil')
        assert page.evaluate("window.regiao1.save().idle.equipe.map(x=>x.especie)") == ['Sementil']
        page.reload()
        expect(page.locator('#modal-exp.aberto [data-refugio]')).to_be_visible()
        assert page.evaluate("window.regiao1.save().idle.equipe.map(x=>x.especie)") == ['Sementil']
        abrir_gate_por_configuracoes()
        gate.get_by_role('button',name='Voltar à partida principal').click()
        page.wait_for_url(URL)
        expect(gate.locator('[data-acao=local]')).to_have_text('Continuar jogo')
        assert page.evaluate("window.regiao1.save().idle.equipe[0].especie")=='Brasinha'
        print(w,h,'reinício pela tela inicial, seleção nova, reload e partida principal intacta',flush=True)
        page.close()
