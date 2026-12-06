"""Fusão de Relíquias pela interface da Lab, com save local descartável."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from mimetypes import guess_type
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
BASE='https://dioh-cpu.github.io/psyworld/'
def servir(route):
    if not route.request.url.startswith(BASE):
        return route.abort()
    rel=urlsplit(route.request.url).path.removeprefix('/psyworld/')
    path=ROOT/rel
    if path.is_file():
        return route.fulfill(path=str(path),content_type=guess_type(path.name)[0] or 'text/javascript')
    return route.fulfill(status=404,body='')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CW_QA_CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
    for i,(w,h) in enumerate([(1577,872),(740,360),(568,320)]):
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=w<1000)
        page.route('**/*',servir)
        page.goto(BASE+'confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1')
        for x in ['[data-acao=local]','[data-ini=Gotalume]','[data-acao=comecar-local]']:
            page.locator('#conta-gate '+x).click()
        page.evaluate("""async ()=> {
            const s=window.regiao1.save();
            s.idle.exp.tut.trilha_interativa='concluido';
            document.body.classList.remove('cw-primeira-entrada');
            const {concederReliquia}=await import('./regiao1-reliquias-regras.js');
            for(const [raridade,qtd] of [['comum',8],['lendaria',12]]) {
                for(let i=0;i<qtd;i++){
                    const {reliquia:r}=concederReliquia(s,{raridade,parte:i?'anel':'coroa',elemento:i?'fogo':'agua'});
                    if (i===qtd-1) r.trancada=true;
                    if (i===qtd-2) s.idle.reliquias.equipadas[raridade]={[r.parte]:r.id};
                }
            }
            (s.idle.calaboucos ||= {}).moedas=5020;
            window.regiao1.salvar();
            window.regiaoExp.abrir('descanso');
        }""")
        page.locator('#modal-exp [data-desc-ir=reliquias]').click()
        page.locator('#modal-exp [data-rel-toggle-ferramentas]').click()
        page.locator('#modal-exp [data-rel-fundir]').click()
        dlg=page.locator('#rel-fusao-dialog[open]')
        expect(dlg).to_be_visible()
        assert dlg.evaluate("""el => {
          const a = el.querySelector('.rf-stage').getBoundingClientRect();
          const b = el.querySelector('.rf-vault').getBoundingClientRect();
          return a.right <= b.left + .5 && el.scrollWidth <= el.clientWidth + 1;
        }"""), 'Bancada e Bolsa devem ficar lado a lado sem rolagem lateral'
        expect(dlg.locator('[data-rf-custo]')).to_contain_text('Custo: 20')
        saldo='window.regiao1.save().idle.calaboucos.moedas'
        boxes=dlg.locator('input[type=checkbox]')
        expect(boxes).to_have_count(6)
        dlg.locator('[data-rf-auto-preencher]').click()
        expect(dlg.locator('input:checked')).to_have_count(5)
        expect(boxes.nth(5)).to_be_disabled()
        dlg.locator('[data-rf-fundir]').click()
        expect(dlg.locator('[data-rf-status]')).to_contain_text('Incomum recebida')
        assert page.evaluate(saldo)==5000
        dlg.locator('[data-rf-sair]').click()
        page.locator('#modal-exp [data-rel-fundir]').click()
        page.evaluate('window.regiao1.save().idle.calaboucos.moedas=4999')
        dlg.locator('select').select_option('lendaria')
        expect(boxes).to_have_count(10)
        for box in boxes.all(): box.check()
        view=dlg.locator('[data-rf-fundir]')
        expect(view).to_be_disabled()
        expect(dlg.locator('[data-rf-custo]')).to_contain_text('Saldo: 4.999')
        page.evaluate('window.regiao1.save().idle.calaboucos.moedas=5000')
        dlg.locator('select').select_option('rara')
        dlg.locator('select').select_option('lendaria')
        for box in boxes.all(): box.check()
        view.click()
        expect(dlg.locator('[data-rf-confirmacao]')).to_contain_text('mesmo se a fusão falhar')
        count_legendarias="window.regiao1.save().idle.reliquias.bolsa.filter(r=>r.raridade==='lendaria').length"
        assert page.evaluate(count_legendarias)==12
        assert page.evaluate(saldo)==5000
        dlg.locator('[data-rf-voltar]').click()
        expect(dlg.locator('[data-rf-confirmar]')).to_be_hidden()
        assert page.evaluate(count_legendarias)==12
        assert page.evaluate(saldo)==5000
        view.click()
        # Only the roll at time of this explicit click is controlled.
        page.evaluate('(v)=>{Math.random=()=>v}',.5 if i else .499)
        dlg.locator('[data-rf-confirmar]').click()
        expect(dlg.locator('[data-rf-status]')).to_contain_text('A fusão falhou' if i else 'Mítica recebida')
        assert page.evaluate(count_legendarias)==2
        assert page.evaluate(saldo)==0
        expect(dlg.locator('[data-rf-confirmar]')).to_be_hidden()
        page.reload()
        page.wait_for_function('!!window.regiao1')
        assert page.evaluate(count_legendarias)==2
        assert page.evaluate(saldo)==0
        assert page.evaluate("window.regiao1.save().idle.reliquias.bolsa.filter(r=>r.raridade==='mitica').length")==int(i==0)
        print(w,h,'fusão comum, confirmação Mítica, retenção bloqueadas e persistência',flush=True)
        page.close()
