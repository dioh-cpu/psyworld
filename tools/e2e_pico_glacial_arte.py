"""Pico Glacial: imagem real decodificada na prévia e na arena, sem tocar no save do jogador."""
import os

from playwright.sync_api import sync_playwright, expect
from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, largura, altura):
    page = browser.new_page(viewport={'width': largura, 'height': altura}, has_touch=largura < 1000)
    page.goto(base + '/confusion/web/teste-quarteirao/regiao1.html', wait_until='domcontentloaded')
    for sel in ['[data-acao=local]', '[data-ini=Gotalume]', '[data-acao=comecar-local]']:
        page.locator('#conta-gate ' + sel).click()
    page.evaluate("""() => {
        window.regiao1.save().idle.exp.tut.trilha_interativa='concluido';
        document.body.classList.remove('cw-primeira-entrada');
    }""")
    page.locator('#modal-exp [data-desc-ir=calaboucos]').click()
    page.locator('[data-cal-id="pico-glacial"]').click()
    chefe = page.locator('.cal-dg-inimigo[data-chefe]')
    expect(chefe).to_contain_text('Hidra Gélida')
    expect(chefe).to_contain_text('Nv. 19 · Gelo')
    expect(page.locator('.cal-dg-inimigo:not([data-chefe])')).to_have_count(2)
    expect(page.locator('.cal-dg-inimigo:not([data-chefe])').first).to_contain_text('Cervomusgo')

    def decodificar(img):
        img.scroll_into_view_if_needed()
        return img.evaluate("""async el => {
            await el.decode();
            return {src:el.currentSrc,naturalWidth:el.naturalWidth,naturalHeight:el.naturalHeight};
        }""")
    previa = decodificar(chefe.locator('img[data-cal-retrato]'))
    assert previa['src'].endswith('/assets/monsters/serpe-do-abismo/sprite-front.png')
    assert (previa['naturalWidth'],previa['naturalHeight']) == (1536,864)
    page.locator('[data-cal-lutar="pico-glacial:1"]').click()
    arena = page.locator('#tela-batalha [data-especie="Hidra Gélida"]')
    expect(arena).to_be_visible()
    figura = arena.locator('.un-fig img')
    assert decodificar(figura) == previa
    assert figura.evaluate("el => new DOMMatrix(getComputedStyle(el).transform).a") < 0
    expect(arena.locator('[title="Arte pendente"]')).to_have_count(0)
    estado = page.evaluate("""() => {
       const u=window.regiaoExp.tela.batalha().inimigos[0]; return [u.especie,u.nivel,u.elemento,u.chefe];
    }""")
    assert estado == ['Hidra Gélida',19,'gelo',True]
    print(f'{largura}×{altura}: Pico Glacial 1, imagem 1536×864 decodificada na prévia e cena, chefe voltado ao aliado')
    page.close()


if __name__ == '__main__':
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or None)
            for largura, altura in [(1577,872),(740,360)]:
                verificar(browser,base,largura,altura)
            browser.close()
    finally:
        server.shutdown()
