"""Menus no celular deitado: Equipe em abas, 4 vagas da Formação à vista,
filtros atrás de um botão e o botão de tela cheia só no Refúgio.

Roda num navegador descartável com save local. Exemplo:
  PLAYWRIGHT_CHROMIUM_EXECUTABLE=/caminho/chromium python3 tests/e2e/menus_celular.py
"""
import os
import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

# Fica em tests/ porque a publicação da Lab só aceita mudanças de desenvolvimento ali.
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools'))
from e2e_jogador_novo import GAME_PATH, REPO_ROOT, start_static_server

# (largura, altura, compacto). 914x411 é um Android comum deitado.
TAMANHOS = ((568, 320, True), (740, 360, True), (914, 411, True), (1280, 800, False))
TELA_CHEIA = '#btn-tela-cheia-global'


# Resultado de batalha com números fixos, para medir o layout sem depender da sorte da luta.
RESULTADO_JS = """async (origem) => {
  const R = await import('./regiao1-resultado-ui.js');
  const s = regiao1.save();
  const est = [254, 180, 96, 40].map((d, i) => ({ id: 'a' + i, nome: 'Brasinha', classe: 'guerreiro', elemento: 'fogo', dano: d, danoHp: d, hpRecuperado: 0, escudoAbsorvido: 0 }));
  const ini = [55, 112, 11, 382, 137, 55, 20].map((d, i) => ({ id: '1:i' + i, nome: 'Sementil', elemento: 'planta', danoHp: d, chefe: i === 3, derrotadoNoFim: i !== 4 }));
  R.mostrarResultadoBatalha({ origem, titulo: 'Vitória', subtitulo: 'Fase 1-1', venceu: true, estrelas: 2, save: s, xpPorOnirico: 78,
    premios: { xpFormacao: 78, xpDomador: 8, ouro: 1000 }, estatisticas: est, estatisticasInimigos: ini,
    podeProxima: true, podeRepetir: true, onEquipeMini: () => {}, rotuloVoltar: 'Mapa' });
}"""


def dentro(page, locator, nome):
    """Falha se o elemento sair da tela (corte)."""
    vw, vh = page.viewport_size['width'], page.viewport_size['height']
    b = locator.bounding_box()
    assert b, f'{nome}: sem caixa (oculto?)'
    assert b['x'] >= -1 and b['y'] >= -1 and b['x'] + b['width'] <= vw + 1 and b['y'] + b['height'] <= vh + 1, (nome, b)
    return b


def sobrepoe(a, b):
    return not (a['x'] + a['width'] <= b['x'] or b['x'] + b['width'] <= a['x']
                or a['y'] + a['height'] <= b['y'] or b['y'] + b['height'] <= a['y'])


