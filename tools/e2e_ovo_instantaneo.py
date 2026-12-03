"""Ovo de banner choca sem esperar vagas, mesmo atrás de um ovo comum."""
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
            s.idle.exp.tut.trilha_interativa = 'concluido';
            document.body.classList.remove('cw-primeira-entrada');
            s.idle.mochila.ovos = [
                ...Array.from({length: 5}, () => ({especie:'Cervomusgo', tier: 2, origem:'caca'})),
                {especie:'Brasinha', tier: 3, origem:'banner'}
            ];
            const {incubarOvo} = await import('./regiao1-incubadora-regras.js');
            for (let i = 0; i < 4; i++) if(!incubarOvo(s).ok) throw Error('Vaga inválida');
            regiao1.salvar();
            regiao1.idleUI.abrirMochila('ovos');
        }""")
        expect(page.locator('#btn-chocar-ovo')).to_be_disabled()
        ovos = page.locator('#mochila-ovos [data-ovo-idx]')
        expect(ovos).to_have_count(2)
        det = page.locator('#mochila-detalhe')
        ovos.first.click()
        expect(det.get_by_role('button', name='Chocar agora')).to_have_count(0)
        ovos.nth(1).click()
        chocar = det.get_by_role('button', name='Chocar agora')
        if w < 900:
            chocar.tap(timeout=4000)
        else:
            chocar.click(timeout=4000)
        expect(ovos).to_have_count(1)
        expect(ovos.first).to_contain_text('Cervomusgo')
        expect(page.locator('#btn-chocar-ovo')).to_be_disabled()
        assert page.evaluate("""() => {
            const idle = regiao1.save().idle;
            return idle.incubadora.chocando.length === 4 &&
                idle.incubadora.historico.filter(x=>x.especie==='Brasinha').length === 1 &&
                idle.equipe.filter(x=>x.especie==='Brasinha').length === 1;
        }""")
        print(f'{w}x{h}: apenas o ovo de banner chocou; 4 vagas e ovo comum preservados', flush=True)
        page.close()
