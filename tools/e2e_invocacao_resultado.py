"""Open ten actual permanent result cards and confirm distinct duplicate UIDs."""
import os
import re
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import expect, sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server


def check(browser, base, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=width < 900, is_mobile=width < 900)
    page.set_default_timeout(12000)
    page.add_init_script("localStorage.setItem('cw_fx_reduzir','true');")
    page.route("https://**/*", lambda r: r.abort())
    page.route("**/api/confusion-config", lambda r: r.fulfill(json={"enabled": False}))
    def media(route):
        relative = urlparse(route.request.url).path.lstrip("/")
        if not re.search(r"/(?:elenco/|moldura-t[1-5]\.|reinos/[^/]+/oniricos/|monsters/)", "/" + relative):
            return route.abort()
        file = REPO_ROOT / relative
        if not file.exists() and (fallback := os.environ.get("INV_REPO_ASSETS")):
            file = Path(fallback) / relative
        if not file.exists():
            return route.abort()
        route.fulfill(path=str(file), content_type="image/webp" if file.suffix == ".webp" else "image/png")
    page.route(re.compile(r"/assets/.*\.(?:png|webp|gif|jpe?g|mp4|webm|ogg|mp3)(?:\?.*)?$"), media)
    page.goto(base + "/confusion/web/teste-quarteirao/regiao1.html?mapa=C0", wait_until="domcontentloaded")
    for selector in ['[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]']:
        page.locator('#conta-gate ' + selector).first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    page.evaluate("""() => {
      const save = window.regiao1.save();
      save.idle.exp.tut.trilha_interativa = 'concluido'; save.idle.exp.tickets = 10;
      Math.random = () => .01;
    }""")
    page.locator('#modal-exp [data-desc-ir="oniricos"]').click()
    page.locator('#modal-exp [data-invocar="10"]').click()
    page.locator('[data-pular="1"]').click()
    page.locator('[data-fim="1"]').click()
    lote = page.locator(".inv-lote")
    cartas = lote.locator("[data-inv-resultado-uid]")
    expect(cartas).to_have_count(10)
    quantidade = page.evaluate("window.regiao1.save().idle.equipe.length")
    assert quantidade == 11
    uids = cartas.evaluate_all("ns => ns.map(n=>n.dataset.invResultadoUid)")
    assert len(set(uids)) == 10
    assert cartas.evaluate_all("ns => new Set(ns.map(x=>x.getBoundingClientRect().top)).size") == 2
    assert cartas.evaluate_all("ns => ns.every(n=>n.clientWidth>=105 && n.querySelectorAll('.inv-lote-moldura').length===1)")
    if os.environ.get("INV_REPO_ASSETS"):
        cartas.last.scroll_into_view_if_needed()
        page.wait_for_function("Array.from(document.querySelectorAll('.inv-lote-grade .inv-lote-moldura')).every(im=>im.complete&&im.naturalWidth>0&&im.src.includes('/molduras-tier/'))")
    dupla = cartas.evaluate_all("""ns => {
      const a=ns[0], b=ns.slice(1).find(n=>n.querySelector('b').textContent===a.querySelector('b').textContent);
      return [a.dataset.invResultadoUid,b.dataset.invResultadoUid];
    }""")
    page.evaluate("uid => window.regiao1.save().idle.equipe.find(m=>m.uid===uid).nivel=19", dupla[1])
    if saida := os.environ.get("INV_SHOTS"):
        lote.scroll_into_view_if_needed()
        page.screenshot(path=str(Path(saida) / f"invocacao-{width}x{height}.png"))
    for i, uid in enumerate(dupla):
        carta = lote.locator(f'[data-inv-resultado-uid="{uid}"]')
        carta.press('Enter') if i == 0 else carta.click()
        ficha = lote.locator(f'[data-inv-ficha-uid="{uid}"]')
        expect(ficha).to_contain_text('Nível 1 ·' if i == 0 else 'Nível 19 ·')
        expect(ficha.locator('dt')).to_have_text(['HP','ATQ','DEF','VEL'])
        expect(ficha.locator('.inv-lote-habilidades li').first).to_be_visible()
        voltar = lote.locator('[data-inv-resultado-voltar]')
        expect(voltar).to_be_focused()
        voltar.click()
        expect(carta).to_be_focused()
        expect(cartas).to_have_count(10)
    assert page.evaluate("window.regiao1.save().idle.equipe.length") == quantidade
    assert cartas.evaluate_all("ns=>ns.map(n=>n.dataset.invResultadoUid)") == uids
    print(f"{width}×{height}: lote ×10 em 5×2, moldura única e ficha de dois UIDs da mesma espécie.")
    page.close()


if __name__ == "__main__":
    srv, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE", "/usr/bin/chromium"),
                                        args=["--disable-dev-shm-usage", "--disable-gpu"])
            for size in [(1516, 857), (740, 360)]:
                check(browser, base, *size)
            browser.close()
    finally:
        srv.shutdown()
