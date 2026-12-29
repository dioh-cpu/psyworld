// Teste da lógica sem navegador:  node teste-logica.mjs
import { MAPA } from './mapa-teste.js';
import { criarMundo, passo, atualizarQuadro, QUADROS, eixosTela } from './logica.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALHA') + ' ' + m); if (!c) falhas++; };
const mundo = criarMundo(MAPA);
const novo = () => { const p = { x: MAPA.inicio[0] + 0.5, z: MAPA.inicio[1] + 0.5, y: 0, frente: true, esq: true }; p.y = mundo.cell(Math.floor(p.x), Math.floor(p.z)).h; return p; };
const anda = (p, inp, yaw, seg) => { for (let i = 0; i < seg * 60; i++) passo(mundo, p, inp, yaw, 1 / 60); };
// 1) eixos da tela ortogonais e unitários nos 4 giros
for (const k of [0, 1, 2, 3]) { const { right: r, up: u } = eixosTela(45 + 90 * k); ok(Math.abs(r.x * u.x + r.z * u.z) < 1e-9 && Math.abs(Math.hypot(r.x, r.z) - 1) < 1e-9, `eixos ortogonais no giro ${k}`); }
// 2) nunca atravessa parede nem entra em água: anda 6 s em 8 direções, em cada giro
for (const k of [0, 1, 2, 3]) for (let a = 0; a < 8; a++) {
  const p = novo(), inp = { x: Math.cos(a * Math.PI / 4), y: Math.sin(a * Math.PI / 4) };
  let invadiu = false;
  for (let i = 0; i < 360; i++) { passo(mundo, p, inp, 45 + 90 * k, 1 / 60); if (mundo.cell(Math.floor(p.x), Math.floor(p.z)).solid) invadiu = true; }
  if (invadiu) ok(false, `invadiu sólido no giro ${k}, direção ${a}`);
}
ok(true, 'nenhuma invasão de parede/água em 32 trajetos de 6 s');
// 3) sobe degrau de 0,5 e não sobe de 1,0 de uma vez
{ const p = { x: 4.5, z: 4.5, y: 0.5, frente: true, esq: true }; // célula '1' em (4,4)
  ok(!mundo.bloqueia(5.5, 5.5, 0.5), 'de altura 0,5 pode ir para célula de 1,0 (degrau 0,5)');
  ok(mundo.bloqueia(6.5, 6.5, 0.0), 'de altura 0 não sobe direto para célula de 1,5'); }
// 4) direção do sprite segue o quadrante da TELA em qualquer giro
for (const k of [0, 1, 2, 3]) {
  const casos = [[{ x: -1, y: -1 }, 'frente-esq'], [{ x: 1, y: -1 }, 'frente-dir'], [{ x: -1, y: 1 }, 'costas-esq'], [{ x: 1, y: 1 }, 'costas-dir']];
  for (const [inp, esperado] of casos) { const p = novo(); passo(mundo, p, inp, 45 + 90 * k, 1 / 60); ok(QUADROS[atualizarQuadro(p, 45 + 90 * k)] === esperado, `giro ${k}: ${JSON.stringify(inp)} -> ${esperado}`); }
}
// 5) vertical puro mantém o lado anterior (histerese)
{ const p = novo(); passo(mundo, p, { x: 1, y: 1 }, 45, 1 / 60); atualizarQuadro(p, 45); passo(mundo, p, { x: 0, y: -1 }, 45, 1 / 60); ok(QUADROS[atualizarQuadro(p, 45)] === 'frente-dir', 'descer reto mantém o lado direito'); }
// 6) parada contra parede: empurra 4 s e fica parado colado nela
{ const p = novo(); anda(p, { x: 0.7071, y: 0.7071 }, 45, 4); const antes = { ...p }; anda(p, { x: 0.7071, y: 0.7071 }, 45, 1); ok(Math.hypot(p.x - antes.x, p.z - antes.z) < 1e-6, 'empurrando contra a parede, fica parado'); }
// 7) girar a câmera parado: o personagem continua olhando para o mesmo lado do mundo
{ const p = novo(); passo(mundo, p, { x: 1, y: -1 }, 45, 1 / 60); ok(QUADROS[atualizarQuadro(p, 45)] === 'frente-dir', 'antes do giro: frente-dir');
  ok(QUADROS[atualizarQuadro(p, 135)] === 'frente-esq', 'giro de +90° parado: vira frente-esq');
  ok(QUADROS[atualizarQuadro(p, 225)] === 'costas-esq', 'giro de +180° parado: vira costas-esq'); }

for (const linha of ['012', '022', '200', '0~0', '0#0']) {
  const grade = criarMundo({ linhas: [linha] });
  const p = { x: 0.5, z: 0.5, y: grade.cell(0, 0).h };
  for (let i = 0; i < 120; i++) passo(grade, p, { x: 1, y: 0 }, 0, 1 / 60);
  ok(linha === '012' ? p.x > 2 && p.y > 0.99 : p.x <= 0.7, 'trajeto ' + linha);
}
process.exitCode = falhas ? 1 : 0;
