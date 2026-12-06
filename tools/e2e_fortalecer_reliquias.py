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
    for w, h in [(568, 320), (740, 360), (1280, 720)]:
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
        expect(mini.locator('.mis-objetivo')).to_contain_text('0/5')
        mini.get_by_role('button', name='Abrir Relíquias para fortalecer', exact=True).click()
        mini.locator(f'[data-rel-melhorar="{dados["id"]}"][data-rel-melhorar-uid]').click()
        forja = pg.locator('#rel-fusao-dialog[open]')
        print(w, h, forja.locator('[data-rf-ref-lote]').evaluate_all('xs => xs.map(x => [x.getBoundingClientRect().top,x.getBoundingClientRect().bottom])'),flush=True)
        esquerda = forja.locator('.rf-stage').bounding_box()
        direita = forja.locator('.rf-vault').bounding_box()
        assert esquerda and direita and esquerda['x'] + esquerda['width'] <= direita['x'], 'A bancada e as opções devem ficar lado a lado em paisagem'
        reforco = forja.locator('[data-rf-ref-lote="5"]')
        expect(reforco).to_be_in_viewport(ratio=1)
        for lote in forja.locator('[data-rf-ref-lote]').all():
            expect(lote).to_be_in_viewport(ratio=1)
        reforco.click()
        dlg = pg.locator('dialog[data-rel-ref-feedback]')
        expect(dlg.locator('progress')).to_have_attribute('value', '5')
        expect(dlg.locator('[role="status"]')).to_contain_text('+5')
        dlg.locator('[data-rel-ref-fechar]').click()
        forja.locator('[data-rf-sair]').click()
        v = pg.evaluate("""id => { const s=regiao1.save(), r=s.idle.reliquias; return { ouro:s.recompensas.gold,pó:r.poReforco,p:r.bolsa.find(x=>x.id===id).principal.valor,hp:qaRel() }; }""",dados['id'])
        assert v['ouro']==1947 and v['pó']==0 and abs(v['p']-dados['base']*1.1)<1e-7 and v['hp']>dados['hp'], v
        mini.locator('#exp-fechar').click()
        pg.locator("[data-ref-guia-missoes]").click()
        pg.locator('[data-desc-missoes="1"]').click()
        mini.get_by_role("button", name="Forja de Relíquias", exact=False).first.click()
        premio = mini.locator('[data-mis-par-resgatar]')
        expect(premio).to_have_count(0)
        antes = pg.evaluate("regiao1.save().recompensas.diamantes")
        pg.evaluate("""async () => {
          const { xpTotal } = await import('./regiao1-progressao.js');
          Object.assign(regiao1.save().idle.equipe[0], {nivel:100, xp:xpTotal(100)});
        }""")
        mini.locator('[data-mis-par-lutar]').click()
        arena = pg.locator('#tela-batalha')
        auto = arena.locator('[data-auto]')
        if not auto.evaluate("e => e.classList.contains('on')"):
            auto.click()
        velocidade = arena.locator('[data-vel]')
        for _ in range(3):
            if '3' in velocidade.inner_text():
                break
            velocidade.click()
        resultado = pg.locator('#res-batalha-overlay')
        expect(resultado).to_contain_text('Prêmio pronto para resgatar', timeout=30000)
        assert pg.evaluate("regiao1.save().recompensas.diamantes") == antes
        resultado.locator('[data-rb-voltar]').click()
        premio.click()
        assert pg.evaluate("regiao1.save().recompensas.diamantes") == antes + 15
        expect(premio).to_have_count(0)
        pg.reload()
        pg.wait_for_function("window.regiao1?.save()?.idle?.reliquias?.bolsa?.length")
        assert pg.evaluate("regiao1.save().recompensas.diamantes") == antes + 15
        print(w,h,'Forja horizontal, +5 em ouro, atributo aumentou; vitória e prêmio único após recarga.',flush=True)
        pg.close()
    b.close()
