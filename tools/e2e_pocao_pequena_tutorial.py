"""Valida a Poção XP pequena da 1-1 pela ficha no navegador."""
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
    page.locator("#conta-gate.vis").wait_for()
    page.locator('#conta-gate [data-acao="local"]').first.click()
    page.locator('#conta-gate [data-ini="Brasinha"]').click()
    page.locator('#conta-gate [data-acao="comecar-local"]').click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    estado = page.evaluate("""async () => {
      const {concluirFaseCampanhaMini} = await import('./regiao1-campanha-mini-regras.js');
      const {xpTotal} = await import('./regiao1-progressao.js');
      const save = window.regiao1.save(), titular = save.idle.equipe[0];
      // Vitória simulada pelas regras reais, sem depender do RNG de combate.
      // O alvo da poção é um Onírico nível 5 da coleção que não lutou.
      const alvo = {...titular, uid:'qa-pocao-nv5', especie:'Gotalume', nivel:5, xp:xpTotal(5)+24};
      save.idle.equipe.push(alvo);
      save.idle.formacao = [titular.uid, null, null, null];
      const resultado = concluirFaseCampanhaMini(save, '1-1',
        {fim:'vitoria', aliados:[{hp:1, classe:'guerreiro', elemento:'fogo'}]},
        {batalhaId:'qa-vitoria-pocao', rng:() => .99});
      save.idle.exp.tut.trilha_interativa = 'pocao';
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
      return [resultado.venceu, resultado.premios.pocoes.pocao_xp_p, alvo.nivel, alvo.xp];
    }""")
    assert estado == [True, 1, 5, 244], estado
    page.locator('.trilha-interativa [data-desc-ir="equipe"]').click()
    page.locator('[data-ficha-abrir="qa-pocao-nv5"]').first.click()
    item = page.locator('[data-eq-pocao="pocao_xp_p"][data-eq-pocao-alvo="qa-pocao-nv5"]:visible').first
    if not item.is_visible():
        page.locator('[data-eq-pocoes-toggle]:visible').first.click()
    assert '+80 XP' in item.get_attribute('title')
    item.click()
    depois = page.evaluate("""() => {
      const s = window.regiao1.save(), u = s.idle.equipe.find(entry => entry.uid === 'qa-pocao-nv5');
      return [u.nivel, u.xp, s.idle.hw.pocoes.pocao_xp_p, s.idle.exp.tut.trilha_interativa];
    }""")
    # Conta nova começa com 10 poções pequenas (#361); a da 1-1 é a que foi usada.
    assert depois == [6, 324, 10, 'concluido'] and not erros, (depois, erros)
    print(f"{width}×{height}: XP da poção 80; nível 5 → 6, 24 XP preservados, tutorial concluído")
    page.close()

def main():
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"))
            for dimensoes in [(1280, 720), (844, 390), (740, 360)]:
                verificar(b, base, *dimensoes)
            b.close()
    finally:
        servidor.shutdown()

if __name__ == '__main__':
    main()
