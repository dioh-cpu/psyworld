"""Testa no navegador a desativação reversível da campanha antiga na Lab."""
import os

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server

URL = "/confusion/web/teste-quarteirao/regiao1.html?mapa=REINO&visao=jogo"


def verificar(browser, base, width, height):
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=width < 1000, has_touch=width < 1000)
    page.set_default_timeout(12000)
    erros = []
    page.on("pageerror", lambda erro: erros.append(str(erro)))
    page.goto(base + URL, wait_until="domcontentloaded")
    page.locator("#conta-gate.vis").wait_for()
    page.locator('#conta-gate [data-acao="local"]').first.click()
    page.locator('#conta-gate [data-ini="Brasinha"]').click()
    page.locator('#conta-gate [data-acao="comecar-local"]').click()
    refugio = page.locator('#modal-exp.aberto [data-refugio="1"]')
    refugio.wait_for()
    assert page.locator('.trilha-interativa button[data-desc-ir="campanhaMini"]').count()
    assert page.locator('#cena').is_hidden()

    page.evaluate("""() => {
      const save = window.regiao1.save();
      save.idle.exp.tut.trilha_interativa = 'concluido';
      save.mapaAtual = 'C1';
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
    }""")
    page.reload(wait_until="domcontentloaded")
    refugio.wait_for()
    page.keyboard.press("Escape")
    refugio.wait_for()
    page.locator('[data-desc-pop="atalhos"]').click()
    for nome in ('campanha', 'mundo', 'reinos', 'regioes'):
        assert page.locator(f'[data-desc-ir="{nome}"]').count() == 0, nome
    assert page.locator('#m-mundo,#btn-reinos').count() == 0
    estado = page.evaluate("""async () => {
      await window.regiao1.irPara('C0');
      for (const p of ['campanha', 'mundo', 'regioes', 'reinos']) window.regiaoExp.abrir(p);
      return [window.regiao1.mapaAtual(), window.regiao1.save().mapaAtual];
    }""")
    assert estado == [None, 'C1'], estado

    page.locator('[data-desc-ir="campanhaMini"]').click()
    page.locator('#modal-campanha-mini.aberto [data-cm-cap="1"]').click()
    mini = page.locator('#modal-campanha-mini')
    for seletor in ('[data-cm-previa]', '[data-cm-moldura]'):
        link = mini.locator(seletor)
        assert link.is_visible()
        assert link.evaluate("(el) => el.getBoundingClientRect().right <= innerWidth")
        with page.expect_popup() as popup:
            link.click()
        imagem = popup.value
        imagem.wait_for_function("document.querySelector('img')?.naturalWidth >= 1600")
        imagem.close()
    formacao = page.locator('#modal-exp.aberto[data-tela="formacao"]')
    for fechar in ('botao', 'escape'):
        mini.locator('[data-cm-formacao]').click()
        formacao.wait_for()
        if fechar == 'botao':
            formacao.locator('#exp-fechar').click()
        else:
            page.keyboard.press("Escape")
        formacao.wait_for(state='hidden')
        assert mini.is_visible(), f'Mini fechou ao sair da Formação por {fechar}'
        assert mini.locator('[data-cm-fase="1-1"].sel').count() == 1
        assert page.locator('#cena').is_hidden()
    mini.locator('[data-cm-lutar="1-1"]').click()
    page.locator("#tela-batalha .tb-btns [data-auto]").wait_for()
    page.reload(wait_until="domcontentloaded")
    refugio.wait_for()
    page.locator('[data-desc-ir="idle"]').click()
    page.locator('#menu-caca-tempo-real [data-area="agua"]').click()
    page.wait_for_function("window.regiaoIdleTempoReal.ativo()")
    page.evaluate("window.regiaoIdleTempoReal.fechar()")
    refugio.wait_for()
    assert not erros, erros
    print(f'{width}×{height}: campanha antiga inacessível, Formação volta para Mini 1-1 por X/Escape, save e Idle preservados')
    page.close()


def main():
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"))
            for dimensoes in [(1280, 720), (844, 390), (740, 360)]:
                verificar(browser, base, *dimensoes)
            browser.close()
    finally:
        servidor.shutdown()


if __name__ == '__main__':
    main()
