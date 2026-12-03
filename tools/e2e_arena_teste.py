"""Arena isolada 1×4, elenco do Códex e troca dos dois protótipos sem save."""
import os
import re
from playwright.sync_api import sync_playwright, expect
from e2e_jogador_novo import REPO_ROOT, start_static_server

server, base = start_static_server(REPO_ROOT)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'))
        for w,h in [(1280,720),(740,360),(667,320)]:
            page = browser.new_page(viewport={'width':w,'height':h}, has_touch=w<900)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(base + '/confusion/web/teste-quarteirao/arena-teste.html')
            start = page.locator('#iniciar')
            select = page.locator('#onirico')
            search = page.locator('#busca')
            expect(select.locator('option').first).to_be_attached()
            count = page.evaluate("""async () => { const { entradasCodex, entradasCodexComEvolucoes } = await import('./regiao1-codex-ui.js');
                return 6 + entradasCodexComEvolucoes(entradasCodex({})).reduce((n, e) => n + Math.max(1, e.formas?.length || 0), 0); }""")
            assert select.locator('option').count() == count
            for termo, nome, slug in [('corvesserio','Corvessério','corvesserio'),('coffri','Coffrimorde','coffrimorde'),('brasinha','Brasinha',None)]:
                search.fill(termo)
                expect(select.locator('option:checked')).to_contain_text(nome)
                start.click()
                arena = page.locator('#tela-batalha')
                expect(arena.locator('.un.a')).to_have_count(1)
                expect(arena.locator('.un.i')).to_have_count(4)
                expect(arena.locator('.un.a')).to_have_attribute('data-especie', nome)
                if slug:
                    video = arena.locator('.un.a [data-anim-ativo="1"] video')
                    expect(video).to_have_attribute('src',re.compile(slug+'.*idle-direita'))
                    arena.locator('[data-ver-marcha]').click()
                    expect(video).to_have_attribute('src',re.compile(slug+'.*andar-direita'))
                expect(arena.locator('[data-acao="atacar"]')).to_be_enabled()
                arena.locator('[data-acao="atacar"]').click()
                troca = arena.get_by_role('button', name='Selecionar outros Oníricos')
                assert troca.evaluate('el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}')
                (troca.tap if w<900 else troca.click)()
                expect(arena).to_be_hidden()
                expect(search).to_be_focused()
                assert not page.evaluate("Object.keys(localStorage).some(k=>k.includes('save'))")
            search.fill('Carvalhopio')
            expect(select.locator('option:checked')).to_contain_text('Carvalhópio · F3')
            start.click()
            carvalhopio = arena.locator('.un.a[data-forma-fase="3"]')
            idle_carvalhopio=carvalhopio.locator('[data-anim-ativo="1"] video')
            expect(idle_carvalhopio).to_have_attribute('src', re.compile('carvalhopio-oracular-f4/idle-direita'))
            expect(arena.locator('[data-ver-marcha]')).to_be_disabled()
            assert idle_carvalhopio.evaluate('v=>v.readyState>=2 && v.loop')
            assert carvalhopio.evaluate("u=>getComputedStyle(u).getPropertyValue('--mini-h').trim()==='28dvh'")
            medida = idle_carvalhopio.evaluate('v=>[v.getBoundingClientRect().width,v.getBoundingClientRect().height,getComputedStyle(v).getPropertyValue("--largura-un"),getComputedStyle(v).getPropertyValue("--altura-sprite")]')
            assert medida[1] >= h * .16
            assert idle_carvalhopio.evaluate("""v=>{
                const r=v.getBoundingClientRect();
                return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight;
            }""")
            page.keyboard.press('Escape')
            expect(arena).to_be_hidden()
            expect(search).to_be_focused()
            search.fill('Carvalhopio Oracular')
            expect(select.locator('option:checked')).to_contain_text('Carvalhópio Oracular · F4')
            start.click()
            f4 = arena.locator('.un.a[data-forma-fase="4"] .un-fig img')
            expect(f4).to_be_visible()
            assert f4.evaluate("""img=>{
                const r=img.getBoundingClientRect();
                return img.complete && img.naturalWidth>0 && r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight;
            }""")
            altura_f4 = f4.evaluate('img=>img.getBoundingClientRect().height')
            assert 1.18 <= altura_f4 / medida[1] <= 1.22, (w, h, altura_f4, medida[1])
            assert arena.locator('.un.a video').count()==0
            for nome in ('Cortujim', 'Cascovera'):
                page.keyboard.press('Escape')
                search.fill(nome)
                expect(select.locator('option:checked')).to_contain_text(nome)
                expect(page.locator('#sprite')).to_be_visible()
                assert page.locator('#sprite').evaluate('img=>img.decode().then(()=>img.naturalWidth>0)')
                start.click()
                expect(arena.locator('.un.a .un-fig img')).to_be_visible()
            page.keyboard.press('Escape')
            search.fill('Hortinha')
            expect(select.locator('option:checked')).to_contain_text('Hortinha')
            start.click()
            hortinha = page.locator('.un.a[data-especie="Hortinha"]')
            idle = hortinha.locator('[data-anim-ativo="1"] video')
            expect(idle).to_have_attribute('src', re.compile('hortinha.*idle-direita'))
            marcha = page.locator('[data-ver-marcha]')
            if marcha.is_enabled():
                marcha.click()
            expect(idle).to_have_attribute('src', re.compile('hortinha.*idle-direita'), timeout=2500)
            expect(marcha).to_be_disabled()
            assert page.locator('main').evaluate('el => el.inert')
            page.keyboard.press('Escape')
            expect(page.locator('#tela-batalha')).to_be_hidden()
            expect(search).to_be_focused()
            search.fill('Dracovelo')
            expect(page.locator('#nota')).to_contain_text('Sem sprite oficial')
            assert not errors, errors
            print(w,h,'1×4, dois protótipos animados, catálogo, ataque, troca sem save',flush=True)
            page.close()
finally:
    server.shutdown()
