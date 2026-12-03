"""Revelação com lotes já dados: nenhuma compra/sorteio e nenhuma rede."""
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
    if rel.endswith('revelacao-qa.html'):
        return route.fulfill(content_type='text/html',body='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><main></main>')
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
        page.route('**/*',servir)
        page.add_init_script("""(() => {
            window.__tons = [];
            const original = AudioParam.prototype.setValueAtTime;
            AudioParam.prototype.setValueAtTime = function(v,t) { if ([880,1174.66,1567.98].includes(v)) window.__tons.push(v); return original.call(this,v,t); };
            localStorage.setItem('cw-brilhante-previa','1');
        })()""")
        page.goto(BASE+'confusion/web/teste-quarteirao/revelacao-qa.html')
        page.evaluate("""async (mobile) => {
          const {revelarInvocacao}=await import('./regiao1-revelacao.js');
          localStorage.setItem('cw_fx_volume',mobile?'0':'0.6');
          window.qaCartas=[
            { especie:'Gotalume', tier:2, estrelas:1, shiny:false },
            { especie:'Melifalcão', tier:3, nivel:12, estrelas:2, shiny:true },
            { especie:'Fanalino', tier:2, shiny:true },
          ];
          window.qaRevelados=[];
          window.qaFeito=revelarInvocacao({edicao:mobile?'halloween':'padrao',cartas:qaCartas,aoRevelar:i=>qaRevelados.push(i)});
          return true;
        }""",mobile)
        palco=page.locator('.rv')
        cartas=palco.locator('.rv-carta')
        aviso=palco.locator('.rv-aviso-brilhante')
        expect(aviso).to_be_hidden()
        expect(palco.locator('[data-cw-moldura-shiny]')).to_have_count(0)
        cartas.nth(0).click()
        expect(cartas.nth(0)).to_have_class('rv-carta t2 aberta')
        expect(aviso).to_be_hidden()
        cartas.nth(1).click()
        expect(aviso).to_have_text('✨ Onírico Brilhante revelado!')
        expect(cartas.nth(1).locator('.rv-tier')).to_have_text('Nv. 12 · ★★')
        expect(cartas.nth(1).locator('.rv-nome')).to_have_text('✨ Melifalcão · Shiny')
        o=cartas.nth(1).evaluate("""el=>{const c=getComputedStyle(el,'::after');return [c.pointerEvents,c.inset,c.maskComposite,c.animationName]}""")
        assert o==['none','-3px','exclude, exclude','none' if mobile else 'cw-moldura-shiny-volta'],o
        palco.locator('[data-pular]').click()
        expect(palco.locator('[data-cw-moldura-shiny]')).to_have_count(2)
        assert page.evaluate('qaRevelados')==[0,1,2]
        assert page.evaluate('__tons')==([] if mobile else [880,1174.66,1567.98])
        palco.locator('[data-fim]').click()
        expect(palco).to_have_count(0)
        page.evaluate("""async()=>{const {revelarInvocacao}=await import('./regiao1-revelacao.js'); revelarInvocacao({cartas:qaCartas,revelados:[true,true,true]});}""")
        expect(aviso).to_be_hidden()
        expect(palco.locator('[data-cw-moldura-shiny]')).to_have_count(2)
        palco.locator('[data-fim]').click()
        page.evaluate("""async()=>{const {revelarOvo}=await import('./regiao1-revelacao.js'); revelarOvo({ovo:{nome:'Ovo de Shiny',tier:2,shiny:true}});}""")
        expect(aviso).to_have_text('✨ Ovo Brilhante revelado!')
        expect(palco.locator('[data-cw-moldura-shiny]')).to_have_count(0)
        palco.locator('[data-fim]').click()
        page.evaluate("""async()=>{const {renderResultadoPermanente}=await import('./regiao1-invocacao-resultado-ui.js');
           document.querySelector('main').innerHTML=renderResultadoPermanente({lote:qaCartas.map((c,i)=>({...c,uid:'u'+i})),arteCarta:()=>'',arteIndividuo:()=>''});
        }""")
        expect(page.locator('.inv-lote [data-cw-moldura-shiny]')).to_have_count(2)
        expect(page.locator('[data-inv-resultado-uid=u0] [data-cw-moldura-shiny]')).to_have_count(0)
        print(w,h,'lote misto, alerta único, aro externo, áudio mute/redução, ovo distinto e Continuar',flush=True)
        page.close()
