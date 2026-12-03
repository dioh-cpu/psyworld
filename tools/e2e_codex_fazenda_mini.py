"""Códex e Mini Fazenda com produção real em save descartável, sem compras."""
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
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=w<1000)
        page.set_default_timeout(12000)
        page.route('**/*',servir)
        page.goto(BASE+'confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1')
        for x in ['[data-acao=local]','[data-ini=Gotalume]','[data-acao=comecar-local]']:
            page.locator('#conta-gate '+x).click()
        original=page.evaluate("""async () => {
            const s=window.regiao1.save();
            const t=Date.now();
            const {ESPECIES}=await import('../species.js');
            const {liberarFazenda,avancarFab,fabEstado}=await import('./regiao1-exp-regras.js');
            const {fichaOnirico}=await import('./regiao1-criacao-regras.js');
            s.idle.exp.tut.trilha_interativa='concluido';
            document.body.classList.remove('cw-primeira-entrada');
            const m=s.idle.equipe[0], f0=fichaOnirico(m,s);
            const nomes=['Gotalume',...Object.keys(ESPECIES).filter(x=>x!=='Gotalume')].slice(0,20);
            s.idle.codex={especies:Object.fromEntries(nomes.map(n=>[n,{obtido:true}])),
             areasVisitadas:Object.fromEntries(Array.from({length:6},(_,i)=>[`qa-${i}`,true])),bosses:{}};
            liberarFazenda(s,t-12*60*60*1000); avancarFab(s,t);
            const f=fabEstado(s),f1=fichaOnirico(m,s);
            const calc = {total:f.gestao.producao.cur.acum,hp:f0.hp,hp2:f1.hp,atk:f0.ataque,atk2:f1.ataque};
            window.regiao1.salvar();
            window.regiaoExp.abrir('descanso');
            return calc;
        }""")
        assert int(original['total'])==111
        assert original['hp2']==int(original['hp']*1.16+.5)
        assert original['atk2']==int(original['atk']*1.12+.5)
        page.evaluate("window.regiaoCampanhaMini.abrir(1)")
        page.locator('#modal-campanha-mini [data-cm-lutar="1-1"]').click()
        page.wait_for_function("!!window.regiaoExp.tela.batalha()?.aliados?.length")
        hp,atk=page.evaluate("(() => {const u=window.regiaoExp.tela.batalha().aliados[0]; return [u.hpMax,u.atk];})()")
        assert [hp,atk]==[original['hp2'],original['atk2']]
        page.evaluate("window.regiaoExp.tela.encerrarSilencioso()")
        for _ in range(2):
            page.locator('#modal-campanha-mini [data-cm-voltar]').click()
        page.locator('#modal-exp [data-desc-ir=codex]').click()
        codex=page.locator('#modal-codex')
        expect(codex).to_contain_text('530')
        for t in ['+16%','+12%']:
            expect(codex.get_by_text(t,exact=True).first).to_be_visible()
        page.reload()
        page.locator('#modal-exp [data-refugio]').wait_for()
        page.get_by_role('button',name='Mochila',exact=True).click()
        page.locator('#modal-mochila [data-mochila-cat=ovos]').click()
        page.locator('#btn-mini-fazenda').click()
        fazenda=page.locator('#modal-mochila')
        expect(fazenda.get_by_text('📦 Produção pronta',exact=True)).to_be_visible()
        fazenda.locator('[data-coletar]').click()
        assert page.evaluate('window.regiao1.save().idle.exp.fab.materiais.leite')==100
        assert page.evaluate('Math.floor(window.regiao1.save().idle.exp.fab.gestao.producao.cur.acum)')==11
        fazenda.locator('[data-coletar]').click()
        assert page.evaluate('window.regiao1.save().idle.exp.fab.materiais.leite')==100
        assert page.evaluate('Math.floor(window.regiao1.save().idle.exp.fab.gestao.producao.cur.acum)')==11
        print(w,h,'Códex 530 +16/+12/+16, Ficha = Arena, Fazenda estoque e pendência',flush=True)
        page.close()
