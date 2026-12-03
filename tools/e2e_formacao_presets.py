"""Valida a Formação pelo Refúgio, inclusive arrastar com mouse e toque real."""
import os

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server


def pos(locator):
    r = locator.bounding_box()
    return r["x"] + r["width"] / 2, r["y"] + r["height"] / 2


def arrastar(page, origem, destino, toque):
    origem.scroll_into_view_if_needed()
    destino.scroll_into_view_if_needed()
    x, y = pos(origem)
    fim_x, fim_y = pos(destino)
    if not toque:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(fim_x, fim_y, steps=12)
        page.mouse.up()
        return
    assert page.evaluate("""([x,y,X,Y]) =>
      Boolean(document.elementFromPoint(x,y)?.closest('[data-form-puxador]')) &&
      Boolean(document.elementFromPoint(X,Y)?.closest('[data-form-vaga],[data-form-colecao]'))""",
                         [x, y, fim_x, fim_y]), (x, y, fim_x, fim_y)
    cdp = page.context.new_cdp_session(page)
    def enviar(tipo, pontos):
        cdp.send("Input.dispatchTouchEvent", {"type": tipo, "touchPoints": pontos})
    enviar("touchStart", [{"x": x, "y": y}])
    for n in range(1, 9):
        enviar("touchMove", [{"x": x + (fim_x - x) * n / 8, "y": y + (fim_y - y) * n / 8}])
    enviar("touchEnd", [])
    cdp.detach()


def verificar(browser, base, width, height, toque):
    page = browser.new_page(viewport={"width": width, "height": height}, is_mobile=toque, has_touch=toque)
    page.set_default_timeout(11000)
    erros = []
    page.on("pageerror", lambda erro: erros.append(str(erro)))
    page.goto(base + "/confusion/web/teste-quarteirao/regiao1.html", wait_until="domcontentloaded")
    for seletor in ['[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]']:
        page.locator("#conta-gate " + seletor).first.click()
    page.locator('[data-refugio="1"]').wait_for()
    page.evaluate("""() => {
      const s=window.regiao1.save(), membro=s.idle.equipe[0];
      s.idle.equipe = [['f1','Brasinha','fogo',30],['f2','Brasinha','fogo',15],['p1','Sementil','planta',10],
        ['p2','Sementil','planta',7],['a1','Gotalume','agua',95]].map(([uid,especie,elemento,nivel]) => ({...membro,uid,especie,elemento,nivel}));
      s.idle.formacao=['f1',null,null,null];
      s.idle.exp.tut.trilha_interativa='concluido';
      window.regiao1.salvar();
      window.regiaoExp.abrir('descanso');
    }""")
    entrada = page.locator('[data-desc-ir="formacao"]')
    entrada.click()
    pane = page.locator(".formacao-pane")
    slots = pane.locator("[data-form-vaga]")
    busca = pane.locator("[data-form-busca]")
    formacao = lambda: page.evaluate("window.regiao1.save().idle.formacao")
    def espera_formacao(esperada):
        page.wait_for_function("(esperada) => JSON.stringify(window.regiao1.save().idle.formacao) === JSON.stringify(esperada)", arg=esperada)
    def time(nome):
        pane.locator(".formacao-opcoes details:nth-child(2) summary").click()
        pane.locator("[data-form-nome-preset]").fill(nome)
        pane.locator("[data-form-salvar-preset]").click()

    assert pane.locator("[data-form-detalhes]").count() == 0
    slots.nth(0).click()
    assert pane.locator("[data-form-detalhes]").get_attribute("data-form-detalhes") == "f1"
    assert formacao() == ["f1", None, None, None]
    time("Solo")
    busca.fill("Brasinha")
    arrastar(page, pane.locator('[data-form-uid="f2"] [data-form-puxador]'), slots.nth(1), toque)
    espera_formacao(["f1", "f2", None, None])
    slots.nth(1).click()
    pane.locator("[data-form-detalhes]").click()
    assert page.locator('[data-eq-foco="f2"]').get_attribute("aria-pressed") == "true"
    assert page.locator('[data-eq-reliquias-uid="f2"]').count() >= 4
    assert "15" in page.locator(".eq-sheet-left span.eq-ident").inner_text()
    assert formacao() == ["f1", "f2", None, None]
    page.locator("#exp-fechar").click()
    arrastar(page, slots.nth(1).locator('[data-form-puxador]'), pane.locator("[data-form-colecao] h3"), toque)
    espera_formacao(["f1", None, None, None])
    pane.locator(".formacao-opcoes details:nth-child(1) summary").click()
    pane.locator('[data-form-elemento="1"]').select_option("fogo")
    pane.locator('[data-form-minimo="1"]').select_option("2")
    pane.locator('[data-form-elemento="2"]').select_option("planta")
    pane.locator('[data-form-minimo="2"]').select_option("2")
    pane.locator("[data-form-auto]").click()
    espera_formacao(["f1", "f2", "p1", "p2"])
    time("Missão Fogo e Planta")
    page.reload(wait_until="domcontentloaded")
    entrada.click()
    pane.locator(".formacao-opcoes details:nth-child(2) summary").click()
    pane.locator("[data-form-preset]").select_option("Solo")
    pane.locator("[data-form-aplicar]").click()
    espera_formacao(["f1", None, None, None])
    pane.locator(".formacao-opcoes details:nth-child(2) summary").click()
    pane.locator("[data-form-preset]").select_option("Missão Fogo e Planta")
    pane.locator("[data-form-aplicar]").click()
    espera_formacao(["f1", "f2", "p1", "p2"])
    assert len(page.evaluate("window.regiao1.save().idle.equipe")) == 5
    arrastar(page, slots.nth(1).locator('[data-form-puxador]'), slots.nth(0), toque)
    espera_formacao(["f2", "f1", "p1", "p2"])
    assert not erros, erros
    print(f"{width}×{height}: detalhes do UID exato / arraste / duas quotas / dois times após recarregar")
    page.close()


if __name__ == "__main__":
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"))
            verificar(browser, base, 1280, 720, False)
            verificar(browser, base, 844, 390, True)
            verificar(browser, base, 667, 300, True)
            browser.close()
    finally:
        servidor.shutdown()
