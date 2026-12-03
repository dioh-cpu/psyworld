"""Guilda: abates reais da patrulha até Fazenda, Oficina e contratos diários."""
import os
import re
from playwright.sync_api import expect, sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, w, h):
    pg = browser.new_page(viewport={"width": w, "height": h}, has_touch=w < 900)
    pg.set_default_timeout(18000)
    pg.route('https://**/*', lambda route: route.continue_()
             if route.request.url.startswith(base.rstrip('/') + '/') else route.abort())
    pg.route(re.compile(r'\.(?:mp4|webm|mp3|ogg)(?:\?.*)?$'), lambda route: route.abort())
    pg.add_init_script("""(() => {
      const agora = Date.now;
      window.avancarRelogioQA = 0;
      Date.now = () => agora() + window.avancarRelogioQA;
      localStorage.setItem('cw_batalha_vel', '3');
    })()""")
    pg.goto(base+'/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1',
            wait_until='domcontentloaded')
    for seletor in ('[data-acao=local]', '[data-ini=Gotalume]', '[data-acao=comecar-local]'):
        pg.locator('#conta-gate '+seletor).first.click()
    pg.evaluate("""() => {
      const s = regiao1.save();
      s.idle.exp.tut.trilha_interativa = 'concluido';
      s.idle.equipe[0].nivel = 50; // só garante o combate, não concede materiais ou contratos
      document.body.classList.remove('cw-primeira-entrada');
      regiaoExp.abrir('descanso');
    }""")
    modal = pg.locator('#modal-exp')
    guilda = modal.locator('[data-desc-ir="guilda"]')
    expect(guilda).to_have_class(re.compile('bloqueado'))
    modal.locator('[data-desc-ir="campanhaMini"]').click()
    pg.locator('#modal-campanha-mini [data-cm-cap="1"]').click()
    pg.locator('#modal-campanha-mini [data-cm-lutar="1-1"]').click()
    auto = pg.locator('#tela-batalha [data-auto]')
    if not auto.evaluate("e => e.classList.contains('on')"):
        auto.click()
    expect(pg.locator('#res-batalha-overlay')).to_contain_text('Vitória', timeout=35000)
    pg.locator('#res-batalha-overlay [data-rb-voltar]').click()
    for _ in range(2):
        voltar = pg.locator('#modal-campanha-mini [data-cm-voltar]')
        if voltar.is_visible():
            voltar.click()
    pg.evaluate("""() => {
      regiao1.save().idle.exp.tut.trilha_interativa = 'concluido';
      regiaoExp.abrir('descanso');
    }""")
    expect(guilda).not_to_have_class(re.compile('bloqueado'))
    guilda.click()
    modal.locator('[data-aceitar=g1]').click()
    expect(modal.locator('[data-entregar=g1]')).to_be_disabled()
    modal.get_by_role('button', name='Ir para o Idle').click()
    menu = pg.locator('#menu-caca-tempo-real')
    expect(menu).to_contain_text('1 Fibra a cada 2 abates')
    # Capta o callback que a tela agenda. Executar a mesma função pela página
    # comprime a espera, mas não injeta vitórias, abates ou qualquer material.
    pg.evaluate("""() => {
      const intervalo = window.setInterval.bind(window);
      window.setInterval = (passo, ms, ...args) => {
        if (ms === 100 && document.querySelector('#overlay-idle-tempo-real')) window.passoPatrulhaQA = passo;
        return intervalo(passo, ms, ...args);
      };
    }""")
    menu.locator('[data-area]').first.click()
    print(f'{w}×{h}: venceu 1-1 e abriu a patrulha pelo contrato', flush=True)
    pg.wait_for_function("typeof window.passoPatrulhaQA === 'function'")
    pg.evaluate("""() => {
      for (let i = 0; i < 1800 && (regiao1.save().idle.exp.fab?.materiais.fibra || 0) < 8; i++)
        window.passoPatrulhaQA();
    }""")
    assert pg.evaluate("regiao1.save().idle.exp.fab?.materiais.fibra >= 8")
    print(f'{w}×{h}: estoque gerado por abates (8 fibras, 4 cristais)', flush=True)
    assert pg.evaluate("regiao1.save().idle.exp.fab.materiais.cristal >= 4")
    pg.locator('#btn-fechar-idle-tempo-real').click()
    g1 = modal.locator('[data-entregar=g1]')
    expect(g1).to_be_enabled()
    g1.click()
    modal.locator('[data-aceitar=g2]').click()
    expect(modal.locator('[data-entregar=g2]')).to_be_disabled()
    modal.locator('[data-aba="1"]').click()
    modal.locator('[data-guilda-mini-fazenda]').click()
    fazenda = pg.locator('#mochila-mini-fazenda')
    expect(fazenda).to_be_visible()
    # Comprime a espera de produção, sem alterar relógio salvo, saldo, nem o estoque.
    pg.evaluate('window.avancarRelogioQA += 35*60*1000')
    fazenda.locator('[data-coletar]').click()
    expect(fazenda).to_contain_text('recebido')
    pg.locator('#modal-mochila [data-fechar="modal-mochila"]').click()
    modal.locator('[data-aba="0"]').click()
    modal.locator('[data-entregar=g2]').click()
    modal.locator('[data-aceitar=g3]').click()
    modal.locator('[data-aba="2"]').click()
    expect(modal.locator('[data-rec=tonico]')).to_have_class(re.compile('btn-pri'))
    assert pg.evaluate("regiao1.save().idle.exp.fab.materiais.leite >= 1")
    modal.locator('[data-fabricar]').click()
    pg.evaluate('window.avancarRelogioQA += 22000')
    modal.locator('[data-aba="0"]').click()
    modal.locator('[data-entregar=g3]').click()
    expect(modal).to_contain_text('Contratos diários liberados')
    assert pg.evaluate("""() => {
      const e = regiao1.save().idle.exp;
      return e.fazenda && e.oficina && e.guilda.contratos.g3 === 'entregue' &&
        e.fab.materiais.fibra >= 0 && e.fab.materiais.leite >= 0;
    }""")
    print(f'{w}×{h}: Mini 1-1, patrulha ativa, g1/g2/g3, Fazenda, Oficina e Diários OK', flush=True)
    pg.close()


if __name__ == '__main__':
    base = os.getenv('CW_QA_BASE')
    server = None
    if not base:
        server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE'),
                                        args=['--no-sandbox', '--disable-dev-shm-usage'])
            for tamanho in [(1280, 720), (740, 360)]:
                verificar(browser, base, *tamanho)
            browser.close()
    finally:
        if server:
            server.shutdown()
