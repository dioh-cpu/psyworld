"""Resultados da Mini e Secundárias em partida de teste descartável."""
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
    if path.is_file():
        return route.fulfill(path=str(path),content_type=guess_type(rel)[0] or 'text/javascript')
    return route.fulfill(status=404,body='')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(1577,872),(740,360)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=w<1000,reduced_motion='reduce')
        page.on('pageerror',lambda err: print('pageerror',err,flush=True))
        page.set_default_timeout(12000)
        page.route('**/*',servir)
        page.route('**/*.{mp4,webm,mp3,ogg}', lambda route: route.abort())
        page.add_init_script("localStorage.setItem('cw_batalha_vel','3')")
        page.goto(BASE+'confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1')
        for x in ['[data-acao=local]','[data-ini=Gotalume]','[data-acao=comecar-local]']:
            page.locator('#conta-gate '+x).click()
        print(w,h,"starter",flush=True)
        xp_anterior=page.evaluate("""async () => {
            const s=window.regiao1.save(), u=s.idle.equipe[0];
            s.idle.exp.tut.trilha_interativa='concluido';
            document.body.classList.remove('cw-primeira-entrada');
            const {xpTotal}=await import('./regiao1-progressao.js');
            u.nivel=50; u.xp=xpTotal(51)-2;
            window.regiaoExp.abrir('descanso');
            window.regiaoCampanhaMini.abrir(1);
            return u.xp;
        }""")
        res=page.locator('#res-batalha-overlay')
        xp=res.locator('[data-rb-xp-uid]')
        def lutar():
            page.locator('#modal-campanha-mini [data-cm-lutar="1-1"]').click()
            auto=page.locator('#tela-batalha [data-auto]')
            expect(auto).to_be_visible()
            if not auto.evaluate("el => el.classList.contains('on')"):
                auto.click()
            expect(xp).to_be_visible(timeout=30000)
        xp_atual='window.regiao1.save().idle.equipe[0].xp'
        page.locator('#modal-campanha-mini [data-cm-lutar="1-1"]').click()
        fuga=page.locator('#tela-batalha [data-fugir]')
        fuga.click()
        expect(fuga).to_have_count(0)
        expect(res).to_be_hidden()
        assert page.evaluate(xp_atual)==xp_anterior
        assert not page.evaluate("Boolean(window.regiao1.save().idle.campanhaMini.fases['1-1']?.vencida)")
        lutar()
        expect(res).to_contain_text('Vitória')
        print(w,h,'vitoria',flush=True)
        expect(xp).to_contain_text('Nv. 50 → 51')
        expect(xp.locator('[data-rb-xp-avanco]')).to_have_count(2)
        xp_depois=page.evaluate(xp_atual)
        expect(xp).to_have_attribute('data-rb-xp-ganho',str(xp_depois-xp_anterior))
        res.locator('[data-rb-voltar]').click()
        page.evaluate("""async () => {
            const {FASES_CAMPANHA_POR_ID}=await import('./regiao1-campanha-mini-regras.js');
            for(const o of FASES_CAMPANHA_POR_ID['1-1'].ondas) for(const i of o) i[1]=600;
        }""")
        lutar()
        expect(res).to_contain_text('Derrota')
        print(w,h,'derrota',flush=True)
        expect(res.locator('[data-rb-domador-mini]')).to_be_visible()
        expect(xp).to_contain_text('Nv. 51')
        assert int(xp.get_attribute('data-rb-xp-ganho'))==page.evaluate(xp_atual)-xp_depois>0
        xp_depois=page.evaluate(xp_atual)
        page.evaluate("import('./regiao1-resultado-ui.js').then(m=>m.fecharResultadoBatalha())")
        for _ in range(2):
            page.locator('#modal-campanha-mini [data-cm-voltar]').click()
        page.evaluate("""async () => {
            const { iniciarParalela, avancarEtapaParalela }=await import('./regiao1-missoes-regras.js');
            const s=window.regiao1.save();
            s.idle.campanhaMini.fases['1-3']={vencida:true};
            const id='par_1_1';
            if(!iniciarParalela(s,id).ok || !avancarEtapaParalela(s,id).ok) throw Error('Fixture Maré');
            window.regiaoExp.abrir('missoes',1);
        }""")
        page.locator('#modal-exp [data-mis-par-sel="par_1_1"]').click()
        page.locator('#modal-exp [data-mis-par-lutar="par_1_1"]').click()
        expect(xp).to_be_visible(timeout=20000)
        expect(res).to_contain_text('Maré nas Redes')
        expect(xp).to_contain_text('0 XP')
        expect(xp.locator('[data-rb-xp-avanco]')).to_have_count(0)
        assert page.evaluate(xp_atual)==xp_depois
        print(w,h,'Mini vitória com nível +1, derrota XP real, secundária 0 XP e sem azul',flush=True)
        page.close()
