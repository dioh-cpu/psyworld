"""Reproduz derrota real e lição do Domador com partidas locais descartáveis."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from mimetypes import guess_type
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
BASE='https://dioh-cpu.github.io/psyworld/'
def servir(route):
    if not route.request.url.startswith(BASE): return route.abort()
    rel=urlsplit(route.request.url).path.removeprefix('/psyworld/')
    f=ROOT/rel
    if f.is_file(): return route.fulfill(path=str(f),content_type=guess_type(f.name)[0] or 'text/javascript')
    return route.fulfill(status=404,body='')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(1577,872),(740,360)]:
        pg=b.new_page(viewport={'width':w,'height':h},has_touch=w<1000,reduced_motion='reduce')
        pg.on('pageerror',lambda e: print('ERROR',e,flush=True))
        pg.add_init_script("localStorage.setItem('cw_batalha_vel','3')")
        pg.route('**/*',servir)
        pg.route('**/*.{mp4,webm,mp3,ogg}',lambda route: route.abort())
        url=BASE+'confusion/web/teste-quarteirao/regiao1.html?mapa=C0'
        pg.goto(url)
        for x in ['[data-acao="local"]','[data-ini="Gotalume"]','[data-acao="comecar-local"]']:
            pg.locator('#conta-gate '+x).first.click(timeout=10000)
        def mapa(derrota=True):
            pg.evaluate("""async (perder) => {const s=window.regiao1.save();s.idle.exp.tut.trilha_interativa='concluido';
            document.body.classList.remove('cw-primeira-entrada');const {FASES_CAMPANHA_POR_ID}=await import('./regiao1-campanha-mini-regras.js');
            if (perder) for(const onda of FASES_CAMPANHA_POR_ID['1-1'].ondas) for(const inimigo of onda) inimigo[1]=600;
            window.regiaoCampanhaMini.abrir(1);}""",derrota)
        mapa(False)
        def lutar(): pg.locator('#modal-campanha-mini [data-cm-lutar="1-1"]').click(timeout=8000)
        lutar()
        pg.locator('#tela-batalha [data-fugir]').click()
        res=pg.locator('#res-batalha-overlay')
        expect(res).to_be_hidden()
        assert pg.evaluate("!regiao1.save().idle.campanhaMini.dicaPrimeiraDerrotaVista")
        mapa()
        lutar()
        expect(res.locator('[data-rb-primeira-derrota]')).to_be_visible(timeout=18000)
        expect(res.locator('[data-rb-primeira-derrota]')).to_contain_text('Bom jogo <3')
        res.locator('[data-rb-voltar]').click()
        expect(pg.locator('#cm-licao-domador[open] [data-cm-avatar-domador]')).to_be_visible()
        pg.keyboard.press('Escape')
        pg.reload()
        pg.wait_for_function('!!window.regiaoCampanhaMini')
        mapa()
        dlg=pg.locator('#cm-licao-domador[open]')
        expect(dlg).to_be_visible()
        assert pg.evaluate('window.regiao1.save().idle.campanhaMini.dicaPrimeiraDerrotaVista') is True
        assert pg.evaluate('window.regiao1.save().idle.campanhaMini.licaoDomadorMiniPendente') is True
        avatar=dlg.locator('[data-cm-avatar-domador]')
        if w>1000:
            avatar.focus()
            avatar.press('Enter')
        else: avatar.tap()
        mochila=pg.locator('#modal-mochila.aberto')
        expect(mochila).to_be_visible()
        mochila.get_by_role('button',name='Fechar',exact=True).click()
        expect(dlg.locator('[data-cm-atributos-domador] dt')).to_have_count(5)
        expect(dlg.locator('[data-cm-atributos-domador]')).to_contain_text('+2 de Ataque Elemental')
        pg.evaluate("document.addEventListener('cw-tutorial-secundarias-pronto', () => { window.__qaSecundarias = true; })")
        dlg.locator('[data-cm-fim-licao-domador]').click()
        assert pg.evaluate("window.__qaSecundarias") is True
        pg.reload()
        pg.wait_for_function('!!window.regiaoCampanhaMini')
        mapa()
        expect(dlg).to_have_count(0)
        assert pg.evaluate('window.regiao1.save().idle.campanhaMini.licaoDomadorMiniPendente') is False
        assert pg.evaluate('window.regiao1.save().idle.campanhaMini.tutorialSecundariasPendente') is True
        lutar()
        expect(res).to_contain_text('Derrota',timeout=18000)
        expect(res.locator('[data-rb-primeira-derrota]')).to_have_count(0)
        res.locator('[data-rb-voltar]').click()
        dados = pg.evaluate("""async () => {
          const s=window.regiao1.save();
          s.idle.campanhaMini.fases['1-1'] = {vencida:true, estrelas:1};
          s.idle.campanhaMini.fases['1-2'] = {vencida:true, estrelas:1};
          const {listarParalelasCapitulo}=await import('./regiao1-missoes-regras.js');
          window.qaSecundarias=()=>listarParalelasCapitulo(s,1).map(p=>({id:p.id,
            disponivel:p.desbloqueada && !p.concluida && p.estado==='disponivel',estado:p.estado}));
          const antes=window.qaSecundarias();
          return { ids:antes.filter(p=>p.disponivel).map(p=>p.id), antes, premios:JSON.stringify(s.recompensas), mochila:JSON.stringify(s.idle.mochila) };
        }""")
        assert len(dados['ids']) >= 2
        pg.locator('[data-cm-guia-secundarias][data-cw-tut-alvo]').click()
        pg.locator('#modal-exp [data-ref-guia-missoes][data-cw-tut-alvo]').click()
        pg.locator('#modal-exp [data-desc-missoes="1"][data-cw-tut-alvo]').click()
        pg.locator('#modal-exp [data-mis-filtro="disponiveis"][data-cw-tut-alvo]').click()
        aceitar=pg.locator('#modal-exp [data-mis-par-aceitar-todas]')
        aceitar.click()
        expect(aceitar).to_be_disabled()
        assert pg.evaluate('window.regiao1.save().idle.campanhaMini.tutorialSecundariasPendente') is False
        depois=pg.evaluate('window.qaSecundarias()')
        assert all(not p['disponivel'] and p['estado']!='disponivel' for p in depois if p['id'] in dados['ids'])
        assert all(next(p for p in depois if p['id']==item['id'])==item for item in dados['antes'] if item['id'] not in dados['ids'])
        assert pg.evaluate('JSON.stringify(window.regiao1.save().recompensas)') == dados['premios']
        assert pg.evaluate('JSON.stringify(window.regiao1.save().idle.mochila)') == dados['mochila']
        print(w,h,'derrota única, Domador, Missões e Aceitar todas sem pagar prêmios',flush=True)
        pg.close()
