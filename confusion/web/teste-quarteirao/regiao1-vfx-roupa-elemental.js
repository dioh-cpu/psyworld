// Efeitos próprios do elemento da roupa dos iniciais F1 (guarda-roupa).
// Pedido do usuário (16/12/2026): a roupa shiny não muda só a cor; as
// habilidades ganham os efeitos do elemento novo. Sementil shiny = Psíquico,
// Gotalume shiny = Fantasma. Cada golpe troca o clipe da espécie por um
// clipe já publicado do elemento e ganha por cima uma camada desenhada no
// código (aura no conjurador, projéteis e impacto nos alvos). Nenhuma mídia
// nova: os clipes são os dos lotes do Flow que o jogo já usa.
import { elementoDaRoupaInicial } from './regiao1-iniciais-visuais.js';
import { CLIPES_ELEMENTAIS } from './regiao1-vfx.js';

const C = CLIPES_ELEMENTAIS;
const TAU = Math.PI * 2;

// Clipe por tipo de golpe. filtro: ajuste de cor do clipe para a cor da
// roupa ('' = o clipe já tem a cor certa).
export const FX_ROUPA_ELEMENTAL = Object.freeze({
  psiquico: Object.freeze({
    um: { clip: C.psiquico, filtro: '' },          // olho psíquico no alvo
    area: { clip: C.aneis, filtro: '' },           // anéis magenta sobre o grupo
    apoio: { clip: C.bencao, filtro: '' },         // bênção rosa nos aliados
    cut: ['#6d28d9', '#ff9ee0'],
    cores: { forte: '#d13dd8', claro: '#ff9ee0', brilho: '#fff2fb', fundo: '#4b1fa3' },
  }),
  fantasma: Object.freeze({
    um: { clip: C.fantasma1, filtro: '' },          // serpente espectral violeta
    area: { clip: C.galaxia, filtro: '' },          // vórtice de almas violeta
    apoio: { clip: C.curaFantasma, filtro: 'hue-rotate(78deg) saturate(1.15)' }, // chama de alma (ciano levado ao violeta)
    cut: ['#2e1065', '#c4b5fd'],
    cores: { forte: '#9b5cff', claro: '#d3b8ff', brilho: '#f8f2ff', fundo: '#14072e' },
  }),
});

// Elemento com efeito próprio da roupa que o Onírico veste, ou null.
export function elementoFxRoupa(u) {
  const el = elementoDaRoupaInicial(u);
  return el && Object.hasOwn(FX_ROUPA_ELEMENTAL, el) ? el : null;
}

const tipoDoGolpe = (hab) => (hab.tipo === 'dano' ? (hab.alvo === 'todos' ? 'area' : 'um') : 'apoio');

// Evento para o tocador de VFX com o clipe do elemento da roupa no lugar do
// clipe da espécie. O motor não vê esta cópia (só apresentação).
export function eventoComFxRoupa(ev, elemento) {
  const fx = FX_ROUPA_ELEMENTAL[elemento];
  const hab = ev?.hab;
  if (!fx || !hab || !['dano', 'cura', 'apoio'].includes(hab.tipo) || ev.tipo === 'atacar') return null;
  const plano = fx[tipoDoGolpe(hab)];
  if (!plano?.clip?.clip) return null;
  return {
    ev: { ...ev, hab: { ...hab, elemento, arteSuprema: { ...plano.clip, cut: fx.cut } } },
    filtro: plano.filtro,
  };
}

// ---------- camada desenhada ----------
const R = (a, b) => a + Math.random() * (b - a);
const ease = (u) => 1 - (1 - u) ** 3;
const janela = (u, a, b) => Math.max(0, Math.min(1, (u - a) / (b - a)));
const pulso = (u, a, b) => { const t = janela(u, a, b); return Math.sin(t * Math.PI); };

