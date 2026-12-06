"""Chromium: apresentação da montaria só fica pronta com todas as texturas."""
import os
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "https://dioh-cpu.github.io/psyworld/"
PAGE = HOST + "confusion/web/teste-quarteirao/qa-montaria.html"
ASSETS = HOST + "assets/characters/montado/brumacervo/"
SHELL = ('<!doctype html><meta charset=utf-8><script type=importmap>'
         '{"imports":{"three":"../vendor/three.module.min.js"}}</script>')


def verificar(browser, width, height):
    for falha in (None, "brumacervo.json", "caminhada-direita.webp"):
        page = browser.new_page(viewport={"width": width, "height": height})
        buscas = []

        def servir(route):
            url = route.request.url
            if url == PAGE:
                return route.fulfill(body=SHELL, content_type="text/html")
            if not url.startswith(HOST):
                return route.abort()
            path = ROOT / urlsplit(url).path.removeprefix("/psyworld/")
            if url.startswith(ASSETS):
                buscas.append(path.name)
            if path.name == falha or not path.is_file():
                return route.fulfill(status=404, body="")
            return route.fulfill(path=str(path), content_type=guess_type(path.name)[0] or "application/octet-stream")

        page.route("**/*", servir)
        page.goto(PAGE)
        valores = page.evaluate("""async () => {
          const { criarDomadorMontado } = await import('./domador-montado.js');
          const { criarCarregadorMontaria, multVelocidade, apresentacaoMontaria } = await import('./regiao1-montaria.js');
          const save = { idle: {} };
          const montar = criarCarregadorMontaria(async ({base, clipes}) => {
            const url = new URL('../../../' + base, location.href);
            const resp = await fetch(new URL(clipes.meta, url));
            return resp.ok ? criarDomadorMontado(url.href, 1.3, await resp.json()) : null;
          });
          const a = apresentacaoMontaria(save);
          const promessa = montar('brumacervo', a);
          const durante = multVelocidade(save);
          const segunda = montar('brumacervo', a);
          const modelo = await promessa;
          const depois = multVelocidade(save, modelo ? 'brumacervo' : null);
          return [durante, depois, segunda === null, montar('brumacervo', a) === null, Boolean(modelo)];
        }""")
        assert valores == [1, 1 if falha else 2, True, True, not falha], (falha, valores)
        assert buscas.count("brumacervo.json") == 1, buscas
        if falha != "brumacervo.json":
            assert len(set(buscas)) == 9, buscas
        page.close()
    print(f"{width}×{height}: texturas reais e fallback de 404 na metadata/folha, sem repetir busca")


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CW_QA_CHROMIUM"), args=["--no-sandbox"])
        for size in [(568, 320), (1280, 720)]:
            verificar(browser, *size)
        browser.close()
