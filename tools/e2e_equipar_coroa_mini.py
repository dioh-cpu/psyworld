"""Valida a relíquia de uma vitória real 1-5 (RNG fixado) nos dois acessos da interface."""
import os

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, width, height):
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=width < 1000, has_touch=width < 1000)
    page.set_default_timeout(12000)
    erros = []
    page.on("pageerror", lambda e: erros.append(str(e)))
    page.goto(base + "/confusion/web/teste-quarteirao/regiao1.html", wait_until="domcontentloaded")
    for seletor in ['#conta-gate [data-acao="local"]', '#conta-gate [data-ini="Brasinha"]',
                    '#conta-gate [data-acao="comecar-local"]']:
        page.locator(seletor).first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()

    # Usa as regras de premiação das fases, não injeta a coroa esperada no save.
    infos = page.evaluate("""async () => {
      const s = window.regiao1.save(), inicial = s.idle.equipe[0];
      const { concluirFaseCampanhaMini } = await import('./regiao1-campanha-mini-regras.js');
      const { concederReliquia } = await import('./regiao1-reliquias-regras.js');
      for (let i = 0; i < 12; i++) s.idle.equipe.push({...inicial, uid:'qa-extra-'+i});
      s.idle.equipe.push({...inicial, uid:'qa-planta', especie:'Sementil', elemento:'planta', arte:undefined});
      for (let i = 0; i < 43; i++) concederReliquia(s, {elemento:'fogo', parte:'coroa', rng:()=>0});
      const soma = {fim:'vitoria', aliados:[{hp:1, classe:'guerreiro', elemento:'fogo'}]};
      const premios = [1,2,3,4,5].map(i => concluirFaseCampanhaMini(s, '1-'+i, soma, {batalhaId:'qa-mini-'+i, rng:()=>0}).premios);
      const [rel] = premios[4].reliquias;
      s.idle.exp.tut.trilha_interativa = 'concluido';
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
      return {uid:inicial.uid, rel, sem:premios.slice(0,4).map(p => p.reliquias.length), bolsa:s.idle.reliquias.bolsa.length};
    }""")
    assert infos['sem'] == [0, 0, 0, 0] and infos['bolsa'] == 44, infos
    coroa = infos['rel']
    assert (coroa['parte'], coroa['elemento'], coroa['fonte'], coroa['raridade']) == ('coroa', 'planta', 'cm:1-5', 'comum'), coroa

    page.locator('[data-desc-ir="equipe"]').first.click()
    page.locator('.eq-sheet-stage [data-eq-reliquias-parte="coroa"]').click()
    modal = page.locator('#modal-exp[data-tela="reliquias"]')
    modal.wait_for()
    alvos = modal.locator('select[data-rel-alvo]')
    assert alvos.locator('option').count() == 14
    assert alvos.input_value() == infos['uid']
    assert 'btn-pri' in modal.locator('[data-rel-fparte="coroa"]').get_attribute('class')
    rows = modal.locator('[data-rel-item]')
    assert rows.count() == 40 and rows.first.get_attribute('data-rel-item') == coroa['id']
    item = rows.first
    equipar = item.get_by_role('button', name='Equipar', exact=True)
    assert equipar.is_disabled()
    assert item.get_by_text('Só equipa em Oníricos de Planta.').is_visible()
    selecionar = item.get_by_role('button', name='Selecionar Sementil')
    selecionar.tap() if width < 1000 else selecionar.click()
    assert alvos.input_value() == 'qa-planta'
    assert not page.evaluate("window.regiao1.save().idle.reliquias.equipadas['qa-planta']?.coroa")
    assert equipar.is_enabled()
    equipar.tap() if width < 1000 else equipar.click()
    assert page.evaluate("window.regiao1.save().idle.reliquias.equipadas['qa-planta'].coroa") == coroa['id']

    page.locator('.btn-voltar-refugio').click()
    page.locator('[data-desc-ir="reliquias"]').first.click()
    modal.wait_for()
    assert alvos.input_value() == 'qa-planta'
    assert item.get_by_role('button', name='Equipada').is_disabled()
    modal.get_by_role('button', name='Mostrar mais relíquias').click()
    assert rows.count() == 44
    assert not erros, erros
    print(f'{width}×{height}: coroa real 1-5, filtro correto, escolha compatível >12, equipar e rever pela bolsa')
    page.close()


def main():
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'))
            for dimensoes in [(1280,720), (844,390), (667,375)]:
                verificar(browser, base, *dimensoes)
    finally:
        servidor.shutdown()


if __name__ == '__main__':
    main()
