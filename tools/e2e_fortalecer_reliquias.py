"""A Forja da Mini avança com cinco fortalezas usando ouro, sem pó."""
import mimetypes
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://dioh-cpu.github.io/psyworld/"


def servir(route):
    if not route.request.url.startswith(BASE):
        return route.abort()
    arquivo = ROOT / urlsplit(route.request.url).path.removeprefix('/psyworld/')
    if arquivo.is_file():
        return route.fulfill(path=str(arquivo), content_type=mimetypes.guess_type(arquivo.name)[0])
    return route.fulfill(status=404, body='')


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CW_QA_CHROMIUM'), args=['--no-sandbox', '--disable-webgl'])
    for w, h in [(1280, 720), (740, 360)]:
        pg = b.new_page(viewport={'width': w, 'height': h}, has_touch=w < 900)
        pg.set_default_timeout(10000)
        pg.route('**/*', servir)
        pg.goto(BASE + 'confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1')
        for x in ['[data-acao=local]', '[data-ini=Sementil]', '[data-acao=comecar-local]']:
            pg.locator('#conta-gate '+x).click()
        dados = pg.evaluate("""async () => {
          const s=regiao1.save();
          s.idle.exp.tut.trilha_interativa='concluido';
          document.body.classList.remove('cw-primeira-entrada');
          s.recompensas.gold=5000;
          s.idle.campanhaMini.fases['1-1']={vencida:true,estrelas:1};
          const { concederReliquia, equiparReliquia, perfilCombateEquipamento }=await import('./regiao1-reliquias-regras.js');
          const rel=concederReliquia(s,{parte:'coroa',elemento:'planta',raridade:'comum'}).reliquia;
          const uid=s.idle.equipe[0].uid;
          equiparReliquia(s,uid,rel.id);
          window.qaRel=()=>perfilCombateEquipamento(s,uid,{ hp: 100, atk:100, def:100 }).vidaFlat;
          regiaoExp.abrir('descanso');
          return {id:rel.id,base:rel.principal.valor,hp:qaRel()};
        }""")
        pg.locator('[data-ref-guia-missoes]').click()
        pg.locator('[data-desc-missoes="1"]').click()
        mini = pg.locator('#modal-exp')
        mini.get_by_role('button', name='Forja de Relíquias', exact=False).first.click()
        mini.locator('[data-mis-par-iniciar]').click()
        expect(mini.locator('.mis-objetivo')).to_contain_text('0/5')
        mini.get_by_role('button', name='Abrir Relíquias para fortalecer', exact=True).click()
        reforco = mini.locator('[data-rel-ref-lote="'+dados['id']+'"][data-rel-ref-qtd="5"]')
        expect(reforco).to_be_visible()
        reforco.click()
        dlg = pg.locator('dialog[data-rel-ref-feedback]')
        expect(dlg.locator('progress')).to_have_attribute('value', '5')
        expect(dlg.locator('[role="status"]')).to_contain_text('+5')
        dlg.locator('[data-rel-ref-fechar]').click()
        v = pg.evaluate("""id => { const s=regiao1.save(), r=s.idle.reliquias; return { ouro:s.recompensas.gold,pó:r.poReforco,p:r.bolsa.find(x=>x.id===id).principal.valor,hp:qaRel() }; }""",dados['id'])
        assert v['ouro']==1947 and v['pó']==0 and abs(v['p']-dados['base']*1.1)<1e-7 and v['hp']>dados['hp'], v
        mini.locator('#exp-fechar').click()
        pg.locator("[data-ref-guia-missoes]").click()
        pg.locator('[data-desc-missoes="1"]').click()
        mini.get_by_role("button", name="Forja de Relíquias", exact=False).first.click()
        expect(mini.locator('.mis-objetivo')).to_contain_text('5/5')
        expect(mini.get_by_role('button', name='Validar objetivo')).to_be_enabled()
        print(w,h,'Forja 0/5 → 5/5; Ouro consumido, sem pó; atributo da peça equipado aumentou.',flush=True)
        pg.close()
    b.close()
