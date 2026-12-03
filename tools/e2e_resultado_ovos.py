"""Confere que o resultado não desenha ovos a mais do que a mochila recebeu."""
from __future__ import annotations

import os
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://dioh-cpu.github.io/psyworld/"
PAGE = BASE + "confusion/web/teste-quarteirao/qa-resultado-ovos.html"


def serve(route):
    url = urlsplit(route.request.url)
    if route.request.url == PAGE:
        return route.fulfill(content_type="text/html", body="<!doctype html><meta charset=utf-8>")
    if url.hostname != "dioh-cpu.github.io" or not url.path.startswith("/psyworld/"):
        return route.abort()
    path = ROOT / url.path.removeprefix("/psyworld/")
    return (route.fulfill(path=str(path), content_type=guess_type(path.name)[0] or "text/javascript")
            if path.is_file() else route.fulfill(status=404, body=""))


with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.environ.get("CW_QA_CHROMIUM"),
        args=["--no-sandbox", "--disable-dev-shm-usage"],
    )
    for w, h in [(1280, 720), (740, 360)]:
        page = browser.new_page(viewport={"width": w, "height": h}, has_touch=w < 900)
        page.route("**/*", serve)
        page.goto(PAGE)
        casos = page.evaluate("""async () => {
          const { mostrarResultadoBatalha } = await import('./regiao1-resultado-ui.js');
          const { premiarOvosBrilhantesDaVitoria } = await import('./regiao1-ovos-regras.js');
          return [0,1,2].map(qtd => {
            const normais = [{especie:'Peninha'}, {especie:'Penumbrio'}].slice(0,qtd);
            const save = {idle:{mochila:{ovos:[...normais]}}};
            const premios = {ovos:qtd, ...(qtd ? {ovoComum:'Peninha'} : {}), ...(qtd===2 ? {ovoLuzTrevas:'Penumbrio'} : {})};
            premiarOvosBrilhantesDaVitoria(save, {shiniesDerrotados:[
              {id:'a',especie:'Fanalino'}, {id:'b',especie:'Fanalino'}, {id:'c',especie:'Sementil'},
            ]}, premios, {batalhaId:'qa', rng:()=>0});
            mostrarResultadoBatalha({origem:'campanha-mini',venceu:true,premios,save});
            const loot = Object.fromEntries([...document.querySelectorAll('.rb-loot-card')]
              .map(c=>[c.querySelector('small')?.textContent, Number(c.querySelector('b')?.textContent?.replace('×',''))])
              .filter(([label])=>label?.startsWith('Ovo')));
            return {qtd,loot,total:save.idle.mochila.ovos.length};
          });
        }""")
        for caso in casos:
            esperados = {"Ovo Shiny de Fanalino": 2, "Ovo Shiny de Sementil": 1}
            if caso["qtd"]:
                esperados["Ovo de Peninha"] = 1
            if caso["qtd"] == 2:
                esperados["Ovo de Penumbrio"] = 1
            assert caso["loot"] == esperados, caso
            assert sum(caso["loot"].values()) == caso["total"], caso
        print(f"{w}×{h}: somente as quantidades e espécies realmente recebidas", flush=True)
        page.close()
    browser.close()
