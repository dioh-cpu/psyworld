"""Compara pixels das cartas do elenco com o Resultado aprovado em conta local isolada."""
import os
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageChops
from mimetypes import guess_type
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
from e2e_jogador_novo import GAME_PATH, REPO_ROOT


def verificar(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=width < 1000, has_touch=width < 1000)
    erros = []
    page.set_default_timeout(12000)
    page.on("pageerror", lambda e: erros.append(str(e)))
    def servir(route):
        url = urlsplit(route.request.url)
        if url.netloc != 'dioh-cpu.github.io' or not url.path.startswith('/psyworld/'):
            return route.abort()
        arq = REPO_ROOT / url.path.removeprefix('/psyworld/')
        if arq.is_file():
            return route.fulfill(path=str(arq), content_type=guess_type(arq.name)[0] or 'application/octet-stream')
        return route.fulfill(status=404, body='')
    page.route("**/*", servir)
    page.goto("https://dioh-cpu.github.io/psyworld" + GAME_PATH + "?mapa=C0&testeLocal=1",
              wait_until="domcontentloaded")
    for seletor in ('[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]'):
        page.locator(f'#conta-gate {seletor}').first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    page.evaluate("""() => {
      const s = regiao1.save();
      s.idle.exp.tut.trilha_interativa = 'concluido';
      s.idle.exp.tut.banner = true;
      regiaoExp.abrir('descanso');
    }""")
    page.locator('[data-desc-ir="oniricos"]').first.click()
    nome = ['Fanalino','Cervomusgo','Cobrabúfalo','Tatuveludo','Xistolim','Melifalcão','Lavândria','Calquélon']
    pasta = Path(os.getenv('QA_BANNER_ESCALA_DIR', '/tmp/cw-banner-escala-qa'))
    pasta.mkdir(parents=True,exist_ok=True)
    elenco = page.locator('.inv-extra .grade .mini')
    elenco.first.wait_for()
    fontes, registrados = [], []
    for especie in nome:
        card = elenco.filter(has_text=especie).first
        img = card.locator('img[data-arte-banner]')
        frame = card.locator('.mini-mold')
        img.scroll_into_view_if_needed()
        img.locator('xpath=..').locator('img[data-arte-banner][data-arte-banner-pronta]').wait_for()
        frame.locator('img.ov').evaluate('i=>i.decode()')
        fontes.append(img.get_attribute('src').removeprefix('../../../'))
        im1 = Image.open(BytesIO(frame.screenshot())).convert('RGB')
        img.evaluate("i=>i.style.visibility='hidden'")
        vazio = Image.open(BytesIO(frame.screenshot())).convert('RGB')
        img.evaluate("i=>i.style.visibility=''")
        b = ImageChops.difference(im1,vazio).convert("L").point(lambda x: 255 if x>18 else 0).getbbox()
        assert b is not None, especie
        w,h=im1.size
        preenchimento=max((b[2]-b[0])/w,(b[3]-b[1])/h)
        assert 0.62 <= preenchimento <= .76, (especie,b,im1.size)
        if especie in nome[-3:]:
            original=img.evaluate("i=>i.style.objectViewBox")
            assert original.startswith('inset('), (especie,fontes[-1],original)
            img.evaluate("""i=>Object.assign(i.style,{objectViewBox:'none',width:'80%',height:'80%'})""")
            legado=Image.open(BytesIO(frame.screenshot())).convert('RGB')
            bb=ImageChops.difference(legado,vazio).convert("L").point(lambda x: 255 if x>18 else 0).getbbox()
            assert bb is not None and (b[2]-b[0]) >= (bb[2]-bb[0])*1.24, (especie,b,bb)
            img.evaluate("""(i,v)=>Object.assign(i.style,{objectViewBox:v,width:'',height:''})""",original)
            legado.save(pasta/f'{width}-{especie}-antes.png')
        im1.save(pasta/f'{width}-{especie}-agora.png')
        registrados.append(f'{especie}:{preenchimento:.0%}')
    page.locator('.inv-extra .grade').scroll_into_view_if_needed()
    page.screenshot(path=str(pasta/f'{width}-elenco.png'))
    # O Resultado é referência aprovada e não é modificado por este teste.
    locus = elenco.first.locator('.mini-mold').evaluate("e=>[e.clientWidth,e.clientHeight]")
    lote = [{"especie": nome[i%8], "arte": fontes[i%8], "tier": (i%5)+1, "uid":f"qa-{i}"} for i in range(10)]
    page.evaluate("""async lote=>{
      const { renderResultadoPermanente }=await import('./regiao1-invocacao-resultado-ui.js');
      const arte=new Map(lote.map(x=>[x.especie,'../../../'+x.arte]));
      const out=document.querySelector('#exp-corpo');
      out.innerHTML=renderResultadoPermanente({save:regiao1.save(),lote,arteCarta:especie=>arte.get(especie)});
      out.scrollTop=0;
    }""",lote)
    page.wait_for_function("document.querySelectorAll('.inv-lote-arte[data-inv-retrato-pronto]').length>=5")
    referencia = page.locator('.inv-lote-quadro').first.evaluate("e=>[e.clientWidth,e.clientHeight]")
    assert abs(locus[0]/locus[1]-referencia[0]/referencia[1])<.03
    page.screenshot(path=str(pasta/f'{width}-resultado.png'))
    assert not erros, erros
    print(f"{width}x{height}: área preenchida nas cartas: "+", ".join(registrados),flush=True)
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE"),
                                     args=['--no-sandbox','--disable-webgl'])
        for size in ((1600,900), (740,360)):
            verificar(browser, *size)
        browser.close()
