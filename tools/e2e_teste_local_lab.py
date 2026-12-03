"""Playwright do fluxo da Lab em Chromium descartável. Reproduz o Pages estático sem contas; não usa a conta real."""
import os
from pathlib import Path
from mimetypes import guess_type
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[1]
LAB = 'https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0'
SAVE = 'psyworld_regiao1_save_v1'


def servir(route):
    url = urlsplit(route.request.url)
    if url.hostname != 'dioh-cpu.github.io':
        return route.abort()
    if not url.path.startswith('/psyworld/'):
        return route.fulfill(status=404, body='')
    f = REPO / url.path[len('/psyworld/'):]
    # Simula módulos antigos persistindo em cache nas URLs sem versão.
    if f.name in {'regiao1.js', 'regiao1-conta.js'} and not parse_qs(url.query).get('v'):
        return route.fulfill(body='throw new Error("módulo antigo em cache")', content_type='text/javascript')
    return (route.fulfill(path=str(f), content_type=guess_type(f.name)[0] or 'text/javascript')
            if f.is_file() else route.fulfill(status=404, body=''))


def escolher(gate, inicial):
    gate.locator('[data-acao=local]').click()
    semente = gate.locator('[data-ini=Sementil]')
    assert semente.locator('video').count() == 0
    assert semente.locator('img.sp').get_attribute('src').endswith('/sementil/perfil-esquerdo.webp')
    assert gate.locator('[data-ini=Brasinha] video').count() == 1
    assert gate.locator('[data-ini=Gotalume] video').count() == 1
    gate.locator(f'[data-ini={inicial}]').click()
    gate.locator('[data-acao=comecar-local]').click()
    gate.wait_for(state='hidden')


def sair(pagina):
    pagina.evaluate("window.regiao1.save().idle.exp.tut.trilha_interativa='concluido';document.body.classList.remove('cw-primeira-entrada')")
    pagina.locator('#modal-exp[data-tela=descanso] [data-desc-pop=atalhos]').click()
    pagina.locator('#modal-exp [data-desc-ir=config]').click()
    pagina.locator('#btn-sair-conta').click()
    pagina.locator('#modal-config').wait_for(state='hidden')
    pagina.locator('#conta-gate.vis').wait_for()
    assert pagina.evaluate("sessionStorage.getItem('cw-gate-ok')") is None


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CW_QA_CHROMIUM') or None,
                                 args=['--no-sandbox', '--disable-dev-shm-usage'])
    for w, h in [(740, 360), (1280, 720)]:
        pagina = browser.new_page(viewport={'width': w, 'height': h}, has_touch=w < 900)
        pagina.set_default_timeout(10000)
        erros=[]
        pagina.on('pageerror',lambda e: erros.append(str(e)))
        pagina.route('**/*', servir)
        pagina.goto(LAB)
        gate = pagina.locator('#conta-gate')
        escolher(gate, 'Brasinha')
        sair(pagina)
        gate.get_by_role('button', name='Continuar jogo').wait_for()
        gate.get_by_role('button', name='Nova partida de teste').click()
        pagina.wait_for_url('**/*testeLocal=1*')
        assert parse_qs(urlsplit(pagina.url).query)['mapa'] == ['C0']
        principal = pagina.evaluate('(k) => localStorage.getItem(k)', SAVE)
        assert 'Brasinha' in principal
        assert pagina.evaluate('window.regiao1.save().conta?.inicial ?? null') is None
        escolher(gate, 'Gotalume')
        pagina.reload()
        gate.wait_for(state='hidden')
        assert pagina.evaluate('window.regiao1.save().conta.inicial') == 'Gotalume'
        assert pagina.evaluate('(k) => localStorage.getItem(k)', SAVE) == principal
        sair(pagina)
        gate.get_by_role('button', name='Voltar à partida principal').click()
        pagina.wait_for_url(LAB)
        assert pagina.evaluate('window.regiao1.save().conta.inicial') == 'Brasinha'
        assert pagina.evaluate('(k) => localStorage.getItem(k)', SAVE) == principal
        gate.get_by_role('button', name='Nova partida de teste').click()
        pagina.wait_for_url('**/*testeLocal=1*')
        principal = pagina.evaluate('(k) => localStorage.getItem(k)', SAVE)
        escolher(gate, 'Sementil')
        assert pagina.evaluate('window.regiao1.save().conta.inicial') == 'Sementil'
        semente = pagina.locator('#modal-exp .ref-onirico').filter(has=pagina.get_by_alt_text('Sementil'))
        semente.wait_for()
        assert semente.locator('video').count() == 0
        semente.locator('img.ref-sprite').evaluate("async (el) => { await el.decode(); if (!el.naturalWidth) throw new Error('arte do Sementil ausente'); }")
        assert semente.locator('img.ref-sprite').evaluate('(el) => getComputedStyle(el).animationName') == 'none'
        pagina.evaluate("window.regiaoExp.abrir('equipe')")
        palco=pagina.locator('.eq-sheet-art img[alt=Sementil]')
        assert palco.get_attribute('src').endswith('/sementil/perfil-esquerdo.webp')
        assert palco.get_attribute('data-ref-espelhar') == '1'
        for retrato in (pagina.locator('.eq-sheet-art img[alt=Sementil]'),
                        pagina.locator('button[aria-label="Selecionar Sementil"] .eq-retrato img')):
            retrato.evaluate("async (el) => { await el.decode(); if (!el.naturalWidth) throw new Error('retrato sem arte'); }")
        assert pagina.evaluate('(k) => localStorage.getItem(k)', SAVE) == principal
        assert not erros, erros
        print(w, h, 'Sair, teste do zero, reload, volta à principal e novo teste sem tocar no principal', flush=True)
        pagina.close()
