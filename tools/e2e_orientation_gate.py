"""Confirma que celulares em portrait ficam bloqueados até girar para landscape."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = "http://127.0.0.1:8766/confusion/web/teste-quarteirao/regiao1.html"


class QuietHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *_args):
        pass


def main():
    server = ThreadingHTTPServer(("127.0.0.1", 8766), QuietHandler)
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True)
            page = browser.new_page(
                viewport={"width": 390, "height": 844},
                device_scale_factor=1,
                is_mobile=True,
                has_touch=True,
            )
            console_errors, page_errors, http_errors, api_fallbacks = [], [], [], []
            game_scripts = []
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.on("request", lambda request: game_scripts.append(request.url) if request.url.endswith(("/regiao1.js", "/regiao1-tela-cheia.js")) else None)
            def capture_response(res):
                if res.status < 400:
                    return
                failure = f"{res.status} {res.url}"
                (api_fallbacks if "/api/" in res.url else http_errors).append(failure)
            page.on("response", capture_response)
            page.goto(URL, wait_until="domcontentloaded", timeout=60000)
            page.wait_for_timeout(500)
            assert page.locator("#aviso-girar").is_visible(), "390×844 should show the orientation gate"
            assert page.get_by_role("heading", name="Gire o celular").is_visible()
            assert not page.locator("#btn-continuar-pe").count(), "portrait bypass must not be offered"
            assert page.locator("body").evaluate("el => el.classList.contains('bloqueio-paisagem')")
            assert page.evaluate("() => !window.regiao1 && [...document.body.children].filter(el => el.id !== 'aviso-girar' && el.tagName !== 'SCRIPT').every(el => el.inert)"), "game modules and controls must stay inactive in portrait"
            assert not game_scripts, f"game modules loaded in portrait: {game_scripts}"
            page.locator("#btn-forcar-paisagem").click()
            page.wait_for_timeout(200)
            assert page.locator("#aviso-girar").is_visible(), "gate must remain until actual landscape rotation"
            assert not page.evaluate("() => window.regiao1"), "game must not initialize from the portrait button"
            print("PASS 390×844: gate visible, game modules unloaded, controls inert; button does not bypass landscape")
            for width, height in ((844, 390), (740, 360)):
                page.set_viewport_size({"width": width, "height": height})
                page.wait_for_function("() => !!window.regiao1", timeout=15000)
                assert not page.locator("#aviso-girar").is_visible(), f"gate should hide at {width}×{height}"
                assert len(game_scripts) == 2, f"modules should load once after landscape: {game_scripts}"
                print(f"PASS {width}×{height}: gate hidden; game starts in landscape")
                page.set_viewport_size({"width": 390, "height": 844})
                page.wait_for_function("() => document.body.classList.contains('bloqueio-paisagem')", timeout=5000)
                assert page.locator("#aviso-girar").is_visible(), "rotating back to portrait must block the game"
                assert page.evaluate("() => [...document.body.children].filter(el => el.id !== 'aviso-girar' && el.tagName !== 'SCRIPT').every(el => el.inert)"), "all game controls must become inert when portrait returns"
                assert page.evaluate("() => document.elementFromPoint(innerWidth/2, innerHeight/2)?.closest('#aviso-girar') !== null"), "portrait gate must be above the game"
                page.set_viewport_size({"width": width, "height": height})
                page.wait_for_function("() => !document.body.classList.contains('bloqueio-paisagem')", timeout=5000)
                assert not page.locator("#aviso-girar").is_visible(), "landscape should unlock again"
            page.close()
            desktop = browser.new_page(viewport={"width": 1280, "height": 720})
            desktop.goto(URL, wait_until="domcontentloaded", timeout=60000)
            desktop.wait_for_function("() => !!window.regiao1", timeout=15000)
            assert not desktop.locator("#aviso-girar").is_visible(), "desktop should not show the mobile gate"
            print("PASS 1280×720: gate hidden on desktop")
            desktop.close()
            browser.close()
            assert not page_errors, f"page errors: {page_errors}"
            assert len(console_errors) <= len(api_fallbacks), f"console errors: {console_errors}"
            assert not http_errors, f"HTTP errors: {http_errors}"
            print(f"PASS page errors and non-API HTTP: 0; local API fallback: {api_fallbacks}; console errors: {console_errors}")
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
