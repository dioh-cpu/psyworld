"""Joga a Mini 1-1 e verifica as dez invocações e a poção pela UI da trilha."""
import os
import re

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server

JOGO = '/confusion/web/teste-quarteirao/regiao1.html'


def seta(alvo, reduzir=False, animacao='cw-tut-aponta'):
    assert alvo.get_attribute('data-cw-tut-alvo') is not None
    estilo = alvo.evaluate("a => {const e=getComputedStyle(a,'::after');return [e.content,e.animationName,e.pointerEvents]}")
    assert '↓' in estilo[0] and estilo[1] == ('none' if reduzir else animacao) and estilo[2] == 'none', estilo


def verificar(browser, base, width, height, reduzir):
    page = browser.new_page(viewport={'width': width, 'height': height},
                            is_mobile=width < 1000, has_touch=width < 1000,
                            reduced_motion='reduce' if reduzir else 'no-preference')
    page.set_default_timeout(20000)
    erros = []
    page.on('pageerror', lambda erro: erros.append(str(erro)))
    page.route(re.compile(r'\.(?:mp4|webm|mp3|ogg)(?:\?.*)?$'), lambda r:r.abort())
    page.route('https://**/*', lambda r:r.abort())
    page.goto(base + JOGO + '?mapa=C0&testeLocal=1', wait_until='domcontentloaded')
    page.locator('#conta-gate.vis [data-acao="local"]').first.click()
    page.locator('#conta-gate [data-ini="Brasinha"]').click()
    iniciar = page.locator('#conta-gate [data-acao="comecar-local"]')
    seta(iniciar, reduzir)
    iniciar.press('Enter')

    guia = page.locator('.trilha-interativa[data-trilha-interativa="campanha_11"] button')
    guia.wait_for()
    seta(guia, reduzir)
    assert page.evaluate("window.regiao1.save().idle.exp.pulls") == 0
    # Vitória determinística para testar a trilha, não o equilíbrio da fase.
    page.evaluate("""() => {
      const s=window.regiao1.save(), ini=s.idle.equipe[0];
      ini.nivel=99;
      s.idle.exp.gratis={saldo:0,dia:1e9};
      s.idle.exp.tickets=5;
      window.regiao1.salvar();
    }""")
    guia.press('Enter')

    mini = page.locator('#modal-campanha-mini')
    cap = mini.locator('button[data-cm-cap="1"]')
    seta(cap, reduzir, 'cw-tut-aponta-dentro')
    cap.press('Enter')
    luta = mini.locator('[data-cm-lutar="1-1"]')
    seta(luta, reduzir)
    luta.press('Enter')
    vel = page.locator('#tela-batalha [data-vel]')
    for _ in range(3):
        if '×3' in vel.inner_text():
            break
        vel.click()
    auto = page.locator('#tela-batalha [data-auto]')
    if auto.is_visible() and not auto.evaluate("el => el.classList.contains('on')"):
        auto.click()
    resultado = page.locator('#res-batalha-overlay')
    premiar = resultado.locator('[data-rb-voltar]')
    premiar.wait_for(timeout=40000)
    assert '10 invocações' in premiar.inner_text(), resultado.inner_text()
    seta(premiar, reduzir)
    assert resultado.locator('[data-rb-prox],[data-rb-rep]').count() == 0
    assert page.evaluate("window.regiao1.save().idle.campanhaMini.fases['1-1'].vencida")

    def totais():
        return page.evaluate("""() => {
          const s=window.regiao1.save();
          return [s.idle.equipe.length,s.idle.exp.pulls,s.idle.exp.tickets,
                  s.idle.exp.gratis.saldo,s.recompensas.diamantes,s.idle.hw.pocoes.pocao_xp_p];
        }""")

    antes = totais()
    if reduzir:
        page.reload(wait_until='domcontentloaded')
        retomar = page.locator('.trilha-interativa[data-trilha-interativa="invocacao_11"] button')
        seta(retomar, reduzir)
        retomar.press('Enter')
    else:
        premiar.press('Enter')

    claim = page.locator('[data-invocar-premio="11"]')
    claim.wait_for()
    seta(claim, reduzir)
    assert claim.is_enabled()
    vitrine = page.locator('#modal-exp .adv-vitrine')
    assert vitrine.is_visible()
    assert vitrine.locator('[data-invocar="1"],[data-inv-comprar-ticket]').count() == 0
    assert page.locator('#modal-exp .inv-stage,#modal-exp [data-cadencia-banner]').count() == 0
    assert page.locator('#modal-exp .inv-rail .inv-thumb').count() == 3
    alvo = claim.bounding_box()
    assert alvo and alvo['y'] >= 0 and alvo['y'] + alvo['height'] <= height, alvo
    claim.press('Enter')
    revelar = page.locator('.rv-topo [data-pular]')
    revelar.wait_for()
    assert page.locator('.rv-carta').count() == 10
    depois = totais()
    assert depois[:4] == [antes[0] + 10, antes[1] + 10, *antes[2:4]]
    assert depois[4] >= antes[4]  # Descobertas novas podem render diamantes do Códex.
    assert depois[5] == antes[5]
    # A animação pode ser pulada, mas não o passo de gastar a recompensa da vitória.
    revelar.press('Enter')
    continua = page.locator('.rv-topo [data-fim]')
    seta(continua, reduzir)
    continua.press('Enter')

    equipe = page.locator('#modal-exp.aberto[data-tela="equipe"]')
    equipe.wait_for()
    ficha = equipe.locator('.eq-col-ficha[data-ficha-abrir][data-cw-tut-alvo]').first
    seta(ficha, reduzir, 'cw-tut-aponta-dentro')
    ficha.press('Enter')
    pocao = equipe.locator('[data-eq-pocao="pocao_xp_p"][data-cw-tut-alvo]').first
    seta(pocao, reduzir)
    alvo = pocao.get_attribute('data-eq-pocao-alvo')
    xp = lambda: page.evaluate('(uid) => window.regiao1.save().idle.equipe.find(m=>m.uid===uid).xp', alvo)
    xp_antes = xp()
    pocao.press('Enter')
    assert totais()[-1] == antes[-1] - 1 and xp() > xp_antes
    assert page.evaluate("window.regiao1.save().idle.exp.tut.trilha_interativa") == 'concluido'
    finalizado = totais()
    page.reload(wait_until='domcontentloaded')
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    assert totais() == finalizado
    assert page.locator('.trilha-interativa[data-trilha-interativa="invocacao_11"]').count() == 0
    assert not erros, erros
    print(f'{width}×{height}: batalha 1-1, dez grátis e poção completos via teclado (movimento reduzido: {reduzir})')
    page.close()


def main():
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'), args=['--no-sandbox','--disable-dev-shm-usage'])
            verificar(browser, base, 1280, 720, False)
            verificar(browser, base, 800, 360, True)
            verificar(browser, base, 568, 320, False)
            browser.close()
    finally:
        servidor.shutdown()


if __name__ == '__main__':
    main()
