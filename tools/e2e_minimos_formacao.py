"""Exercita os dois mínimos da Formação e separa a ação contextual da Mini."""
import json
import os
from e2e_jogador_novo import GAME_PATH,REPO_ROOT,start_static_server
from playwright.sync_api import sync_playwright
def tester(browser,base,mobile):
    c=browser.new_context(viewport={'width':667 if mobile else 1280,'height':320 if mobile else 720},is_mobile=mobile,has_touch=mobile)
    p=c.new_page();p.set_default_timeout(6000);err=[];p.on('pageerror',lambda e:err.append(str(e)))
    p.goto(base+GAME_PATH,wait_until='domcontentloaded')
    for sel in ['[data-acao="local"]','[data-ini="Brasinha"]','[data-acao="comecar-local"]']:p.locator('#conta-gate '+sel).first.click()
    p.locator('[data-refugio="1"]').wait_for()
    def fixture(n,aguas=2):
        return p.evaluate("""([n,aguas])=>{
    const s=window.regiao1.save(),base=s.idle.equipe[0];
    const m=(uid,especie,nivel)=>({...base,uid,especie,nivel,formaFase:1});
    s.idle.equipe=[...[...Array(n).keys()].map(i=>m('f'+i,'Brasinha',8-i)), ...[...Array(aguas).keys()].map(i=>m('a'+i,'Gotalume',8-i)),m('l0','Solinho',80),m('t0','Penumbrio',79)];
    s.idle.formacao=['l0','t0','f0',null];s.idle.exp.tut.trilha_interativa='concluido';
    window.regiaoExp.abrir('descanso');
    return s.idle.formacao.slice();
        }""",[n,aguas])
    def run(n,first,second,expect,toast):
        before=fixture(n)
        p.locator('.ref-dock[data-desc-ir="formacao"]').click()
        p.locator('.formacao-opcoes summary').filter(has_text='Autoformar').click()
        labels=p.locator('.formacao-opcoes details[open] label').all_inner_texts()
        pedido=p.locator('[data-form-pedido]')
        assert pedido.text_content() == 'Sem mínimos. Até 4 vagas livres por força.'
        assert p.locator('[data-form-minimo]:disabled').count() == 2
        assert p.locator('[data-form-minimo="2"]').input_value() == ''
        select=lambda typ,i:p.locator(f'[data-form-{typ}="{i}"]')
        opts=select('elemento',1).locator('option').all_text_contents()
        select('elemento',1).select_option(first[0]);select('minimo',1).select_option(str(first[1]))
        select('elemento',2).select_option(second[0])
        if second[0]:
            select('minimo',2).select_option(str(second[1]))
        else:
            assert select('minimo',2).is_disabled()
        pares=[[select('elemento',i).input_value(),int(select('minimo',i).input_value() or '0')] for i in (1,2)]
        assert pares==[list(first),list(second if second[0] else ('',0))],pares
        antes=pedido.text_content()
        if second[0]==first[0]:
            assert 'Pedido: 4 de Fogo. Sem vagas livres.' == antes,antes
        elif not second[0]:
            assert antes.startswith('Pedido: 2 de Fogo. 2 vagas livres por força'),antes
        elif first[1]+second[1]==4:
            assert 'Pedido: 2 de Fogo + 2 de Água. Sem vagas livres.' == antes,antes
        else:
            assert '5 para 4 vagas.' in antes,antes
        assert p.evaluate('window.regiao1.save().idle.formacao') == before
        aplicar=p.locator('[data-form-auto]')
        (aplicar.tap if mobile else aplicar.click)()
        atual=p.evaluate('window.regiao1.save().idle.formacao')
        mensagem=p.locator('#aviso-saida').text_content()
        assert (atual==expect if expect else atual==before),(atual,expect,before,mensagem)
        assert toast in mensagem,(mensagem,toast)
        if not expect:
            erro=p.locator('[data-form-erro]')
            assert erro.is_visible() and 'Formação mantida.' in erro.text_content()
            select('elemento',2).select_option('')
            assert not erro.is_visible()
        p.locator('#exp-fechar').click()
        return {'pedido':antes,'pares':pares,'resultado':atual,'mensagem':mensagem,'labels':[x.split('\n')[0] for x in labels],'opcoes':opts}
    resumo=[run(4,('fogo',2),('fogo',2),['f0','f1','f2','f3'],'Formação montada'),
         run(2,('fogo',2),('agua',2),['f0','f1','a0','a1'],'Formação montada'),
         run(2,('fogo',2),('fogo',2),None,'Pedido: 4 de Fogo. Você tem 2 disponíveis. Formação mantida.'),
         run(4,('fogo',3),('agua',2),None,'só quatro vagas'),
         run(2,('fogo',2),('',2),['f0','f1','t0','l0'],'Formação montada')]
    fixture(4)
    p.locator('[data-desc-ir="campanhaMini"]').click();p.locator('[data-cm-cap="1"]').first.click();p.locator('[data-cm-fase="1-1"]').click()
    auto=p.locator('[data-cm-auto-formar="1-1"]');ctx={'botao':auto.inner_text(),'label':auto.get_attribute('aria-label')}
    assert 'sem mínimos da Formação' in ctx['label'],ctx
    auto.click();ctx['resultado']=p.evaluate('window.regiao1.save().idle.formacao');ctx['mensagem']=p.locator('#aviso-saida').text_content()
    assert 'l0' in ctx['resultado'] and 't0' in ctx['resultado'],ctx
    assert not err,err
    out={'mobile':mobile,'formacao':resumo,'mini':ctx}
    c.close();return out
server,base=start_static_server(REPO_ROOT)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE','/usr/bin/chromium'))
        output=[tester(b,base,x) for x in [False,True]]
        print(json.dumps(output,ensure_ascii=False,indent=2))
finally:server.shutdown()
