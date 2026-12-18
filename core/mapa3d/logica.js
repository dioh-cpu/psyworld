// Lógica pura do mapa 3D (sem Three.js): dá para testar no Node.
export const CFG = {
  PLAYER_RADIUS: 0.3, PLAYER_SPEED: 3.2, STEP_MAX: 0.5, LEVEL_H: 0.5, YAW_BASE_DEG: 45,
};
// '0'..'4' = chão com altura (nível), '#' = parede, '~' = água (bloqueia)
export function criarMundo(mapa, cfg = CFG) {
  const rows = mapa.linhas, H = rows.length, W = rows[0].length;
  function cell(x, z) {
    if (x < 0 || z < 0 || x >= W || z >= H) return { solid: true, h: 0, tipo: 'fora' };
    const c = rows[z][x];
    if (c === '#') return { solid: true, h: 3 * cfg.LEVEL_H, tipo: 'parede' };
    if (c === '~') return { solid: true, h: -0.25, tipo: 'agua' };
    const n = Number(c);
    return { solid: false, h: n * cfg.LEVEL_H, tipo: n >= 2 ? 'pedra' : 'grama' };
  }
  // círculo do jogador contra células sólidas ou com desnível maior que o degrau
  function bloqueia(px, pz, alturaAtual) {
    const r = cfg.PLAYER_RADIUS;
    for (let z = Math.floor(pz - r); z <= Math.floor(pz + r); z++)
      for (let x = Math.floor(px - r); x <= Math.floor(px + r); x++) {
        const c = cell(x, z);
        if (!c.solid && Math.abs(c.h - alturaAtual) <= cfg.STEP_MAX + 1e-6) continue;
        const nx = Math.max(x, Math.min(px, x + 1)), nz = Math.max(z, Math.min(pz, z + 1));
        if ((px - nx) ** 2 + (pz - nz) ** 2 < r * r) return true;
      }
    return false;
  }
  return { W, H, cell, bloqueia };
}
// eixos da tela projetados no chão para um giro (graus) da câmera
export function eixosTela(yawDeg) {
  const y = yawDeg * Math.PI / 180;
  return { right: { x: Math.cos(y), z: -Math.sin(y) }, up: { x: -Math.sin(y), z: -Math.cos(y) } };
}
// um passo de movimento; inp = vetor na tela {x: direita, y: para cima} ou null
export function passo(mundo, player, inp, yawDeg, dt, cfg = CFG) {
  if (inp) {
    const { right, up } = eixosTela(yawDeg), v = cfg.PLAYER_SPEED * dt;
    const altura = () => mundo.cell(Math.floor(player.x), Math.floor(player.z)).h;
    const mx = (right.x * inp.x + up.x * inp.y) * v, mz = (right.z * inp.x + up.z * inp.y) * v;
    if (!mundo.bloqueia(player.x + mx, player.z, altura())) player.x += mx; // desliza por eixo
    if (!mundo.bloqueia(player.x, player.z + mz, altura())) player.z += mz;
    // guarda a direção no MUNDO; o quadro sai dela projetada na tela (ver atualizarQuadro)
    const len = Math.hypot(mx, mz); if (len > 0) { player.wx = mx / len; player.wz = mz / len; }
  }
  const alvo = mundo.cell(Math.floor(player.x), Math.floor(player.z)).h;
  player.y += (alvo - player.y) * Math.min(1, dt * 14);
}
// quadro da folha: 0 frente-esq, 1 frente-dir, 2 costas-esq, 3 costas-dir
export const QUADROS = ['frente-esq', 'frente-dir', 'costas-esq', 'costas-dir'];
export const quadro = (p) => (p.frente ? 0 : 2) + (p.esq ? 0 : 1);
// Escolhe o quadro pelo quadrante NA TELA da última direção no mundo, com histerese.
// Chamar a cada quadro: assim, girando a câmera parado, o personagem segue olhando
// para o mesmo lado do mundo e o sprite troca sozinho.
export function atualizarQuadro(p, yawDeg) {
  if (p.wx === undefined) return quadro(p);
  const { right, up } = eixosTela(yawDeg);
  const sx = p.wx * right.x + p.wz * right.z, sy = p.wx * up.x + p.wz * up.z;
  if (Math.abs(sy) > 0.2) p.frente = sy < 0;
  if (Math.abs(sx) > 0.2) p.esq = sx < 0;
  return quadro(p);
}
