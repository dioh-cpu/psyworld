"""Regressão mobile: Atalhos/Drawer → Formação e ações da Mini acessíveis sem rolar."""
import os

from playwright.sync_api import sync_playwright
from e2e_jogador_novo import GAME_PATH, REPO_ROOT, start_static_server


def testar(browser, base, w, h):
    with browser.new_context(viewport={'width': w, 'height': h}, is_mobile=True, has_touch=True) as context:
        p = context.new_page()
        p.set_default_timeout(7000)
        erros = []
        p.on('pageerror', lambda erro: erros.append(str(erro)))
        p.goto(base + GAME_PATH, wait_until='domcontentloaded')
        for seletor in ['[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]']:
            p.locator('#conta-gate ' + seletor).first.tap()
        p.locator('[data-refugio="1"]').wait_for()
        inicial = p.evaluate("""() => {
          const s=window.regiao1.save();
          s.idle.exp.tut.trilha_interativa='concluido';
          s.idle.equipe.push({...s.idle.equipe[0],uid:'qa-gotalume',especie:'Gotalume',nivel:3,elemento:'agua'});
          window.regiaoExp.abrir('descanso');
          return s.idle.formacao.slice();
        }""")

        def formacao():
            return p.evaluate('() => window.regiao1.save().idle.formacao')

        def a_vista(el):
            assert el.evaluate("""e => {
              const r=e.getBoundingClientRect(), ponto=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
              return r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.width > 0 && e.contains(ponto);
            }"""), (w, h, el.bounding_box())

        abrir_atalhos = p.get_by_role('button', name='Atalhos', exact=True)
        abrir_atalhos.tap()
        fechar_atalhos = p.get_by_role('button', name='Fechar atalhos', exact=True)
        a_vista(fechar_atalhos)
        fechar_atalhos.tap()

        abrir_atalhos.tap()
        form_atalho = p.locator('.ref-pop [data-desc-ir="formacao"]')
        a_vista(form_atalho)
        form_atalho.tap()
        p.locator('.formacao-pane').wait_for()
        assert formacao() == inicial
        p.locator('#exp-fechar').tap()

        abrir_atalhos.tap()
        p.locator('.ref-pop [data-desc-ir="menu"]').tap()
        form_menu = p.locator('#modal-menu.aberto #m-formacao')
        a_vista(form_menu)
        form_menu.press('Enter')
        p.locator('.formacao-pane').wait_for()
        assert not p.locator('#modal-menu').is_visible()
        assert formacao() == inicial
        auto = p.locator('.formacao-opcoes summary').get_by_text('Autoformar', exact=True)
        a_vista(auto)
        p.locator('#exp-fechar').focus()
        for _ in range(16):
            if auto.evaluate('e => e === document.activeElement'):
                break
            p.keyboard.press('Tab')
        assert auto.evaluate("e => e === document.activeElement && e.matches(':focus-visible')")
        p.keyboard.press('Enter')
        botao_aplicar = p.locator('[data-form-auto]')
        a_vista(botao_aplicar)
        assert formacao() == inicial
        p.locator('[data-form-fechar-opcoes]').first.tap()
        p.locator('#exp-fechar').tap()

        p.locator('[data-desc-ir="campanhaMini"]').tap()
        p.locator('[data-cm-cap="1"]').first.tap()
        p.locator('[data-cm-fase="1-1"]').tap()
        form_mini = p.locator('[data-cm-formacao]')
        auto_mini = p.locator('[data-cm-auto-formar="1-1"]')
        a_vista(form_mini)
        a_vista(auto_mini)
        form_mini.tap()
        p.locator('.formacao-pane').wait_for()
        assert formacao() == inicial
        p.locator('#exp-fechar').tap()
        assert p.locator('[data-cm-fase="1-1"].sel').is_visible()
        a_vista(auto_mini)
        auto_mini.tap()
        assert p.locator('[data-cm-fase="1-1"].sel').is_visible()
        assert not p.locator('.formacao-pane').is_visible()
        assert 'qa-gotalume' in formacao()
        assert not erros, erros
        print(f'{w}x{h}: atalho, menu, foco, formação intacta ao abrir, auto contextual e retorno à fase')


if __name__ == '__main__':
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'))
            for viewport in [(667, 320), (740, 360)]:
                testar(browser, base, *viewport)
            browser.close()
    finally:
        servidor.shutdown()
