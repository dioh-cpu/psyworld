"""Valida a ficha de Equipe em três colunas e suas ações no navegador."""
import os

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, width, height):
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=width < 1000, has_touch=width < 1000)
    page.set_default_timeout(11000)
    erros = []
    page.on("pageerror", lambda erro: erros.append(str(erro)))
    page.goto(base + "/confusion/web/teste-quarteirao/regiao1.html", wait_until="domcontentloaded")
    page.locator("#conta-gate.vis").wait_for()
    page.locator('#conta-gate [data-acao="local"]').first.click()
    page.locator('#conta-gate [data-ini="Brasinha"]').click()
    page.locator('#conta-gate [data-acao="comecar-local"]').click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    page.evaluate("""async () => {
      const save = window.regiao1.save();
      const {xpTotal} = await import('./regiao1-progressao.js');
      const {darPocao} = await import('./regiao1-halloween-regras.js');
      const titular = save.idle.equipe[0];
      Object.assign(titular, {nivel:5, xp:xpTotal(5)+24});
      save.idle.equipe.push({...titular,uid:'qa-abyssar',especie:'Abyssar',nivel:10,xp:xpTotal(10),formaFase:3,tier:5,raridade:5,
        arte:'assets/confusion/interface/eventos/halloween/oniricos/abyssar/03-capa.png'});
      save.idle.exp.tut.trilha_interativa='concluido';
      darPocao(save, 'pocao_xp_p');
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
    }""")
    page.locator('[data-desc-ir="equipe"]').first.click()
    ficha = page.locator('.eq-palco-ficha')
    ficha.wait_for()
    assert ficha.locator('h3').first.inner_text() == 'Brasinha'
    assert ficha.locator('.eq-medidor-xp').get_attribute('value') == '24'
    ficha.locator('[data-eq-col="qa-abyssar"]').click()
    assert ficha.locator('h3').first.inner_text() == 'Abyssar'
    assert ficha.locator('.em-foco [data-eq-col="qa-abyssar"]').count() == 1
    page.wait_for_function("""() => document.querySelector('[data-eq-enquadrar] img')?.naturalWidth > 0""")
    tela = ficha.evaluate("""root => {
      const box = q => root.querySelector(q).getBoundingClientRect();
      const esquerda=box('.eq-sheet-left'), palco=box('.eq-sheet-stage'), direita=box('.eq-sheet-roster');
      const arte=box('.eq-sheet-art'), acoes=box('.eq-sheet-controls');
      return {boxes:[esquerda,palco,direita,arte,acoes].map(r=>r.toJSON()),vw:innerWidth,vh:innerHeight,scroll:[root.scrollWidth,root.clientWidth],ok:esquerda.right <= palco.left+1 && palco.right <= direita.left+1 &&
        direita.right <= innerWidth && arte.height > 120 && arte.bottom <= acoes.top+1 &&
        acoes.bottom <= innerHeight && root.scrollWidth <= root.clientWidth+1};
    }""")
    assert tela["ok"], tela
    ficha.locator('[data-eq-pocoes-toggle]').click()
    p = ficha.locator('[data-eq-pocao="pocao_xp_p"]')
    assert p.is_visible() and '+80 XP' in p.get_attribute('title')
    caixa = p.bounding_box()
    assert caixa['y'] >= 0 and caixa['y'] + caixa['height'] <= height
    assert not erros, erros
    if arquivo := os.getenv("QA_EQUIPE_CAPTURA_DIR"):
        page.screenshot(path=f"{arquivo}/equipe-{width}x{height}.png")
    print(f"{width}×{height}: ficha à esquerda, palco inteiro, coleção à direita, poções visíveis")
    page.close()


def main():
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"))
            for dimensoes in [(1280, 720), (844, 390), (740, 360), (667, 375)]:
                verificar(browser, base, *dimensoes)
            browser.close()
    finally:
        servidor.shutdown()


if __name__ == '__main__':
    main()
