"""Valida a aba Fusão pela rota de jogador novo, com coleção descartável."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, GAME_PATH, start_static_server


def testar(browser, base, largura, altura, saida=None):
    p = browser.new_page(viewport={"width": largura, "height": altura},
                         is_mobile=largura < 1000, has_touch=largura < 1000)
    p.set_default_timeout(12000)
    erros = []
    p.on("pageerror", lambda e: erros.append(str(e)))
    p.goto(base + GAME_PATH, wait_until="domcontentloaded")
    for seletor in ('[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]'):
        p.locator(f"#conta-gate {seletor}").first.click()
    p.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    p.evaluate("""() => {
      const s = window.regiao1.save();
      s.idle.exp.tut.trilha_interativa = 'concluido';
      s.recompensas.gold = 20000;
      for (let i=0; i<5;i++) s.idle.equipe.push({uid:'qa-mentinho'+i,especie:'Mentinho',tier:1,nivel:i+1,estrelas:1});
      s.idle.equipe.push({uid:'qa-manguito',especie:'Manguito',tier:3,nivel:9,estrelas:2});
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
    }""")
    p.locator('[data-desc-ir="torres"]').first.click()
    p.get_by_role("tab", name="Fusão", exact=True).click()
    painel = p.locator(".fus-painel")
    painel.wait_for()
    dica = p.get_by_role("button", name="Entendi ✓")
    if dica.first.is_visible():
        dica.first.click()
    assert painel.locator(".fus-slot[data-vazio]").count() == 4
    esquerda = painel.locator(".fus-selecao").bounding_box()
    direita = painel.locator(".fus-colecao").bounding_box()
    assert esquerda["x"] + esquerda["width"] <= direita["x"] and direita["x"] + direita["width"] <= largura
    busca = painel.get_by_role("searchbox", name="Espécie")
    busca.press_sequentially("mentinho")
    assert busca.input_value() == "mentinho" and busca.evaluate("e=>e===document.activeElement")
    assert painel.locator(".fus-inventario button").count() == 5, painel.locator(".fus-inventario button").all_text_contents()
    painel.get_by_label("Tier").select_option("3")
    assert painel.locator(".fus-inventario button").count() == 0
    painel.get_by_label("Tier").select_option("1")
    painel.get_by_label("Elemento").select_option("planta")
    mais_filtros = painel.locator("[data-fus-filtros-mais]")
    if mais_filtros.is_visible():
        mais_filtros.click()
    painel.get_by_label("Nível", exact=True).select_option("4")
    assert painel.locator(".fus-inventario button").count() == 1
    painel.get_by_label("Nível", exact=True).select_option("")
    painel.get_by_label("Ordenar nível").select_option("alto")
    assert painel.locator(".fus-inventario button").first.get_attribute("data-fus-item") == "qa-mentinho4"
    for i in (1, 2, 3, 4):
        painel.locator(f'.fus-inventario [data-fus-item="qa-mentinho{i}"]').click()
    assert painel.locator(".fus-slot[data-vazio]").count() == 0
    p.wait_for_function("document.querySelector('.fus-slot img')?.naturalWidth>0")
    if mais_filtros.is_visible():
        mais_filtros.click()
    if saida:
        saida.mkdir(parents=True, exist_ok=True)
        body = p.locator("#exp-corpo")
        body.evaluate("e=>{e.scrollTop=0}")
        if altura < 450:
            p.locator(".fus-layout").evaluate("e => e.scrollIntoView({block:'start'})")
        p.screenshot(path=str(saida / f"fusao-{largura}x{altura}.png"))
    painel.get_by_role("button", name="Revisar fusão").click()
    assert p.evaluate("regiao1.save().recompensas.gold") == 20000
    painel.get_by_role("button", name="Confirmar fusão", exact=True).click()
    painel.locator("[data-fus-resultado]").wait_for()
    assert p.evaluate("""() => {
      const s=regiao1.save(), uids=s.idle.equipe.map(m=>m.uid);
      return s.recompensas.gold === 15000 && uids.includes('qa-mentinho0')
        && !uids.some(u=>/^qa-mentinho[1-4]$/.test(u))
        && s.idle.equipe.filter(m=>m.origem==='fusao').length===1;
    }""")
    assert not erros, erros
    print(f"{largura}x{altura}: quatro UIDs, filtros, arte, confirmação e débito único", flush=True)
    p.close()


if __name__ == "__main__":
    srv, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"))
            for w, h in ((1600, 720), (844, 390), (667, 320)):
                testar(b, base, w, h, Path(os.environ["QA_FUSAO_SAIDA"]) if os.environ.get("QA_FUSAO_SAIDA") else None)
            b.close()
    finally:
        srv.shutdown()
