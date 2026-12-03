"""Campanha Mini: troca real de ondas sem substituir o Idle dos aliados."""
import os
import re
from playwright.sync_api import expect, sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, w, h):
    pg = browser.new_page(viewport={'width': w, 'height': h}, has_touch=w<900,
                          reduced_motion='no-preference')
    pg.set_default_timeout(12000)
    pg.route('https://**/*',lambda route: route.abort())
    pg.add_init_script("""() => {
      localStorage.setItem('cw_batalha_vel','3');
      window.marchaNaOnda = false;
      new MutationObserver(entries => {
        if (entries.some(({target, oldValue}) => target.matches?.('#tela-batalha .un.a') &&
          /(?:^| )(?:andando|marcha-onda-mini)(?: |$)/.test((oldValue || '') + ' ' + target.className)))
          window.marchaNaOnda = true;
      }).observe(document, {attributes:true,attributeFilter:['class'],attributeOldValue:true,subtree:true});
    }""")
    pg.goto(base+'/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1',
            wait_until='domcontentloaded')
    for selector in ('[data-acao=local]', '[data-ini=Gotalume]', '[data-acao=comecar-local]'):
        pg.locator('#conta-gate '+selector).first.click()
    pg.evaluate("""() => {
      const s=regiao1.save(); s.idle.exp.tut.trilha_interativa='concluido';
      const u=s.idle.equipe[0]; u.nivel=50;
      document.body.classList.remove('cw-primeira-entrada');
      regiaoExp.abrir('descanso');
      regiaoCampanhaMini.abrir(1);
    }""")
    pg.locator('[data-cm-lutar="1-1"]').click()
    arena = pg.locator('#tela-batalha')
    unit = arena.locator('.un.a')
    expect(unit).to_have_count(1)
    idle = unit.locator('video.anim-loop')
    expect(idle).to_have_attribute('src', re.compile('gotalume.*idle-direita'), timeout=10000)
    auto = arena.locator('[data-auto]')
    if not auto.evaluate("e=>e.classList.contains('on')"):
        auto.click()
    expect(arena.locator('.tb-onda')).to_contain_text('Onda 2/2',timeout=25000)
    # Amostra durante a transição: o vídeo segue sendo o Idle, sem caminhar.
    urls=unit.evaluate("""el=>[...el.querySelectorAll('video.anim-loop')].map(v=>v.getAttribute('src'))""")
    assert any(re.search('gotalume.*idle-direita',src or '') for src in urls), urls
    assert not pg.evaluate('window.marchaNaOnda')
    entrada = arena.locator('.un.i.entrando[data-entrada-onda]').first
    expect(entrada).to_be_visible()
    assert entrada.evaluate("el => getComputedStyle(el).getPropertyValue('--deslocamento-entrada').trim() === '0px'")
    expect(pg.locator('#res-batalha-overlay')).to_contain_text('Vitória',timeout=30000)
    assert not pg.evaluate('window.marchaNaOnda')
    assert pg.evaluate("regiao1.save().idle.campanhaMini.fases['1-1'].vencida")
    print(f'{w}×{h}: onda 2 manteve o Idle e a vitória foi registrada',flush=True)
    pg.close()


if __name__ == '__main__':
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE'),
                args=['--no-sandbox','--disable-dev-shm-usage'])
            for size in [(1280,720),(740,360),(667,320)]:
                verificar(browser,base,*size)
            browser.close()
    finally:
        server.shutdown()
