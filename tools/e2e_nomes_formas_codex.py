"""Códex e invocação: formas nomeadas sem mudar a coleção ou o pool."""
from mimetypes import guess_type
from pathlib import Path
import os
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://dioh-cpu.github.io/psyworld/'
def servir(route):
    if not route.request.url.startswith(BASE):
        return route.abort()
    f = ROOT / urlsplit(route.request.url).path.removeprefix('/psyworld/')
    if f.is_file():
        return route.fulfill(path=str(f), content_type=guess_type(f.name)[0] or 'text/javascript')
    return route.fulfill(status=404, body='')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM'), args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(1577,872),(740,360)]:
        pg = b.new_page(viewport={'width':w,'height':h}, has_touch=w<1000, reduced_motion='reduce')
        pg.route('**/*', servir)
        pg.goto(BASE + 'confusion/web/teste-quarteirao/regiao1.html?mapa=C0')
        for x in ['[data-acao="local"]','[data-ini="Gotalume"]','[data-acao="comecar-local"]']:
            pg.locator('#conta-gate '+x).first.click(timeout=8000)
        pg.locator('#modal-exp.aberto [data-refugio]').wait_for()
        pg.evaluate("""() => {
          const s=window.regiao1.save();
          s.idle.exp.tut.trilha_interativa='concluido';document.body.classList.remove('cw-primeira-entrada');
          for(const [especie,tier,formaFase] of [['Melifalcão',4,2],['Trovoresta',3,3]]) {
            s.idle.equipe.push({especie,tier,formaFase,uid:'qa'+s.idle.equipe.length,nivel:99,estrelas:25});
          }
          window.regiaoExp.abrir('descanso');
        }""")
        antes=pg.evaluate("JSON.stringify(window.regiao1.save().idle.equipe)")
        pg.locator('#modal-exp [data-desc-ir=codex]').click()
        mod=pg.locator('#modal-codex.aberto')
        search=mod.get_by_role('searchbox',name='Buscar Onírico')
        def ficha(nome):
            search.fill(nome)
            card=mod.locator(f'[data-cx-nome="{nome}"]')
            card.get_by_text('Ficha do Códex',exact=True).click()
            return card,card.locator('.cx-stats')
        gry,stats=ficha('Meligrifo')
        expect(gry).to_have_attribute('data-cx-estado','obtido')
        expect(gry.locator('.cx-arte img')).to_have_attribute('src','../../../assets/confusion/interface/estrategia/reinos/02/oniricos/melifalcao/02.png')
        expect(stats).to_contain_text('T4 da coleção')
        gry3,stats3=ficha('Meligrifão')
        expect(gry3).to_have_attribute('data-cx-estado','desconhecido')
        expect(stats3).to_contain_text('Referência T1')
        # Formas de Halloween também viram cartões próprios, sem menu suspenso.
        ab3,_=ficha('Abobralto')
        expect(ab3.locator('.cx-arte img')).to_have_attribute('src','../../../assets/confusion/interface/eventos/halloween/oniricos/abobrisco/03.png')
        expect(ab3.locator('[data-cx-forma-select]')).to_have_count(0)
        assert pg.evaluate("JSON.stringify(window.regiao1.save().idle.equipe)")==antes
        invocacao=pg.evaluate("""async () => {
          const {renderResultadoPermanente}=await import('./regiao1-invocacao-resultado-ui.js');
          const {poolBanner}=await import('./regiao1-exp-regras.js');
          const s=window.regiao1.save(), m=s.idle.equipe.find(m=>m.especie==='Melifalcão');
          const html=renderResultadoPermanente({save:s,lote:[m],arteCarta:()=>'',arteIndividuo:()=>''});
          return [html.includes('Meligrifo'), html.includes('melifalcao/02.png'), poolBanner().filter(m=>m.especie==='Melifalcão').length];
        }""")
        assert invocacao==[True,True,1],invocacao
        print(w,h,'cartões separados, posse por forma, Halloween preservado e resultado usa o nome/arte da entrega',flush=True)
        pg.close()
    b.close()
