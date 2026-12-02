"""Chromium smoke check for the real Campanha Mini screen; pip install playwright."""
import argparse
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ART = "vale-outono-mapa-v1.webp"
POINTS = [(10, 74), (20, 56), (30, 72), (40, 48), (50, 32),
          (60, 56), (69, 74), (78, 52), (86, 66), (92, 34)]


def enter(page, base_url):
    page.goto(base_url + "/confusion/web/teste-quarteirao/regiao1.html?mapa=C0",
              wait_until="domcontentloaded")
    page.locator('#conta-gate.vis [data-acao="local"]').click()
    page.locator('#conta-gate [data-ini="Brasinha"]').click()
    page.locator('#conta-gate [data-acao="comecar-local"]').click()
    page.locator('.trilha-interativa button[data-desc-ir="campanhaMini"]').first.click()
    cap = page.locator('[data-cm-cap="1"]')
    expect(cap).to_be_visible()
    cap.focus()
    cap.press("Enter")
    return page.locator(".cm-mapa-wrap.vale-outono")


def validate(browser, base, size, screenshots, missing_art=False):
    width, height = size
    page = browser.new_page(viewport={"width": width, "height": height},
                            has_touch=width < 850, reduced_motion="reduce")
    page.set_default_timeout(9000)
    page.route("https://**/*", lambda route: route.abort())
    page.route(re.compile(r"/reinos/(?!01/)\d+/cidade-conceito\.webp$"), lambda route: route.abort())
    page.route(re.compile(r"\.(?:mp4|webm|mp3|ogg)(?:\?.*)?$"), lambda route: route.abort())
    page.route("**/api/confusion-config", lambda route: route.fulfill(json={"configured": False}))
    page.on("pageerror", lambda error: print("pageerror:", error, flush=True))
    if missing_art:
        page.route("**/" + ART, lambda route: route.abort())
    layout = enter(page, base)
    canvas = layout.locator(".cm-mapa-canvas")
    bg = layout.locator(".cm-mapa-bg")
    expect(bg).to_be_visible()
    page.wait_for_function(
        "([name, missing]) => {const i=document.querySelector('.cm-mapa-bg');"
        "return i?.complete && i.naturalWidth>0 && i.src.endsWith(name)!==missing}",
        arg=[ART, missing_art],
    )

    markers = layout.locator("[data-cm-fase]")
    regular = markers.evaluate_all("""ns => ns.filter(n => !n.classList.contains('escondida'))
      .map(n => [parseFloat(n.style.left), parseFloat(n.style.top)])""")
    assert [tuple(p) for p in regular] == POINTS, regular
    assert markers.count() >= len(POINTS)
    box = canvas.bounding_box()
    assert box and box["width"] <= width, box
    boxes = [markers.nth(i).bounding_box() for i in range(markers.count())]
    for i, point in enumerate(boxes):
        assert point, i
        # The labelled circular center is the touch target; icons may overflow inside the button.
        assert min(point["width"], point["height"]) >= 43.5, (size, i, point)
        assert point["x"] >= box["x"] - 1 and point["y"] >= box["y"] - 1
        assert point["x"] + point["width"] <= box["x"] + box["width"] + 1
        assert point["y"] + point["height"] <= box["y"] + box["height"] + 1
        for other in boxes[:i]:
            dx = abs(point["x"] + (point["width"] - other["width"]) / 2 - other["x"])
            dy = abs(point["y"] + (point["height"] - other["height"]) / 2 - other["y"])
            radius = (min(point["width"], point["height"])
                      + min(other["width"], other["height"])) / 2
            assert dx * dx + dy * dy >= (radius - 1) ** 2, (size, point, other)
    assert box["width"] >= width * 0.65, (size, box)
    assert layout.locator("polyline.cm-rota").get_attribute("points") == " ".join(
        f"{x},{y}" for x, y in POINTS
    )
    save = page.evaluate("JSON.stringify(window.regiao1.save().idle.campanhaMini)")
    initial = layout.locator('[data-cm-lutar="1-1"]')
    expect(initial).to_be_enabled()
    if screenshots and not missing_art:
        page.screenshot(path=screenshots / f"{width}x{height}.png", animations="disabled")
    locked = layout.locator('[data-cm-fase="1-2"]')
    expect(locked).to_have_attribute("aria-label", re.compile("bloqueada"))
    locked.tap() if width < 850 else locked.click()
    expect(layout.locator('[data-cm-lutar="1-2"]')).to_be_disabled()
    first = layout.locator('[data-cm-fase="1-1"]')
    first.focus()
    first.press("Enter")
    expect(initial).to_be_enabled()
    assert page.evaluate("JSON.stringify(window.regiao1.save().idle.campanhaMini)") == save
    print(f"{width}x{height}: art {'fallback' if missing_art else 'loaded'}, "
          f"map {box['width']:.0f}×{box['height']:.0f}, routes and controls pass")
    page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-checkout", type=Path, default=ROOT,
                        help="Optional complete same-revision checkout for a sparse test worktree.")
    parser.add_argument("--fallback-checkout", type=Path, default=ROOT)
    parser.add_argument("--chromium", default=None)
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument("--fallback-only", action="store_true")
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)

    class Overlay(SimpleHTTPRequestHandler):
        def translate_path(self, path):
            rel = Path(super().translate_path(path)).relative_to(Path(self.directory))
            candidates = [ROOT / rel, args.base_checkout / rel, args.fallback_checkout / rel]
            return str(next((candidate for candidate in candidates if candidate.is_file()), candidates[0]))

        def copyfile(self, source, outputfile):
            try:
                super().copyfile(source, outputfile)
            except (BrokenPipeError, ConnectionResetError):
                pass

        def log_message(self, *args):
            pass

    with ThreadingHTTPServer(("127.0.0.1", 0), Overlay) as server, sync_playwright() as p:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path=args.chromium, args=["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        base = f"http://127.0.0.1:{server.server_port}"
        for size in [(1280, 720), (800, 360), (740, 360)]:
            validate(browser, base, size, args.screenshots, missing_art=args.fallback_only)
        if not args.fallback_only:
            validate(browser, base, (800, 360), None, missing_art=True)
        portrait = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
        portrait.route("https://**/*", lambda route: route.abort())
        portrait.goto(base + "/confusion/web/teste-quarteirao/regiao1.html?mapa=C0",
                      wait_until="domcontentloaded")
        expect(portrait.get_by_role("heading", name="Gire o celular")).to_be_visible()
        print("390×844: existing rotate-phone interaction preserved")
        portrait.close()
        browser.close()
        server.shutdown()


if __name__ == "__main__":
    main()
