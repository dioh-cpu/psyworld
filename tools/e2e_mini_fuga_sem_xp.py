"""A Mini não concede XP ao fugir após um abate real."""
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
    for w,h in [(1280,720),(568,320)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=w<1000,reduced_motion='reduce')
        erros = []
        page.on('pageerror', lambda err: erros.append(str(err)))
        page.set_default_timeout(12000)
        page.route('**/*',servir)
        page.route('**/*.{mp4,webm,mp3,ogg}', lambda route: route.abort())
        page.add_init_script("localStorage.setItem('cw_batalha_vel','3')")
        page.goto(BASE+'confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1')
        for x in ['[data-acao=local]','[data-ini=Gotalume]','[data-acao=comecar-local]']:
            page.locator('#conta-gate '+x).click()
        print(w,h,"starter",flush=True)
        page.evaluate("""async () => {
            const s=window.regiao1.save(), u=s.idle.equipe[0];
            s.idle.exp.tut.trilha_interativa='concluido';
            document.body.classList.remove('cw-primeira-entrada');
            const {xpTotal}=await import('./regiao1-progressao.js');
            u.nivel=50; u.xp=xpTotal(51)-2;
            window.regiao1.salvar();
            window.regiaoExp.abrir('descanso');
            window.regiaoCampanhaMini.abrir(1);
            return u.xp;
        }""")
        saldo = "() => { const s=regiao1.save(); return [s.idle.equipe[0].xp, s.idle.equipe[0].nivel, s.recompensas.gold, s.recompensas.diamantes, Boolean(s.idle.campanhaMini.fases['1-1']?.vencida)]; }"
        antes = page.evaluate(saldo)
        page.locator('#modal-campanha-mini [data-cm-lutar="1-1"]').click()
        arena = page.locator('#tela-batalha')
        auto = arena.locator('[data-auto]')
        if auto.evaluate("el => el.classList.contains('on')"):
            auto.click()
        if arena.locator('.un.i.morto').count() == 0:
            arena.locator('[data-acao="atacar"]').click()
        expect(arena.locator('.un.i.morto').first).to_be_attached(timeout=6000)
        arena.locator('[data-fugir]').click()
        expect(arena).to_be_hidden()
        depois = page.evaluate(saldo)
        assert depois == antes, {'antes': antes, 'depois': depois}
        page.reload(wait_until='domcontentloaded')
        page.locator('#modal-exp.aberto').wait_for()
        assert page.evaluate(saldo) == antes
        print(w,h,'abate visível; Fugir sem XP, avanço, ouro ou diamantes, inclusive após recarregar',flush=True)
        assert not erros, erros
        page.close()
    browser.close()
