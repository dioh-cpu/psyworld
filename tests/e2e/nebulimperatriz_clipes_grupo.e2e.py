"""E2E: H2 e Suprema da Nebulimperatriz (Normal e Shiny) com aliados: rastro até o centro dos aliados e volta;
o escudo da Suprema fica só nela. Desktop 1280×720 e celular 844×390. Navegador: PLAYWRIGHT_CHROMIUM_EXECUTABLE."""
import os, sys, json, re
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools'))
from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server
src=(Path(__file__).resolve().parent/'nebulimperatriz_clipes_arena.e2e.py').read_text()
MON=re.search(r'MON = r"""(.*?)"""',src,re.S).group(1).replace('#tela-batalha','#e2e-neb')
ARGS=['--no-sandbox','--no-zygote','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--in-process-gpu','--autoplay-policy=no-user-gesture-required']
MONTAR = """async ({brilhante}) => {
  document.getElementById('e2e-neb')?.remove();
  const [{ criarArena }, R, { ARTE_DA_ESPECIE }] = await Promise.all([
    import('./regiao1-batalha-tela.js'), import('./regiao1-estrategia-regras.js'), import('../species.js')]);
  const host = document.createElement('div'); host.id = 'e2e-neb';
  host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:block;background:#101521';
  document.body.append(host);
  const arena = criarArena(host, { miniCap1: true });
  const a = R.criarUnidade({id:'a0', especie:'Nebulimperatriz', nivel:50, lado:'a', tier:6});
  a.visualNebulimperatriz = 0; if (brilhante) a.brilhante = true; a.arte = ARTE_DA_ESPECIE.Nebulimperatriz;
  const al = ['Gotalume','Peninha'].map((e,i)=>R.criarUnidade({id:'a'+(i+1), especie:e, nivel:50, lado:'a'}));
  const ini = [0,1,2].map(i => Object.assign(R.criarUnidade({id:'i'+i, especie:'Brasinha', nivel:50, lado:'i'}), {hp:1e6, hpMax:1e6}));
  const b = R.criarBatalha([a,...al], ini, { campanhaMini: true });
  window.__neb = { arena, b, R };
  arena.montar(b); arena.atualizar(b, {titulo:'E2E', sub:'Nebulimperatriz', auto:false});
  return [...host.querySelectorAll('.un.a')].map(u=>u.dataset.especie);
}"""
USAR = """(idx) => {
  const { arena, b, R } = window.__neb;
  for (let k=0; k<20 && R.atorAtual(b).id !== 'a0'; k++) { R.executar(b, {tipo:'defender'}, () => .5); arena.atualizar(b, {titulo:'E2E', sub:'Nebulimperatriz', auto:false}); }
  const u = b.aliados[0]; u.cd = [0,0,0]; if (u.supremaMini) { u.supremaMini.ataques = 2; u.supremaMini.recarga = 0; }
  for (const x of b.aliados) x.hp = Math.round(x.hpMax * .5);
  arena.atualizar(b, {titulo:'E2E', sub:'Nebulimperatriz', auto:false});
  return true;
}"""
EXEC = """(idx) => { const { arena, b, R } = window.__neb; R.executar(b, {tipo:'habilidade', idx}, () => .5); const ev=b.evento;
  arena.atualizar(b, {titulo:'E2E', sub:'Nebulimperatriz', auto:false});
  return { hab: ev.hab?.id, alvo: ev.hab?.alvo, alvos: ev.alvos.map(r=>r.id), escudos: b.aliados.map(x=>x.efeitos?.escudo ? {id:x.id, valor:x.efeitos.escudo.valor, turnos:x.efeitos.escudo.turnos} : null).filter(Boolean) }; }"""
res=[]; ok=True
server, base = start_static_server(REPO_ROOT)
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE') or None,args=ARGS)
    for vp,touch in [({'width':1280,'height':720},False),({'width':844,'height':390},True)]:
      for brilhante in (False,True):
        pg=br.new_page(viewport=vp,has_touch=touch); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(base+'/confusion/web/teste-quarteirao/regiao1.html'); pg.wait_for_load_state('networkidle')
        print(pg.evaluate(MONTAR,{'brilhante':brilhante}))
        pg.wait_for_function("()=>document.querySelector('#e2e-neb .un.a .un-fig > video.anim-loop')?.readyState>=2",timeout=15000); pg.wait_for_timeout(800)
        for idx in (1,3):
          pg.evaluate(USAR, idx); pg.wait_for_timeout(9000)
          pg.evaluate(MON); info=pg.evaluate(EXEC, idx)
          pg.wait_for_function("()=>window.__mon.fim", timeout=40000, polling=200)
          m=pg.evaluate("()=>{const m=window.__mon;return {...m, desloc:[Math.min(...m.desloc),Math.max(...m.desloc)]}}")
          cx_al=sum(a['x'] for a in m['aliados'])/len(m['aliados'])
          ok_= m['comClipe']>10 and m['duplicado']==0 and m['piscada']==0 and m['telaCheia']==0 and m['zoom']==0 and m['idleFinal'] and m['transformFinal'] in ('none','matrix(1, 0, 0, 1, 0, 0)')
          r={'tela':f"{vp['width']}-{'shiny' if brilhante else 'normal'}",'idx':idx,'ok':ok_,**info,'srcs':m['srcs'],'desloc':m['desloc'],'origemX':round(m['origem']['x']),'centroAliados':round(cx_al),'dup':m['duplicado'],'pisc':m['piscada'],'cheia':m['telaCheia'],'zoom':m['zoom']}
          print(json.dumps(r,ensure_ascii=False),flush=True); res.append(r); ok&=ok_
          if idx==3: pg.screenshot(path=f"/tmp/e2e-neb-grupo-{r['tela']}.png")
        print('erros',errs); ok&=not errs; pg.close()
finally: server.shutdown()
print('OK' if ok else 'FALHOU')
sys.exit(0 if ok else 1)
