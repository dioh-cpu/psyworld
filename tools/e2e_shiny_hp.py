"""Chromium: a estrela fica à direita do HP só para Brilhantes, em ambos os lados."""
import os
from pathlib import Path
from mimetypes import guess_type
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ENTRY = "https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/"


def servir(route):
    url = urlsplit(route.request.url)
    if url.hostname != "dioh-cpu.github.io" or not url.path.startswith("/psyworld/"):
        return route.abort()
    if url.path.endswith("/qa-shiny-hp.html"):
        return route.fulfill(body="<!doctype html><meta charset=utf-8>", content_type="text/html")
    asset = ROOT / url.path.removeprefix("/psyworld/")
    if not asset.is_file():
        return route.fulfill(status=404, body="")
    return route.fulfill(path=str(asset), content_type=guess_type(asset.name)[0] or "application/octet-stream")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CW_QA_CHROMIUM") or None,
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    for w, h in [(740, 360), (1280, 720)]:
        page = browser.new_page(viewport={"width": w, "height": h}, has_touch=w < 900)
        page.route("**/*", servir)
        page.goto(ENTRY + "qa-shiny-hp.html")
        for novo in [False, True]:
            page.evaluate("""async (novo) => {
                window.qaShinyArena?.encerrarSilencioso();
                document.querySelector('#tela-batalha')?.remove();
                document.querySelector('#tela-ind')?.remove();
                const { criarTelaBatalha } = await import('./regiao1-batalha-tela.js');
                window.qaShinyArena = criarTelaBatalha();
                window.qaShinyArena.abrir({
                    titulo: 'Mini QA', campanhaMini: true, previaHudMini302: novo, auto: false,
                    regiao: 2, semShiny: true, semente: 42,
                    aliados: [{ especie: 'Gotalume', nivel: 8, shiny: true }, { especie: 'Brasinha', nivel: 8 }],
                    inimigos: [['Tatuveludo', 8, 'terra', { brilhante: true }], ['Cobrabúfalo', 8, 'neutro']],
                });
            }""", novo)
            arena = page.locator("#tela-batalha")
            assert arena.locator(".un-shiny").count() == 2
            for lado in ["a", "i"]:
                assert arena.locator(f".un.{lado}:not([data-brilhante]) .un-shiny").count() == 0
                star = arena.locator(f".un.{lado} .un-pv + .un-shiny")
                assert star.is_visible() and star.inner_text() == "★"
                assert star.get_attribute("aria-label") == "Brilhante"
                assert star.evaluate("""s => {
                    const r = s.getBoundingClientRect(), hp = s.previousElementSibling.querySelector(".un-hp").getBoundingClientRect();
                    return hp.width > 15 && r.left >= hp.right && r.right <= innerWidth &&
                           r.top >= 0 && r.bottom <= innerHeight && r.top <= (hp.top + hp.height / 2) &&
                           r.bottom >= (hp.top + hp.height / 2);
                }""")
        print(w, h, "aliado e inimigo: estrela após HP, sem marca nos normais, nos dois layouts", flush=True)
        page.close()
    browser.close()