def verificar(browser, base, w, h, compacto):
    page = browser.new_page(viewport={'width': w, 'height': h}, is_mobile=compacto, has_touch=compacto)
    page.set_default_timeout(12000)
    erros = []
    page.on('pageerror', lambda e: erros.append(str(e)))
    page.route('https://**/*', lambda r: r.abort())
    page.route('**/api/confusion-config', lambda r: r.fulfill(json={'configured': False}))
    page.route(re.compile(r'\.(?:mp4|webm|mp3|ogg)(?:\?.*)?$'), lambda r: r.abort())
    page.goto(base + GAME_PATH + '?mapa=C0', wait_until='domcontentloaded')
    for seletor in ('[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]'):
        page.locator(f'#conta-gate {seletor}').first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    page.evaluate("""() => {
      const s = regiao1.save(), o = s.idle.equipe[0];
      for (let i = 0; i < 30; i++) s.idle.equipe.push({...o, uid: 'qa-cel-' + i, nivel: 6 + i});
      s.idle.formacao = [o.uid, 'qa-cel-0', 'qa-cel-1', 'qa-cel-2'];
      s.idle.exp.tut.trilha_interativa = 'concluido';
      regiao1.salvar();
    }""")

    # Refúgio: o botão de tela cheia continua disponível.
    page.evaluate("regiaoExp.abrir('descanso')")
    page.locator('#modal-exp.aberto .exp-card.modo-refugio').wait_for()
    expect(page.locator(TELA_CHEIA)).to_be_visible()

    # Equipe
    page.evaluate("regiaoExp.abrir('equipe')")
    sheet = page.locator('#modal-exp[data-tela="equipe"] .eq-sheet.eq-palco-leitura')
    sheet.wait_for()
    expect(page.locator(TELA_CHEIA)).to_be_hidden()
    abas = page.locator('.cel-eq-abas')
    if compacto:
        expect(abas).to_be_visible()
        dentro(page, page.locator('[data-cel-eq-aba="ficha"]'), 'aba Atributos')
        dentro(page, page.locator('[data-cel-eq-aba="lista"]'), 'aba Oníricos')
        # A <img> tem margem transparente; o que precisa caber é o palco que a recorta.
        palco = dentro(page, page.locator('.eq-sheet-stage'), 'palco do Onírico')
        b = page.locator('.eq-sheet-stage img').first.bounding_box()
        cx, cy = b['x'] + b['width'] / 2, b['y'] + b['height'] / 2
        assert palco['x'] <= cx <= palco['x'] + palco['width'] and palco['y'] <= cy <= palco['y'] + palco['height'], ('Onírico fora do palco', b, palco)
        assert palco['width'] >= w * 0.4, ('palco estreito demais', palco, w)
        assert b['height'] >= 120, ('Onírico pequeno demais', b)
        expect(page.locator('.eq-sheet-left')).to_be_visible()
        expect(page.locator('.eq-sheet-roster')).to_be_hidden()
        page.locator('[data-cel-eq-aba="lista"]').click()
        expect(page.locator('[data-cel-eq-aba="lista"]')).to_have_attribute('aria-selected', 'true')
        expect(page.locator('.eq-sheet-roster')).to_be_visible()
        expect(page.locator('.eq-sheet-left')).to_be_hidden()
        dentro(page, page.locator('.eq-sheet-roster-list .eq-col').first, 'primeiro card da lista')
        # Tocar num Onírico da lista e voltar aos atributos.
        page.locator('[data-cel-eq-aba="ficha"]').click()
        expect(page.locator('.eq-sheet-left')).to_be_visible()
    else:
        expect(abas).to_be_hidden()
        expect(page.locator('.eq-sheet-left')).to_be_visible()
        expect(page.locator('.eq-sheet-roster')).to_be_visible()

    # Formação
    page.evaluate("regiaoExp.abrir('formacao')")
    page.locator('#modal-exp[data-tela="formacao"] [data-form-colecao]').wait_for()
    expect(page.locator(TELA_CHEIA)).to_be_hidden()
    vagas = page.locator('#modal-exp [data-form-vaga]')
    expect(vagas).to_have_count(4)
    for i in range(4):
        dentro(page, vagas.nth(i), f'vaga {i + 1}')
    campos = page.locator('.formacao-colecao-campos')
    botao = page.locator('.cel-form-filtros')
    if compacto:
        expect(campos).to_be_hidden()
        expect(botao).to_have_attribute('aria-expanded', 'false')
        botao.click()
        expect(botao).to_have_attribute('aria-expanded', 'true')
        expect(campos).to_be_visible()
        nivel = page.locator('select[data-form-filtro]').first
        dentro(page, nivel, 'primeiro filtro')
        nivel.select_option(index=1)
        expect(botao).to_contain_text('Filtros (1)')
        botao.click()
        expect(campos).to_be_hidden()
    else:
        expect(botao).to_be_hidden()
        expect(campos).to_be_visible()

    # Invocação: "Comprar tickets" à vista e sem nada por cima.
    page.evaluate("regiaoExp.abrir('oniricos')")
    comprar = page.locator('#modal-exp [data-inv-comprar-ticket]:visible').first
    comprar.wait_for()
    expect(page.locator(TELA_CHEIA)).to_be_hidden()
    comprar.scroll_into_view_if_needed()
    bc = dentro(page, comprar, 'Comprar tickets')
    cx, cy = bc['x'] + bc['width'] / 2, bc['y'] + bc['height'] / 2
    no_ponto = page.evaluate("([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && !!e.closest('[data-inv-comprar-ticket]'); }", [cx, cy])
    assert no_ponto, 'algo cobre o Comprar tickets'

    # Mochila, Passe e Codex abrem por cima do Refúgio, sem o botão de tela cheia.
    for modo, modal in (('mochila', '#modal-mochila'), ('passe', '#modal-temporada'), ('codex', '#modal-codex'), ('eventos', '#modal-hw')):
        page.evaluate("regiaoExp.abrir('descanso')")
        page.locator(f'[data-desc-ir="{modo}"]:visible').first.click()
        page.locator(f'{modal}.aberto').wait_for()
        expect(page.locator(TELA_CHEIA)).to_be_hidden()
        if modo == 'eventos':
            bf = dentro(page, page.locator('#modal-hw .modal-head .btn-fechar'), 'fechar do Halloween')
            bt = page.locator('#modal-hw .modal-head h3').bounding_box()
            assert bf['y'] < bt['y'] + bt['height'], 'o fechar do Halloween caiu para baixo do título'
        page.evaluate(f"document.querySelector('{modal}').classList.remove('aberto')")

    # Calabouços: filtros de elemento numa linha, primeiro local à vista.
    page.evaluate("regiaoExp.abrir('descanso')")
    page.locator('[data-desc-ir="calaboucos"]:visible').first.click()
    filtros = page.locator('#modal-exp .cal-dg-filtros')
    filtros.wait_for()
    if compacto:
        altura = filtros.bounding_box()['height']
        assert altura <= 48, f'filtros dos Calabouços ocupam {altura:.0f}px'
        dentro(page, page.locator('#modal-exp .cal-dg-local').first, 'primeiro local dos Calabouços')

    # Campanha Mini: os 4 do time e o Lutar dentro da tela, sem o botão de tela cheia.
    page.evaluate("regiaoExp.abrir('descanso')")
    page.locator('[data-desc-ir="campanhaMini"]').first.click()
    page.locator('#modal-campanha-mini.aberto .cm-painel-aprovado').wait_for()
    expect(page.locator(TELA_CHEIA)).to_be_hidden()
    time = page.locator('#modal-campanha-mini .cm-equipe-pre li')
    expect(time).to_have_count(4)
    for i in range(4):
        dentro(page, time.nth(i), f'Onírico {i + 1} do time na Campanha Mini')
        if compacto:
            nome = time.nth(i).locator('.cm-eq-texto b')
            assert nome.evaluate('e => e.scrollWidth <= e.clientWidth + 1'), f'nome cortado no Onírico {i + 1}'
    lutar = page.locator('#modal-campanha-mini [data-cm-lutar]')
    dentro(page, lutar, 'Lutar')
    bl = lutar.bounding_box()
    assert page.evaluate("([x, y]) => !!document.elementFromPoint(x, y)?.closest('[data-cm-lutar]')",
                         [bl['x'] + bl['width'] / 2, bl['y'] + bl['height'] / 2]), 'algo cobre o Lutar'
    dentro(page, page.locator('#modal-campanha-mini .cm-mapa-canvas button').first, 'primeira fase')
    voltar = page.locator('#modal-campanha-mini [data-cm-voltar]')
    dentro(page, voltar, 'Voltar ao Refúgio')
    for _ in range(3):  # mapa -> capítulos -> Refúgio
        if not page.locator('#modal-campanha-mini.aberto').count():
            break
        voltar.click()
        page.wait_for_timeout(150)
    expect(page.locator('#modal-campanha-mini.aberto')).to_have_count(0)

    # De volta ao Refúgio, o botão reaparece.
    page.evaluate("regiaoExp.abrir('descanso')")
    page.locator('#modal-exp.aberto .exp-card.modo-refugio').wait_for()
    expect(page.locator(TELA_CHEIA)).to_be_visible()

    # Pós-batalha: dano dos inimigos nos dois layouts; no celular, os 4 Oníricos cabem sem rolar e a tela cheia some.
    for origem in ('campanha-mini', 'torre'):
        page.evaluate(RESULTADO_JS, origem)
        page.locator('#res-batalha-overlay [data-rb-inimigos] [data-rb-inimigo]').first.wait_for()
        assert page.locator('#res-batalha-overlay [data-rb-inimigo]').count() == 6, 'mostra os 6 inimigos que mais bateram'
        expect(page.locator(TELA_CHEIA)).to_be_hidden()
        if compacto:
            for i in range(page.locator('#res-batalha-overlay .rb-rodape .rb-btn:visible').count()):
                dentro(page, page.locator('#res-batalha-overlay .rb-rodape .rb-btn:visible').nth(i), f'{origem}: botão do resultado')
            caixas = page.evaluate("""() => { const o = document.getElementById('res-batalha-overlay');
              const corpo = o.querySelector('[data-rb-scroll]').getBoundingClientRect();
              return { fundo: corpo.bottom, membros: [...o.querySelectorAll('.rb-mini-membro')].map(e => e.getBoundingClientRect().bottom),
                       sec: o.querySelector('.rb-corpo > .rb-sec, .rb-mini-corpo .rb-sec').getBoundingClientRect().top }; }""")
            if origem == 'campanha-mini':
                assert len(caixas['membros']) == 4 and max(caixas['membros']) <= caixas['fundo'] + 1, \
                    f'os 4 Oníricos do resultado não cabem sem rolar ({max(caixas["membros"]):.0f} > {caixas["fundo"]:.0f})'
            else:
                assert caixas['sec'] + 60 <= caixas['fundo'], f'o resultado começa abaixo da dobra ({caixas["sec"]:.0f})'
        page.evaluate("document.getElementById('res-batalha-overlay').remove()")

    # Batalha da Campanha Mini: a fileira da frente não cobre quem está atrás e ninguém some atrás da barra de baixo.
    page.evaluate("regiaoExp.abrir('descanso')")
    page.locator('[data-desc-ir="campanhaMini"]').first.click()
    page.locator('#modal-campanha-mini [data-cm-lutar]').click()
    page.locator('#tela-batalha .tb-campo > .un.a').nth(3).wait_for()
    tut = page.locator('#tela-batalha .tb-tut-dom button')
    if tut.count():
        tut.first.click()
    page.wait_for_timeout(400)
    if compacto:
        caixas = page.evaluate("""() => { const r = s => [...document.querySelectorAll(s)].map(e => e.getBoundingClientRect().toJSON());
          return { tras: r('#tela-batalha .tb-campo > .un.a:not(.frente) .un-fig'), frente: r('#tela-batalha .tb-campo > .un.a.frente .un-hud'),
                   corpos: r('#tela-batalha .tb-campo > .un.a'), base: document.querySelector('#tela-batalha .tb-base').getBoundingClientRect().top }; }""")
        fundo_tras = max(c['bottom'] for c in caixas['tras'])
        topo_frente = min(c['top'] for c in caixas['frente'])
        assert topo_frente >= fundo_tras - 4, f'a fileira da frente cobre a de trás ({topo_frente:.0f} < {fundo_tras:.0f})'
        for c in caixas['corpos']:
            assert c['bottom'] <= caixas['base'] + 2, f'Onírico atrás da barra de baixo ({c["bottom"]:.0f} > {caixas["base"]:.0f})'

    assert not erros, erros
    if pasta := os.getenv('QA_MENUS_CAPTURA_DIR'):
        page.screenshot(path=f'{pasta}/refugio-{w}x{h}.png')
    print(f'{w}x{h}: abas da Equipe, 4 vagas, filtros, Calabouços, Halloween, Campanha Mini, pós-batalha, batalha e tela cheia só no Refúgio', flush=True)
    page.close()


if __name__ == '__main__':
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or None,
                                         args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'])
            for tamanho in TAMANHOS:
                verificar(browser, base, *tamanho)
            browser.close()
    finally:
        server.shutdown()
