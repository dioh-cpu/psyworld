"""Ovos coloridos em Mochila, Incubadora e Espólios, com save descartável."""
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
    browser=p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(1577,872),(740,360)]:
        mobile=w<1000
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=mobile,reduced_motion='reduce' if mobile else 'no-preference')
        page.set_default_timeout(12000)
        page.route('**/*',servir)
        page.goto(BASE+'confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1')
        for x in ['[data-acao=local]','[data-ini=Gotalume]','[data-acao=comecar-local]']:
            page.locator('#conta-gate '+x).click()
        page.evaluate("""async () => {
            const s=window.regiao1.save();
            s.idle.exp.tut.trilha_interativa='concluido';
            document.body.classList.remove('cw-primeira-entrada');
            s.idle.mochila.ovos=[
             {especie:'Gotalume',tier:2,shiny:true,origem:'shiny-derrotado'},
             {especie:'Brasinha',tier:3,origem:'banner'},
             {especie:'Sementil',tier:2,origem:'reproducao',shiny:true}];
            const {incubarOvo}=await import('./regiao1-incubadora-regras.js');
            if(!incubarOvo(s,0,Date.now()).ok) throw Error('Teste não incubou ovo');
            window.regiao1.idleUI.abrirMochila('ovos');
        }""")
        ovos=page.locator('#mochila-ovos')
        expect(ovos.locator('[data-cw-ovo]')).to_have_count(2)
        page.locator('#btn-incubadora-ovos').click()
        expect(page.locator('#mochila-incubadora [data-cw-ovo=agua][data-cw-ovo-shiny]')).to_be_visible()
        page.locator('#btn-mochila-ovos').click()
        expect(ovos.locator('[data-cw-ovo=fogo][data-cw-ovo-shiny]')).to_have_count(0)
        normal=ovos.locator('[data-ovo-idx="0"]')
        expect(normal).to_contain_text('Fogo')
        shiny=ovos.locator('[data-ovo-idx="1"]')
        expect(shiny).to_contain_text('Planta · Brilhante')
        assert shiny.locator('[data-cw-ovo]').evaluate("el=>getComputedStyle(el,'::before').animationName")==('none' if mobile else 'cw-ovo-arco')
        shiny.click()
        expect(page.locator('#mochila-detalhe [data-cw-ovo=planta][data-cw-ovo-shiny]')).to_be_visible()
        page.evaluate("""async()=>{
           const {mostrarResultadoBatalha}=await import('./regiao1-resultado-ui.js');
           document.querySelector('#modal-mochila').classList.remove('aberto');
           mostrarResultadoBatalha({origem:'campanha-mini',venceu:true,premios:{ovos:4,ovoComum:'Sementil',ovoLuzTrevas:'Penumbrio',ovosBrilhantes:['Gotalume','Gotalume']}});
        }""")
        res=page.locator('#res-batalha-overlay')
        expect(res.locator('[data-cw-ovo]')).to_have_count(3)
        expect(res.locator('[data-cw-ovo=agua][data-cw-ovo-shiny]')).to_have_attribute('aria-label','Ovo Brilhante · Água')
        expect(res.locator('[data-cw-ovo=planta]')).to_have_attribute('aria-label','Ovo · Planta')
        expect(res.locator('[data-cw-ovo=trevas]')).to_have_attribute('aria-label','Ovo · Noturno')
        expect(res.locator('div.rb-loot-card').filter(has_text='Gotalume')).to_contain_text('×2')
        page.evaluate("""async()=>{
          const {revelarOvo}=await import('./regiao1-revelacao.js');
          revelarOvo({ovo:{nome:'Ovo do Passe',tier:5,especie:'Brasinha',shiny:true}});
        }""")
        palco=page.locator('.rv')
        expect(palco.locator('.rv-ovo [data-cw-ovo=fogo][data-cw-ovo-shiny]')).to_be_visible()
        expect(palco.locator('.rv-rotulo')).to_contain_text('T5 · Fogo · Brilhante')
        expect(palco.locator('.rv-ovo svg path')).to_have_count(4)
        palco.locator('[data-fim]').click()
        expect(palco).to_have_count(0)
        print(w,h,'incubadora, banner, reprodução, detalhe, espólios agrupados e motion',flush=True)
        page.close()
