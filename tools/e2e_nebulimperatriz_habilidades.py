#!/usr/bin/env python3
"""E2E: as 3 habilidades da Nebulimperatriz tocam a cinemática com alfa em cada visual (e o Brilhante fica no efeito genérico)."""
from __future__ import annotations
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server

GAME_PATH = "/confusion/web/teste-quarteirao/regiao1.html"
HABS = [(1, 'veu_da_rainha'), (2, 'enxame_venenoso'), (0, 'polen_errante')]
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('/tmp/e2e')

MONTAR = """async ({visual, brilhante}) => {
  document.getElementById('e2e-neb')?.remove();
  const [{ criarArena }, R, { ARTE_DA_ESPECIE }] = await Promise.all([
    import('./regiao1-batalha-tela.js'), import('./regiao1-estrategia-regras.js'), import('../species.js')]);
  const host = document.createElement('div'); host.id = 'e2e-neb';
  host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:block;background:#101521';
  document.body.append(host);
  const arena = criarArena(host);
  const a = R.criarUnidade({id:'a0', especie:'Nebulimperatriz', nivel:50, lado:'a', tier:6});
  a.visualNebulimperatriz = visual; if (brilhante) a.brilhante = true;
  a.arte = ARTE_DA_ESPECIE.Nebulimperatriz;
  const p = R.criarUnidade({id:'a1', especie:'Gotalume', nivel:50, lado:'a'});
  const ini = [0,1].map(i => Object.assign(R.criarUnidade({id:'i'+i, especie:'Brasinha', nivel:50, lado:'i'}), {hp:1e6, hpMax:1e6}));
  const b = R.criarBatalha([a,p], ini);
  window.__neb = { arena, b, R };
  arena.montar(b); arena.atualizar(b, {titulo:'E2E', sub:'Nebulimperatriz', auto:false});
}"""
USAR = """async (idx) => {
  const { arena, b, R } = window.__neb;
  for (let k=0; k<12 && R.atorAtual(b).id !== 'a0'; k++) R.executar(b, {tipo:'defender'}, () => .5);
  const u = b.aliados[0]; u.cd = [0,0,0];
  b.aliados[1].hp = Math.round(b.aliados[1].hpMax * .5);
  R.executar(b, {tipo:'habilidade', idx}, () => .5);
  const ev = b.evento;
  arena.atualizar(b, {titulo:'E2E', sub:'Nebulimperatriz', auto:false});
  return { hab: ev.hab?.id, visualAtor: ev.visualAtor, alvos: ev.alvos.map(r => ({id:r.id, valor:r.valor, ef:r.efeitos})),
    escudoParceiro: b.aliados[1].efeitos?.escudo || null };
}"""
ESTADO = """(id) => { const v = document.querySelector(`video[data-suprema-cinematica="${id}"]`);
  if (!v) return null;
  const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
  const g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(v,0,0);
  const d = g.getImageData(0,0,c.width,c.height).data; let op=0; for (let i=3;i<d.length;i+=4) if (d[i]>64) op++;
  return { src: new URL(v.currentSrc).pathname, t: v.currentTime, w: v.videoWidth, cantos: g.getImageData(2,2,1,1).data[3], opacoPct: 100*op/(c.width*c.height) }; }"""

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    server, base = start_static_server(REPO_ROOT)
    res, ok = [], True
    try:
        with sync_playwright() as pw:
            br = pw.chromium.launch(executable_path='/opt/pw-browsers/chromium' if Path('/opt/pw-browsers/chromium').exists() else None)
            for vp in ({'width':1280,'height':720}, {'width':844,'height':390}):
                page = br.new_page(viewport=vp, device_scale_factor=1)
                page.goto(base + GAME_PATH); page.wait_for_load_state('networkidle')
                for visual, brilhante in [(0,False),(1,False),(2,False),(3,False),(4,False),(5,False),(6,False),(0,True)]:
                    if vp['width'] != 1280 and visual not in (0, 5): continue
                    page.evaluate(MONTAR, {'visual':visual,'brilhante':brilhante})
                    page.wait_for_timeout(1200)
                    for idx, hid in HABS:
                        info = page.evaluate(USAR, idx)
                        est = None
                        for _ in range(40):
                            page.wait_for_timeout(150)
                            est = page.evaluate(ESTADO, hid)
                            if est and est['t'] > 1.5: break
                        nome = f"{vp['width']}-v{visual}{'-brilhante' if brilhante else ''}-{hid}"
                        page.screenshot(path=str(OUT / f"{nome}.jpg"), quality=70, type='jpeg')
                        cinem = est is not None
                        esperado = not brilhante
                        bom = cinem == esperado and (not cinem or (est['cantos'] == 0 and 2 < est['opacoPct'] < 80))
                        ok &= bom
                        res.append({'caso': nome, 'ok': bom, 'cinematica': est, **info})
                        page.wait_for_timeout(8500)
                page.close()
            br.close()
    finally:
        server.shutdown()
    print(json.dumps(res, ensure_ascii=False, indent=1))
    print('TUDO OK' if ok else 'FALHOU')
    return 0 if ok else 1

if __name__ == '__main__':
    raise SystemExit(main())
