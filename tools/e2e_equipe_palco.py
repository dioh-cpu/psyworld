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
      for (const [uid,especie] of [['qa-agua','Gotalume'],['qa-planta','Sementil']]){
        save.idle.equipe.push({...titular,uid,especie,arte:undefined});
      }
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
    modal = page.locator('#modal-exp')
    assert modal.get_attribute('data-equipe-elemento') == 'fogo'
    antes = page.evaluate("JSON.stringify(window.regiao1.save().idle.formacao)")
    fundos = {modal.locator('.exp-card').evaluate("x => getComputedStyle(x).backgroundImage")}
    largura_fundo = lambda: modal.evaluate("async el => { const i = new Image(); i.src = getComputedStyle(el).getPropertyValue('--eq-cenario').trim().slice(5,-2); await i.decode(); return i.naturalWidth; }")
    assert largura_fundo() == 1600
    assert '/fundos/fogo.webp' in next(iter(fundos))
    for uid,elemento in [('qa-agua','agua'),('qa-planta','planta'),('qa-abyssar','trevas')]:
        ficha.locator(f'[data-eq-foco="{uid}"]').click()
        assert modal.get_attribute('data-equipe-elemento') == elemento
        fundo = modal.locator('.exp-card').evaluate("x => getComputedStyle(x).backgroundImage")
        assert f'/fundos/{elemento}.webp' in fundo if elemento != 'trevas' else '/observatorio.webp' in fundo
        assert largura_fundo() == 1600 if elemento != 'trevas' else largura_fundo() > 100
        fundos.add(fundo)
    assert len(fundos) == 4 and all('webp' in x for x in fundos), fundos
    assert page.evaluate("JSON.stringify(window.regiao1.save().idle.formacao)") == antes
    assert page.get_by_role('tab', name='Domadores').evaluate("x => getComputedStyle(x).backgroundImage") == 'none'
    assert ficha.locator('[data-eq-hab] .eq-hab-icone svg').count() == 3
    assert ficha.locator('.eq-sheet-stat').count() == 4
    assert ficha.locator('.eq-sheet-stage .eq-gear').count() == 4
    stats = page.evaluate("async () => { const s = window.regiao1.save(), f = (await import('./regiao1-criacao-regras.js')).fichaOnirico(s.idle.equipe.find(x=>x.uid==='qa-abyssar'),s); return [['HP',f.hp],['Ataque',f.ataque],['Defesa',f.defesa],['Velocidade',f.velocidade]].map(([n,v])=>[n,v.toLocaleString('pt-BR')]); }")
    for stat, valor in stats:
        assert ficha.locator('.eq-sheet-stat').filter(has_text=stat).locator('b').inner_text() == valor
    assert ficha.locator('h3').first.inner_text() == 'Abyssar'
    assert ficha.locator('.em-foco [data-eq-foco="qa-abyssar"]').count() == 1
    page.wait_for_function("""() => document.querySelector('[data-eq-enquadrar] img')?.naturalWidth > 0""")
    tela = ficha.evaluate("""root => {
      const box = q => root.querySelector(q).getBoundingClientRect();
      const esquerda=box('.eq-sheet-left'), palco=box('.eq-sheet-stage'), direita=box('.eq-sheet-roster');
      const arte=box('.eq-sheet-art'), filtros=box('.eq-filtros-menu > summary');
      return {boxes:[esquerda,palco,direita,arte,filtros].map(r=>r.toJSON()),vw:innerWidth,vh:innerHeight,scroll:[root.scrollWidth,root.clientWidth],ok:esquerda.right <= palco.left+1 && palco.right <= direita.left+1 &&
        direita.right <= innerWidth && arte.height > 120 && arte.bottom <= innerHeight+1 && filtros.bottom <= innerHeight && filtros.top >= 0 && root.scrollWidth <= root.clientWidth+1};
    }""")
    assert tela["ok"], tela
    assert ficha.locator('.eq-sheet-stage').evaluate("""root => {
      const stage = root.getBoundingClientRect();
      return [...root.querySelectorAll('.eq-gear')].every((gear) => {
        const r = gear.getBoundingClientRect();
        const alvo = document.elementFromPoint(r.x + r.width/2,r.y + r.height/2);
        return r.left >= stage.left-1 && r.right <= stage.right+1 && r.top >= stage.top-1 && r.bottom <= stage.bottom+1 && gear.contains(alvo);
      });
    }""")
    if width >= 844:
        assert ficha.locator('.eq-sheet-left').evaluate("""root =>
          root.querySelector('.eq-hab-lista li:last-child').getBoundingClientRect().bottom <= root.getBoundingClientRect().bottom - 4
        """)
    assert not ficha.locator('[data-eq-vaga], [data-eq-tirar]').count()
    assert ficha.locator('.eq-hab-lista li').count() > 0
    habilidades = page.evaluate("""async () => {
       const save=window.regiao1.save(), m=save.idle.equipe.find(x=>x.uid==='qa-abyssar');
       const {fichaOnirico}=await import('./regiao1-criacao-regras.js');
       return fichaOnirico(m,save).habilidades.map(h=>h.nome);
    }""")
    assert all(h in ficha.locator('.eq-hab-lista').inner_text() for h in habilidades)
    filtros = ficha.locator('.eq-filtros-menu')
    filtros.locator('summary').click()
    filtros.locator('[data-eq-filtro="tier"]').select_option('5')
    assert filtros.evaluate('el => el.open')
    assert ficha.locator('[data-eq-foco]').count() == 1
    assert ficha.locator('[data-eq-foco="qa-abyssar"]').is_visible()
    filtros.locator('[data-eq-filtro="tier"]').select_option('')
    assert ficha.locator('[data-eq-foco]').count() == 4
    if width >= 844:
        assert ficha.locator('.eq-sheet-roster').evaluate("""root =>
          root.querySelector('.eq-col:last-child').getBoundingClientRect().bottom <= root.getBoundingClientRect().bottom - 4
        """)
    filtros.locator('summary').click()
    if arquivo := os.getenv("QA_EQUIPE_CAPTURA_DIR"):
        page.screenshot(path=f"{arquivo}/equipe-{width}x{height}.png")
    assert not ficha.locator('.eq-leitura-ficha').count()
    ficha.locator('.eq-col.em-foco .eq-col-ficha').click()
    p = page.locator('.equipe-pocoes [data-eq-pocao="pocao_xp_p"]')
    assert p.is_visible() and '+80 XP' in p.get_attribute('title')
    assert page.get_by_role('button', name='Equipamentos e relíquias').is_visible()
    assert page.locator('.eq-gerenciar [data-eq-tier-up="qa-abyssar"]').is_visible()
    assert not erros, erros
    print(f"{width}×{height}: habilidades, palco, filtros, formação separada, ficha e poções")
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
