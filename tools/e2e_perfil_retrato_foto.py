"""Perfil: troca para ícone sem apagar foto e preserva a prévia quando POST falha."""
import base64
import os

from playwright.sync_api import expect, sync_playwright
from e2e_jogador_novo import GAME_PATH, REPO_ROOT, start_static_server

PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ZfxkAAAAASUVORK5CYII=")
FOTO = "data:image/png;base64," + base64.b64encode(PNG).decode()


def verificar(browser, base, w, h):
    page = browser.new_page(viewport={"width": w, "height": h}, has_touch=w < 900)
    erros = []
    page.on("pageerror", lambda e: erros.append(str(e)))
    page.route("https://**/*", lambda r: r.abort())
    pedidos = []

    def foto(route):
        pedidos.append(route.request.method)
        route.abort()

    page.route("**/api/perfil-foto", foto)
    page.goto(base + GAME_PATH + "?mapa=C0&testeLocal=1", wait_until="domcontentloaded")
    for sel in ["[data-acao=local]", "[data-ini=Brasinha]", "[data-acao=comecar-local]"]:
        page.locator("#conta-gate " + sel).first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    page.evaluate("""async foto => {
      const save = regiao1.save();
      const { perfilDomadorDe } = await import('./regiao1-perfil-regras.js');
      const p = perfilDomadorDe(save);
      p.foto = {status: 'aprovada', url: foto, motivo: ''};
      p.retrato = 'foto'; save.idle.exp.tut.trilha_interativa = 'concluido';
      regiao1.idleUI.abrirMochila('domador');
    }""", FOTO)
    retrato = page.locator('#domador-card-perfil .dom-retrato-foto img')
    expect(retrato).to_have_attribute("src", FOTO)
    page.locator('#btn-dom-personalizar').click()
    page.locator('[data-icone-id=padrao]').click()
    assert FOTO not in retrato.get_attribute("src")
    assert page.evaluate("regiao1.save().idle.jogador.perfil.foto.status") == "aprovada"
    page.get_by_role('button', name='Usar foto aprovada').click()
    expect(retrato).to_have_attribute("src", FOTO)

    enviar = page.get_by_role('button', name='Enviar para moderação')
    page.locator('#dom-input-foto').set_input_files({"name": "foto.png", "mimeType": "image/png", "buffer": PNG})
    enviar.click()
    expect(page.locator('#dom-foto-msg')).to_contain_text('Entre em uma conta')
    expect(enviar).to_be_enabled()
    assert not pedidos

    page.evaluate("window.confusionConta = {...window.confusionConta, getToken: () => 'token-fixture-local'}")
    enviar.click()
    expect(page.locator('#dom-foto-msg')).to_contain_text('Não foi possível enviar')
    expect(enviar).to_be_enabled()
    assert pedidos == ['POST'], pedidos
    assert page.evaluate("regiao1.save().idle.jogador.perfil.foto.status") == "aprovada"
    assert not erros, erros
    print(f"{w}x{h}: foto/ícone alternam; convidado e falha não simulam moderação", flush=True)
    page.close()


if __name__ == "__main__":
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.environ.get("CW_QA_CHROMIUM"),
                                        args=["--no-sandbox"])
            for dims in [(1280, 720), (568, 320)]:
                verificar(browser, base, *dims)
            browser.close()
    finally:
        servidor.shutdown()
