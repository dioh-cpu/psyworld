"""Regressão do ciclo Invocação → Equipe → Mini → Lutar em perfil descartável."""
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
        pg.set_default_timeout(7000)
        pg.goto(BASE + 'confusion/web/teste-quarteirao/regiao1.html?mapa=C0')
        for x in ['[data-acao="local"]','[data-ini="Gotalume"]','[data-acao="comecar-local"]']:
            pg.locator('#conta-gate '+x).first.click(timeout=8000)
        pg.locator('#modal-exp.aberto [data-refugio]').wait_for()
        pg.evaluate("""async () => {
          const s=window.regiao1.save();
          const {concluirFaseCampanhaMini}=await import('./regiao1-campanha-mini-regras.js');
          window.regiaoCampanhaMini.abrir(1);
          concluirFaseCampanhaMini(s,'1-1',{fim:'vitoria', aliados:[{hp:1,classe:'guerreiro',elemento:'agua'}]},{batalhaId:'qa-primeira-vitoria'});
          s.idle.exp.tut.trilha_interativa='invocacao_11';
          window.regiaoExp.abrir('oniricos',0,'campanhaMini');
        }""")
        antes=pg.evaluate("() => window.regiao1.save().idle.exp.pulls")
        pg.locator('[data-invocar-premio="11"]').click()
        pg.locator('.rv-topo [data-pular]').click()
        pg.locator('.rv-topo [data-fim]').click()
        eq=pg.locator('#modal-exp.aberto[data-tela=equipe]')
        expect(eq).to_be_visible()
        eq.locator('#exp-fechar').click()
        mini=pg.locator('#modal-campanha-mini.aberto')
        if not mini.is_visible():
            voltar=pg.locator('#modal-exp.aberto[data-tela=oniricos] [data-desc-ir=descanso]')
            if voltar.is_visible():
                voltar.click()
            pg.locator('#modal-exp [data-desc-ir=campanhaMini]').click()
        if mini.locator('[data-cm-cap="1"]').is_visible():
            mini.locator('[data-cm-cap="1"]').click()
        luta=mini.locator('[data-cm-lutar]:enabled').first
        aviso=pg.get_by_role('dialog', name='Use sua primeira poção de XP', exact=False)
        luta.click()
        expect(aviso).to_be_visible()
        assert aviso.evaluate("e=>e.matches(':modal')")
        expect(aviso.get_by_role('button',name='Abrir Equipe')).to_be_focused()
        expect(eq).to_be_hidden()
        if w > 1000:
            aviso.press('Escape')
        else:
            aviso.get_by_role('button',name='Voltar ao mapa').click()
        expect(mini).to_be_visible()
        expect(aviso).to_have_count(0)
        luta.click()
        aviso.get_by_role('button',name='Abrir Equipe').click()
        expect(eq).to_be_visible()
        eq.locator('.eq-col-ficha[data-cw-tut-alvo]').click()
        eq.locator('[data-eq-pocao="pocao_xp_p"][data-cw-tut-alvo]').first.click()
        assert pg.evaluate("window.regiao1.save().idle.exp.tut.trilha_interativa")=='concluido'
        assert pg.evaluate("window.regiao1.save().idle.exp.pulls")==antes+10
        eq.locator('#exp-fechar').click()
        if eq.is_visible():
            eq.locator('#exp-fechar').click()
        expect(mini).to_be_visible()
        luta.click()
        expect(pg.locator('#tela-batalha')).to_be_visible()
        expect(aviso).to_have_count(0)
        print(w,h,'revelou o lote, voltou ao mapa, viu tutorial modal, usou a poção e iniciou combate')
        pg.close()
    b.close()
