"""Valida formação, coleção e volta à Mini nas telas de computador e celular."""
import os

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, width, height):
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=width < 1000, has_touch=width < 1000)
    page.set_default_timeout(12000)
    erros = []
    page.on("pageerror", lambda erro: erros.append(str(erro)))
    page.goto(base + "/confusion/web/teste-quarteirao/regiao1.html", wait_until="domcontentloaded")
    for selector in ['[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]']:
        page.locator('#conta-gate ' + selector).first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    esperado = page.evaluate("""() => {
      const s=window.regiao1.save(), titular=s.idle.equipe[0];
      s.idle.equipe.push({...titular,uid:'qa-abyssar',especie:'Abyssar',nivel:10,xp:980,
        formaFase:3,tier:5,raridade:5,arte:'assets/confusion/interface/eventos/halloween/oniricos/abyssar/03-capa.png'});
      for(let i=0;i<110;i++) s.idle.equipe.push({...titular,uid:'qa-brasinha-'+i});
      s.idle.formacao = [titular.uid,null,null,null];
      s.idle.exp.tut.trilha_interativa='concluido';
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
      return JSON.parse(JSON.stringify(s.idle.equipe));
    }""")
    page.locator('[data-desc-ir="formacao"]').click()
    pane = page.locator('.formacao-pane')
    pane.wait_for()
    vaga = lambda n: pane.locator(f'[data-form-vaga="{n}"]')
    remover = pane.locator('[data-form-remover]')
    busca = pane.locator('[data-form-busca]')
    assert remover.is_disabled()
    for control in [vaga(i) for i in range(4)] + [remover, busca]:
        box = control.bounding_box()
        assert 0 <= box['x'] < box['x']+box['width'] <= width, (width,box)
        assert 0 <= box['y'] < box['y']+box['height'] <= height, (height,box)
    busca.fill('Ábyssar')
    assert pane.locator('[data-form-uid]:visible').count() == 1
    pane.locator('[data-form-uid="qa-abyssar"]').click()
    assert 'Abyssar' in vaga(0).inner_text() and remover.is_disabled()
    assert page.evaluate('window.regiao1.save().idle.equipe') == esperado
    busca.fill('')
    vaga(1).click()
    pane.locator('[data-form-uid][data-form-nome="Brasinha"]').first.click()
    assert 'Brasinha' in vaga(1).inner_text() and remover.is_enabled()
    # Clicar em um membro de outra vaga faz a troca sem excluir ninguém.
    pane.locator('[data-form-uid="qa-abyssar"]').click()
    assert 'Brasinha' in vaga(0).inner_text() and 'Abyssar' in vaga(1).inner_text()
    remover.click()
    assert 'Vazia' in vaga(1).inner_text() and remover.is_disabled()
    assert page.evaluate('window.regiao1.save().idle.equipe') == esperado
    page.locator('#exp-fechar').click()
    page.locator('[data-refugio="1"]').wait_for()
    page.reload(wait_until='domcontentloaded')
    page.locator('[data-refugio="1"]').wait_for()
    assert page.evaluate('window.regiao1.save().idle.formacao') == [esperado[0]['uid'],None,None,None]
    assert [o['uid'] for o in page.evaluate('window.regiao1.save().idle.equipe')] == [o['uid'] for o in esperado]
    page.locator('[data-desc-ir="campanhaMini"]').first.click()
    page.locator('[data-cm-cap="1"]').first.click()
    page.locator('[data-cm-fase="1-2"]').click()
    formacao_mini = page.locator('[data-cm-formacao]')
    formacao_mini.click()
    pane.wait_for()
    page.locator('#exp-fechar').click()
    formacao_mini.wait_for()
    assert page.locator('[data-cm-fase="1-2"].sel').is_visible()
    assert not pane.is_visible() and not erros, erros
    print(f'{width}x{height}: controles à vista, filtro, troca solo, remoção da vaga e volta à Mini')
    page.close()


if __name__ == '__main__':
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'))
            for dimensoes in [(1280,720), (844,390), (667,300)]:
                verificar(browser, base, *dimensoes)
            browser.close()
    finally:
        servidor.shutdown()