function medir(campo, el) {
  const base = campo.getBoundingClientRect();
  const sx = campo.clientWidth / (base.width || 1), sy = campo.clientHeight / (base.height || 1);
  const r = (el.querySelector('.un-fig') || el).getBoundingClientRect();
  const w = r.width * sx, h = r.height * sy;
  const x = (r.left - base.left) * sx + w / 2, pe = (r.bottom - base.top) * sy;
  return { x, y: pe - h * 0.45, w, h, topo: pe - h * 0.82, pe };
}

function brilho(g, x, y, r, cor, a = 1) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, cor); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
function estrela(g, x, y, r, cor, a) {
  g.globalAlpha = a; g.fillStyle = cor; g.beginPath();
  for (let k = 0; k < 8; k++) { const q = (k * TAU) / 8, rr = k % 2 ? r * 0.28 : r; g.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); }
  g.closePath(); g.fill();
}

// Mandala psíquica: dois anéis em sentidos opostos, com glifos e raios.
function mandala(g, x, y, rx, giro, cor, cor2, a) {
  g.save(); g.translate(x, y); g.scale(1, 0.34); g.globalAlpha = a;
  for (const [k, s] of [[1, 1], [0.72, -1.6]]) {
    g.save(); g.rotate(giro * s);
    g.strokeStyle = cor; g.lineWidth = 3; g.shadowColor = cor; g.shadowBlur = 14;
    g.beginPath(); g.arc(0, 0, rx * k, 0, TAU); g.stroke();
    g.lineWidth = 1.5; g.strokeStyle = cor2;
    g.beginPath(); g.arc(0, 0, rx * k * 0.86, 0, TAU); g.stroke();
    for (let i = 0; i < 12; i++) {
      g.rotate(TAU / 12);
      g.beginPath(); g.moveTo(rx * k * 0.86, 0); g.lineTo(rx * k * (i % 3 ? 0.93 : 1.0), 0); g.stroke();
      if (i % 3 === 0) { g.beginPath(); g.arc(rx * k * 0.93, 0, 3.2, 0, TAU); g.fillStyle = cor2; g.fill(); }
    }
    g.restore();
  }
  // triângulos entrelaçados (hexagrama) no centro
  g.rotate(-giro * 0.5); g.strokeStyle = cor2; g.lineWidth = 2; g.shadowBlur = 10;
  for (const d of [0, Math.PI]) {
    g.beginPath();
    for (let i = 0; i < 3; i++) { const q = d + (i * TAU) / 3 - Math.PI / 2; g.lineTo(Math.cos(q) * rx * 0.62, Math.sin(q) * rx * 0.62); }
    g.closePath(); g.stroke();
  }
  g.restore();
}

// Terceiro olho que se abre acima da cabeça.
function olho(g, x, y, s, abre, cor, cor2, a) {
  if (abre <= 0) return;
  g.save(); g.translate(x, y); g.globalAlpha = a;
  brilho(g, 0, 0, s * 2.2, cor, a * 0.55);
  g.globalAlpha = a; g.shadowColor = cor; g.shadowBlur = 16; g.lineWidth = 2.4; g.strokeStyle = cor2;
  g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.9 * abre, s, 0); g.quadraticCurveTo(0, s * 0.9 * abre, -s, 0); g.closePath();
  g.fillStyle = 'rgba(40,6,60,.55)'; g.fill(); g.stroke();
  g.fillStyle = cor; g.beginPath(); g.ellipse(0, 0, s * 0.3, s * 0.42 * abre, 0, 0, TAU); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, s * 0.1, s * 0.24 * abre, 0, 0, TAU); g.fill();
  g.restore();
}

// Cristal psíquico (losango com reflexo).
function cristal(g, x, y, s, ang, cor, cor2, a) {
  g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha = a; g.shadowColor = cor; g.shadowBlur = 12;
  g.fillStyle = cor; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.45, 0); g.lineTo(0, s); g.lineTo(-s * 0.45, 0); g.closePath(); g.fill();
  g.fillStyle = cor2; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.18, -s * 0.1); g.lineTo(0, s * 0.5); g.closePath(); g.fill();
  g.restore();
}

