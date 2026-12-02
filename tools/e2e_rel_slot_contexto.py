"""Refúgio → Equipe → slot manual e Auto equipar em desktop e celular."""
import mimetypes, os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
overlays = [ROOT] + [Path(p) for p in os.getenv('CW_ASSET_ROOTS','').split(':') if p]
with sync_playwright() as p:
    kw = {'executable_path':os.environ['PLAYWRIGHT_CHROMIUM_EXECUTABLE']} if os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE') else {}
    b=p.chromium.launch(**kw,args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in ((1280,720),(740,360),(667,320)):
        pg=b.new_page(viewport={'width':w,'height':h},is_mobile=w<900,has_touch=w<900)
        pg.set_default_timeout(10000)
        erros=[]
        pg.on('pageerror',lambda e: erros.append(str(e)))
        def serve(route):
            rel=urlsplit(route.request.url).path.lstrip('/')
            for root in overlays:
                f=root/rel
                if f.is_file():
                    route.fulfill(path=str(f),content_type=mimetypes.guess_type(str(f))[0])
                    return
            route.fulfill(status=404,body='')
        pg.route('**/*',serve)
        pg.goto('http://localhost:7247/confusion/web/teste-quarteirao/regiao1.html?mapa=C0',wait_until='domcontentloaded')
        for s in ('[data-acao=local]', '[data-ini=Brasinha]', '[data-acao=comecar-local]'):
            pg.locator('#conta-gate '+s+':visible').first.click()
        pg.locator('#modal-exp.aberto [data-refugio="1"]').first.wait_for()
        ids=pg.evaluate("""async()=>{
          const s=window.regiao1.save(); s.idle.exp.tut.trilha_interativa='concluido';
          const {concederReliquia}=await import('./regiao1-reliquias-regras.js');
          const add=(elemento,parte,raridade)=>concederReliquia(s,{elemento,parte,raridade,rng:()=>0.37}).reliquia.id;
          const agua=add('agua','coroa','comum'), fogo=add('fogo','coroa','rara'), anel=add('fogo','anel','incomum');
          s.idle.equipe.push({uid:'segundo',especie:'Gotalume',nivel:1,estrelas:1,tier:4});
          window.regiaoExp.abrir('descanso');
          return {uid:s.idle.equipe[0].uid,agua,fogo,anel};
        }""")
        pg.evaluate("window.regiaoExp.abrir('equipe')")
        eq=pg.locator('#modal-exp[data-tela=equipe]')
        def slot(parte):return eq.locator(f'[data-eq-reliquias-parte={parte}]').first
        auto=eq.locator('[data-eq-auto-equipar]')
        auto.wait_for()
        a,c=auto.bounding_box(),slot('coroa').bounding_box()
        assert abs(a['y']+a['height']/2-c['y']-c['height']/2)<5,(a,c)
        auto.click()
        guard=pg.evaluate('(uid)=>window.regiao1.save().idle.reliquias.equipadas[uid]',ids['uid'])
        assert guard.get('coroa')==ids['fogo'] and guard.get('anel')==ids['anel'],guard
        slot('coroa').click()
        rel=pg.locator('.rel-escolha-equipe')
        rel.wait_for()
        assert rel.locator('[data-rel-uid-card]').count()==1
        assert rel.locator('[data-rel-uid-card]').get_attribute('data-rel-uid-card')==ids['uid']
        assert rel.locator('.rel-alvo-kit summary').count()==3
        assert rel.locator('select[data-rel-alvo]').count()==0
        assert rel.locator('[data-rel-item]').count()==1
        assert rel.locator(f'[data-rel-item="{ids["fogo"]}"]').count()==1
        rel.locator('[data-rel-fel=agua]').click()
        o=rel.locator(f'[data-rel-item="{ids["agua"]}"]')
        assert o.locator('[data-rel-eq]').is_disabled()
        rel.locator('[data-rel-fel=fogo]').click()
        rel.locator('[data-rel-frar=comum]').click()
        assert rel.locator('[data-rel-item]').count()==0
        rel.locator('[data-rel-frar=""]').click()
        rel.locator('.rel-picker [data-rel-fparte=anel]').click()
        assert rel.locator(f'[data-rel-item="{ids["anel"]}"]').count()==1
        assert rel.evaluate("el=>el.scrollWidth<=el.clientWidth+3")
        if os.getenv('CW_SHOTS'):
            pg.screenshot(path=str(Path(os.environ['CW_SHOTS'])/f'Reliquias-{w}.png'))
        rel.locator('[data-rel-voltar-equipe]').click()
        assert slot('anel').is_visible()
        assert eq.locator('[data-eq-auto-equipar]').get_attribute('data-rel-rec')==ids['uid']
        pg.locator('.btn-voltar-refugio:visible').first.click()
        pg.locator('[data-desc-ir=reliquias]:visible').first.click()
        assert pg.locator('.rel-escolha-equipe').count()==0
        assert pg.locator('select[data-rel-alvo]').count()==1
        assert not erros,erros
        print(f'{w}×{h}: Auto equipar na linha do slot; filtros, bloqueio incompatível, alvo e retorno confirmados.',flush=True)
        pg.close()
    b.close()