// Fogo-fátuo: chama em gota com brilho.
function fogoFatuo(g, x, y, s, t, cor, cor2, a) {
  const f = 1 + 0.12 * Math.sin(t * 40);
  brilho(g, x, y, s * 2.6, cor, a * 0.6);
  g.save(); g.translate(x, y); g.globalAlpha = a; g.shadowColor = cor; g.shadowBlur = 14;
  g.fillStyle = cor; g.beginPath(); g.moveTo(0, -s * 1.9 * f); g.bezierCurveTo(s * 0.9, -s * 0.6, s * 0.9, s, 0, s); g.bezierCurveTo(-s * 0.9, s, -s * 0.9, -s * 0.6, 0, -s * 1.9 * f); g.fill();
  g.fillStyle = cor2; g.beginPath(); g.ellipse(0, s * 0.25, s * 0.38, s * 0.55, 0, 0, TAU); g.fill();
  g.restore();
}

// Espírito: lençol com cauda ondulada e olhos.
function espirito(g, x, y, s, t, dir, cor, cor2, a) {
  g.save(); g.translate(x, y); g.scale(dir, 1); g.globalAlpha = a * 0.9; g.shadowColor = cor; g.shadowBlur = 18;
  const gr = g.createLinearGradient(0, -s, 0, s * 1.2); gr.addColorStop(0, cor2); gr.addColorStop(1, 'rgba(155,92,255,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-s * 0.8, s * 0.2); g.arc(0, -s * 0.2, s * 0.8, Math.PI, 0);
  for (let i = 0; i <= 4; i++) { const px = s * 0.8 - (i * s * 1.6) / 4; g.lineTo(px, s * (0.9 + 0.25 * Math.sin(t * 18 + i * 1.7))); }
  g.closePath(); g.fill();
  g.shadowBlur = 0; g.globalAlpha = a; g.fillStyle = '#1a0630';
  g.beginPath(); g.ellipse(s * 0.28, -s * 0.25, s * 0.13, s * 0.2, 0, 0, TAU); g.ellipse(-s * 0.18, -s * 0.25, s * 0.13, s * 0.2, 0, 0, TAU); g.fill();
  g.restore();
}

function hexagono(g, c, sobe, cor, cor2, a) {
  const r = c.w * 0.62, alt = c.h * 0.95 * sobe;
  g.save(); g.globalAlpha = a * 0.28;
  const gr = g.createLinearGradient(0, c.pe, 0, c.pe - alt); gr.addColorStop(0, cor); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(c.x - r, c.pe - alt, r * 2, alt);
  g.globalAlpha = a; g.strokeStyle = cor2; g.lineWidth = 2; g.shadowColor = cor; g.shadowBlur = 12;
  for (const y of [c.pe, c.pe - alt]) {
    g.beginPath();
    for (let i = 0; i < 6; i++) { const q = (i * TAU) / 6; g.lineTo(c.x + Math.cos(q) * r, y + Math.sin(q) * r * 0.3); }
    g.closePath(); g.stroke();
  }
  for (let i = 0; i < 6; i++) { const q = (i * TAU) / 6; if (Math.sin(q) < -0.1) continue; g.beginPath(); g.moveTo(c.x + Math.cos(q) * r, c.pe + Math.sin(q) * r * 0.3); g.lineTo(c.x + Math.cos(q) * r, c.pe - alt + Math.sin(q) * r * 0.3); g.stroke(); }
  g.restore();
}

function cenaPsiquica(g, t, A, alvos, apoio, cor) {
  const { forte, claro, brilho: br } = cor;
  // conjurador: mandala, olho e cristais em órbita (0–1,0 s)
  const aA = pulso(t, 0, 1.15);
  mandala(g, A.x, A.pe, A.w * 0.72, t * 2.4, forte, claro, aA);
  olho(g, A.x, A.topo - A.h * 0.1, Math.max(12, A.w * 0.16), ease(janela(t, 0.1, 0.45)), forte, claro, aA);
  for (let i = 0; i < 6; i++) {
    const q = t * 4 + (i * TAU) / 6, lanc = janela(t, 0.45 + i * 0.03, 0.85 + i * 0.03);
    const ox = A.x + Math.cos(q) * A.w * 0.55, oy = A.y + Math.sin(q) * A.h * 0.16;
    const alvo = alvos[i % Math.max(1, alvos.length)] || A;
    const k = ease(lanc), px = ox + (alvo.x - ox) * k, py = oy + (alvo.y - oy) * k - Math.sin(k * Math.PI) * 40;
    const a = janela(t, 0.05, 0.25) * (1 - janela(t, 0.82 + i * 0.03, 0.9 + i * 0.03));
    if (a > 0) cristal(g, px, py, Math.max(8, A.w * 0.08), q + k * 6, forte, br, a);
    if (lanc > 0 && lanc < 1) brilho(g, px, py, 22, claro, 0.5 * a);
  }
  // alvos: anéis que se fecham e floração de estrelas (0,8–2,0 s)
  for (const c of alvos) {
    const fecha = janela(t, 0.8, 1.25), r = c.w * (1.5 - 1.25 * ease(fecha));
    const a = pulso(t, 0.8, 1.45);
    if (a > 0) {
      g.save(); g.globalAlpha = a; g.strokeStyle = claro; g.shadowColor = forte; g.shadowBlur = 16;
      for (let k = 0; k < 3; k++) { g.lineWidth = 3 - k * 0.8; g.beginPath(); g.ellipse(c.x, c.y, r * (1 + k * 0.22), r * (1 + k * 0.22) * 0.62, t * (k % 2 ? -3 : 3), 0, TAU); g.stroke(); }
      g.restore();
    }
    if (apoio) hexagono(g, c, ease(janela(t, 0.85, 1.3)), forte, claro, pulso(t, 0.85, 2.0));
    const flor = janela(t, 1.2, 2.0);
    if (flor > 0 && flor < 1) {
      brilho(g, c.x, c.y, c.w * (0.4 + flor), br, (1 - flor) * 0.8);
      for (let i = 0; i < 12; i++) {
        const q = (i * TAU) / 12 + c.x, d = c.w * (0.2 + 0.9 * ease(flor));
        estrela(g, c.x + Math.cos(q) * d, c.y + Math.sin(q) * d * 0.7, 7 * (1 - flor) + 2, i % 2 ? claro : br, 1 - flor);
      }
    }
  }
}

function cenaFantasma(g, t, A, alvos, apoio, cor) {
  const { forte, claro, brilho: br, fundo } = cor;
  // conjurador: névoa no chão e fogos-fátuos em órbita
  const aA = pulso(t, 0, 1.2);
  if (aA > 0) {
    g.save(); g.globalAlpha = aA * 0.55; g.translate(A.x, A.pe); g.scale(1, 0.3);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, A.w * 0.9); gr.addColorStop(0, forte); gr.addColorStop(0.6, 'rgba(76,29,149,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, A.w * 0.9, 0, TAU); g.fill(); g.restore();
  }
  for (let i = 0; i < 5; i++) {
    const q = t * 3.2 + (i * TAU) / 5;
    const x = A.x + Math.cos(q) * A.w * 0.58, y = A.y - A.h * 0.05 + Math.sin(q) * A.h * 0.18 - Math.sin(t * 5 + i) * 6;
    const a = janela(t, 0.04 + i * 0.04, 0.3) * (1 - janela(t, 0.95, 1.25));
    if (a > 0) fogoFatuo(g, x, y, Math.max(6, A.w * 0.06), t + i, forte, br, a);
  }
  // espíritos voam do conjurador até cada alvo em ondas (0,35–1,1 s)
  const destinos = alvos.length ? alvos : [A];
  destinos.forEach((c, j) => {
    for (let i = 0; i < 2; i++) {
      const u = janela(t, 0.35 + i * 0.12 + j * 0.05, 1.0 + i * 0.12 + j * 0.05);
      if (u <= 0 || u >= 1) continue;
      const k = ease(u), dir = c.x >= A.x ? 1 : -1;
      const px = A.x + (c.x - A.x) * k, py = A.y - A.h * 0.1 + (c.y - A.y) * k - Math.sin(k * Math.PI) * (50 + i * 30) + Math.sin(u * 14) * 8;
      for (let s = 1; s <= 4; s++) brilho(g, px - (c.x - A.x) * 0.04 * s, py + s * 2, 14 - s * 2, forte, 0.25 * (1 - u));
      espirito(g, px, py, Math.max(12, A.w * 0.13), t, dir, forte, claro, Math.min(1, u * 4) * (1 - janela(u, 0.85, 1)));
    }
  });
  // alvos: redemoinho de almas subindo e anel de névoa (0,9–2,1 s)
  for (const c of alvos) {
    const a = pulso(t, 0.9, 2.1);
    if (a <= 0) continue;
    g.save(); g.globalAlpha = a * 0.7; g.translate(c.x, c.pe); g.scale(1, 0.3); g.strokeStyle = claro; g.lineWidth = 3; g.shadowColor = forte; g.shadowBlur = 18;
    g.beginPath(); g.arc(0, 0, c.w * (0.5 + 0.3 * janela(t, 0.9, 1.6)), 0, TAU); g.stroke(); g.restore();
    for (let i = 0; i < 9; i++) {
      const u = (t * 0.9 + i / 9) % 1, q = u * TAU * 1.5 + i;
      const x = c.x + Math.cos(q) * c.w * 0.45 * (1 - u * 0.5), y = c.pe - u * c.h * 1.05;
      fogoFatuo(g, x, y, 3 + (1 - u) * 4, t + i, apoio ? claro : forte, br, a * (1 - u));
    }
    if (apoio) brilho(g, c.x, c.y, c.w * 0.75, claro, a * 0.35);
    else brilho(g, c.x, c.y, c.w * 0.6, fundo === '#14072e' ? forte : fundo, a * 0.3);
  }
}

// Toca a camada desenhada do elemento por cima do golpe. Não bloqueia o motor:
// devolve uma promessa que termina quando a camada some.
export function tocarCamadaRoupaElemental(ctx, ev, elemento) {
  const fx = FX_ROUPA_ELEMENTAL[elemento];
  const campo = ctx?.campo, A = ctx?.no?.(ev?.ator);
  if (!fx || !campo || !A || typeof document === 'undefined' || ctx.rapido) return Promise.resolve();
  const W = campo.clientWidth, H = campo.clientHeight;
  if (!W || !H) return Promise.resolve();
  const dpr = Math.min(1.5, globalThis.devicePixelRatio || 1);
  const cv = document.createElement('canvas');
  cv.className = 'vfx-roupa-elemental'; cv.dataset.elemento = elemento;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:89;mix-blend-mode:screen';
  campo.append(cv);
  const g = cv.getContext('2d');
  if (!g) { cv.remove(); return Promise.resolve(); }
  const apoio = ev.hab?.tipo !== 'dano';
  const ids = (ev.alvos || []).map((r) => r.id);
  const alvosEl = (ids.length ? ids : [ev.alvo || ev.ator]).map((id) => ctx.no(id)).filter(Boolean);
  const k = Math.max(0.35, ctx.k || 1), dur = 2.2;
  const cena = elemento === 'psiquico' ? cenaPsiquica : cenaFantasma;
  return new Promise((fim) => {
    const t0 = performance.now();
    const quadro = (agora) => {
      const t = (agora - t0) / 1000 / k;
      if (t >= dur || !cv.isConnected) { cv.remove(); fim(); return; }
      // remede a cada quadro: as figuras se mexem (reação, pose de ataque)
      const a = medir(campo, A), alvos = alvosEl.filter((e) => e.isConnected).map((e) => medir(campo, e));
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
      cena(g, t, a, alvos, apoio, fx.cores);
      g.globalAlpha = 1; g.shadowBlur = 0;
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  });
}
