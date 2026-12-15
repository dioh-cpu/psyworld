// Revelação de invocações e de ovos do Passe. Só apresenta: o resultado chega pronto do sistema (cartas com tier, arte e extra),
// inclusive ao reabrir o painel (`revelados` diz quais já foram abertas; `aoRevelar(i)` avisa o sistema para gravar).
// Cartas começam de costas (verso do banner); ao tocar: preparação curta → virada nítida → impacto com som → leitura do resultado.
// A intensidade cresce de T1 a T5 e a paleta segue a edição (Halloween, Dinossauros, Adventurer, Elementais, Dragões).
// Respeita volume, reduzir movimento e Pular. Efeitos de partículas reaproveitam o motor da batalha.
import { setaTutorial } from './regiao1-tutoriais-modos.js';
import { criarAvisoBrilhanteRevelacao, ehBrilhanteRevelado } from './regiao1-revelacao-brilhante.js';
import { attrsBrilhante } from './regiao1-brilhante.js';
import { camada, particula, rajada, convergir, onda, luz, linhasFoco, coluna, raiosLuz, livre, R } from './regiao1-vfx-motor.js';
import { ELEM } from './regiao1-vfx.js';
import { pref, tocar, proximoVolume, iconeVolume } from './regiao1-sfx.js';
import { garantirEstiloOvos, renderIconeOvo, visualOvo } from './regiao1-ovo-ui.js';
import { prepararArteBanner } from './regiao1-banner-enquadramento.js';

const ESP = (ms) => new Promise((r) => setTimeout(r, ms));
// O "Confirmar ×10" nasce sobre a metade direita do "Invocar novamente ×10"
// (medido: mesma faixa, alinhado à direita), então o 2º clique de um duplo
// clique confirmaria o gasto sem o jogador ver a cotação. Mesma janela das
// travas de duplo clique (N367) e da loja de Halloween.
export const JANELA_CONFIRMACAO_REPETIR_DEZ_MS = 800;
export function confirmacaoRepetirDezPronta(armadaEm, agoraMs = Date.now()) {
  return Number.isFinite(armadaEm) && armadaEm > 0 && agoraMs - armadaEm >= JANELA_CONFIRMACAO_REPETIR_DEZ_MS;
}
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const ART_BANNER = 'assets/confusion/interface/banner';
// Paletas por edição: c1 (fundo), c2 (brilho), c3 (acento)
export const EDICOES = {
  padrao: { nome: 'Banner', c1: '#3b1d4a', c2: '#f3a458', c3: '#c084fc' },
  semanal: { nome: 'Semanal', c1: '#26184b', c2: '#c9a1ff', c3: '#a8ffe5' },
  halloween: { nome: 'Halloween', c1: '#450a0a', c2: '#f97316', c3: '#a855f7' }, // paleta do Abyssar: sangue, abóbora e violeta
  dinossauros: { nome: 'Dinossauros', c1: '#451a03', c2: '#f59e0b', c3: '#fde68a' }, // âmbar
  adventurer: { nome: 'Adventurer', c1: '#431407', c2: '#fbbf24', c3: '#ea580c' }, // dourado de outono
  elementais: { nome: 'Elementais', porElemento: true },
  dragoes: { nome: 'Dragões', luz: { c1: '#422006', c2: '#fde68a', c3: '#ffffff' }, sombra: { c1: '#0b0618', c2: '#7c3aed', c3: '#f0abfc' } },
};
export const TIER = {
  1: { cor: '#cbd5e1', prep: 120, n: 10, nome: 'Comum' },
  2: { cor: '#4ade80', prep: 180, n: 16, nome: 'Incomum' },
  3: { cor: '#60a5fa', prep: 300, n: 24, nome: 'Raro' },
  4: { cor: '#c084fc', prep: 520, n: 34, nome: 'Épico' },
  5: { cor: '#fbbf24', prep: 1150, n: 48, nome: 'Lendário' },
};
function paleta(ed, carta) {
  const E = EDICOES[ed] || EDICOES.padrao;
  if (E.porElemento) { const el = ELEM[carta.elemento] || ELEM.neutro; return { c1: '#0f0a1a', c2: el.cor, c3: el.cor2 }; }
  if (ed === 'dragoes') return carta.lado === 'sombra' ? E.sombra : E.luz;
  return E;
}

let cssOk = false;
const CSS = `
.rv{position:fixed;inset:0;z-index:140;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% 45%,var(--c1,#1d1028) 0,#07040c 75%);color:#fff7ed;font:13px system-ui,sans-serif;user-select:none;-webkit-user-select:none;overflow:hidden;padding:env(safe-area-inset-top,0) env(safe-area-inset-right,0) env(safe-area-inset-bottom,0) env(safe-area-inset-left,0)}
dialog.rv{width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;box-sizing:border-box}
dialog.rv:not([open]){display:none}
.rv-ovo[role="button"]:focus-visible,.rv-grade-invocacao .rv-carta[role="button"]:focus-visible{outline:2px solid #ffe6a5;outline-offset:6px}
.rv-topo{position:relative;z-index:5;display:flex;align-items:center;gap:8px;padding:8px 12px}
.rv-topo b{flex:1;font-size:15px;letter-spacing:.04em;text-shadow:0 0 12px var(--c2)}
.rv-topo:has([data-rv-repetir]){flex-wrap:wrap}
.rv-topo [data-rv-repetir],.rv-repetir-acoes button{white-space:nowrap}
.rv-repetir-acoes{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:6px;max-width:100%}
.rv-repetir-acoes[hidden]{display:none}
.rv-repetir-acoes span{font-size:12px;text-align:right}
.rv-repetir-acoes button:disabled{opacity:.5;cursor:not-allowed}
.rv button{font:inherit;color:#fff7ed;background:rgba(20,10,30,.75);border:1px solid rgba(255,255,255,.28);border-radius:8px;padding:6px 10px;cursor:pointer;min-height:34px}
.rv button.pri{background:linear-gradient(#f3a458,#c2410c);border-color:#fde68a;color:#1b0b05;font-weight:800}
.rv-mesa{position:relative;flex:1;display:flex;align-items:center;justify-content:center;z-index:3}
.rv-mesa-cartas{min-height:0;min-width:0;padding:0 12px var(--rv-aviso,24px)}
.rv-grade{display:grid;gap:var(--gap,10px);grid-template-columns:repeat(var(--cols,5),var(--w));justify-content:center}
.rv-grade-invocacao{display:flex;flex-wrap:wrap;width:calc(var(--cols)*var(--w) + (var(--cols) - 1)*var(--gap))}
.rv-grade-invocacao .rv-carta{flex:none}
.rv-grade-invocacao .rv-ver-ficha{position:absolute;inset:0;z-index:3;display:flex;align-items:flex-start;justify-content:center;padding:4px 2px 0;border:0;border-radius:8px;background:transparent;color:#fff6df;cursor:pointer}
.rv-grade-invocacao .rv-ver-ficha span{padding:2px 4px;border:1px solid #f8d78c99;border-radius:4px;background:#221630ef;font:700 clamp(9px,1.4vw,12px)/1.15 system-ui,sans-serif}
.rv-grade-invocacao .rv-ver-ficha:hover span,.rv-grade-invocacao .rv-ver-ficha:focus-visible span{background:#6b401b}
.rv-grade-invocacao .rv-ver-ficha:focus-visible{outline:2px solid #ffe6a5;outline-offset:2px}
.rv-carta{position:relative;width:var(--w);height:calc(var(--w)*1.25);perspective:900px;cursor:pointer}
.rv-gira{position:absolute;inset:0;transform-style:preserve-3d}
.rv-carta.aberta .rv-gira{transform:rotateY(180deg)}
.rv-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:6%;overflow:hidden}
.rv-verso{background:center/100% 100% no-repeat}
.rv-frente{transform:rotateY(180deg)}
.rv-fundo{position:absolute;inset:6%;border-radius:4%}
.rv-arte{position:absolute;z-index:2;left:9%;top:20%;width:82%;height:62%;object-fit:contain;object-position:center;filter:drop-shadow(0 0 5px rgba(255,255,255,.35)) drop-shadow(0 6px 6px rgba(0,0,0,.6))}
/* Molduras da invocação: mesmo metal e cores de raridade do jogo, com uma
   placa própria para o nome, sem alterar escala, verso ou ordem das cartas. */
.rv:has(.rv-grade-invocacao) .rv-topo b{font-family:Georgia,"Times New Roman",serif;font-weight:700}
.rv-grade-invocacao .rv-frente{isolation:isolate;background:#17101f}
.rv-grade-invocacao .rv-frente::before{content:"";position:absolute;inset:7%;z-index:0;border-radius:5%;pointer-events:none;background:linear-gradient(180deg,#08061280 0%,transparent 28%,transparent 62%,#080612cc 100%);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tc) 50%,transparent)}
.rv-grade-invocacao .rv-moldura{z-index:3;filter:drop-shadow(0 1px 1px #0e0a14) drop-shadow(0 0 calc(var(--w)*.025) color-mix(in srgb,var(--tc) 48%,transparent))}
.rv-grade-invocacao .rv-arte{filter:drop-shadow(0 5px 7px #090510b0)}
.rv-grade-invocacao .rv-nome{z-index:2;left:9%;right:9%;bottom:6.5%;min-height:13%;display:flex;align-items:center;justify-content:center;padding:2px 3px;border-block:1px solid color-mix(in srgb,var(--tc) 60%,transparent);background:linear-gradient(180deg,#2a1d35,#140e20);color:#fff0d6;font:700 clamp(10px,calc(var(--w)*.105),22px)/1.08 Georgia,"Times New Roman",serif;white-space:normal;overflow-wrap:anywhere;text-shadow:0 1px 2px #080610}
.rv-grade-invocacao .rv-tier{z-index:4}
.rv-grade-invocacao .rv-frente .rv-fundo{z-index:-1}
.rv-moldura{position:absolute;z-index:1;inset:0;width:100%;height:100%;pointer-events:none}
.rv-nome{position:absolute;z-index:3;left:8%;right:8%;bottom:7%;text-align:center;font-weight:800;font-size:calc(var(--w)*.095);line-height:1.1;text-shadow:0 1px 2px #000,0 0 8px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rv-tier{position:absolute;z-index:3;left:50%;top:10.5%;translate:-50% 0;padding:0 .5em;border-radius:1em;background:rgba(10,5,16,.78);border:1px solid var(--tc);color:var(--tc);font-weight:900;font-size:calc(var(--w)*.075);white-space:nowrap;text-shadow:0 0 6px var(--tc)}
.rv-carta.aberta.t5 .rv-frente{box-shadow:0 0 calc(var(--w)*.12) #fbbf24}
.rv-carta.aberta.t4 .rv-frente{box-shadow:0 0 calc(var(--w)*.08) #c084fc}
.rv-extra{position:absolute;right:-14%;bottom:-6%;width:46%;height:46%;border-radius:8%;overflow:hidden;opacity:0;transform:scale(.4) rotate(-12deg);box-shadow:0 0 12px #fbbf24;background:linear-gradient(#7c2d12,#1c0a05);border:2px solid #fbbf24;pointer-events:none}
.rv-extra img{width:100%;height:78%;object-fit:contain}
.rv-extra i{display:block;text-align:center;font-style:normal;font-weight:800;font-size:calc(var(--w)*.06);color:#fde68a}
.rv-dica{position:absolute;left:0;right:0;bottom:4%;text-align:center;opacity:.8;z-index:4;pointer-events:none}
.rv-faixa{position:absolute;left:-10%;right:-10%;top:50%;translate:0 -50%;padding:.4em 0;text-align:center;font:italic 900 clamp(20px,5vw,46px)/1 system-ui;letter-spacing:.06em;background:linear-gradient(90deg,transparent,rgba(0,0,0,.75) 20%,rgba(0,0,0,.75) 80%,transparent);color:#fff;-webkit-text-stroke:1px var(--c2);text-shadow:0 0 18px var(--c2);z-index:6;pointer-events:none}
.rv-campo{position:absolute;inset:0;z-index:4;pointer-events:none}
.rv-ovo{position:relative;width:var(--w);height:calc(var(--w)*1.28);cursor:pointer;transform-origin:50% 90%}
.rv-ovo [data-cw-ovo]{position:absolute;inset:0;width:100%;height:100%}
.rv-ovo [data-cw-ovo] .cw-ovo-casca{inset:1% 2% 2%}
.rv-ovo [data-cw-ovo-shiny]::before{inset:-1% 0 0}
.rv-ovo svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.rv-ovo svg path{fill:none;stroke:#fff8dc;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 6px var(--o2));stroke-dasharray:400;stroke-dashoffset:400}
.rv-rotulo{position:absolute;left:50%;top:6%;translate:-50% 0;z-index:5;padding:.25em .9em;border-radius:1em;background:rgba(10,5,16,.8);border:1px solid var(--tc);color:#fff7ed;font:800 clamp(14px,3.4vw,22px)/1.2 system-ui;text-shadow:0 0 10px var(--tc);max-width:calc(100% - 16px);box-sizing:border-box;text-align:center}
.rv-rapida{position:fixed;left:50%;top:18%;translate:-50% 0;z-index:141;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;pointer-events:auto}
.rv-chip{display:flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:rgba(20,10,30,.92);border:1px solid #f3a458;color:#fff7ed;font:700 14px system-ui;box-shadow:0 0 14px rgba(243,164,88,.45)}
.rv-chip img{width:26px;height:26px;object-fit:contain}
.rv[data-rv-edicao="semanal"]{background:radial-gradient(ellipse at 50% 70%,#22483f51,transparent 70%),radial-gradient(ellipse at 50% 35%,#43286b,#100c22 70%,#080915)}
.rv[data-rv-edicao="semanal"] .rv-topo{border-bottom:1px solid #ab89d23f;background:#17132b}
.rv[data-rv-edicao="semanal"] .rv-topo b{color:#f4e4ff;text-shadow:none}
.rv[data-rv-edicao="semanal"] button.pri{background:linear-gradient(135deg,#dfc0ff,#b1f2df);border-color:#e5cdfb;color:#22163c}
.rv[data-rv-edicao="semanal"] .rv-verso{display:grid;place-items:center;border:1px solid #c7a2ff;background:radial-gradient(ellipse at 48% 38%,#614b8d,#2d214a 64%,#18182d);box-shadow:inset 0 0 0 3px #211a37,inset 0 0 0 4px #b9a0e063}
.rv[data-rv-edicao="semanal"] .rv-verso::before{content:"";position:absolute;inset:12%;border:1px solid #d9b7ff62;border-radius:46% 46% 38% 38%;background:repeating-conic-gradient(from 30deg at 50% 55%,transparent 0deg 20deg,#bcefe621 25deg 30deg)}
.rv[data-rv-edicao="semanal"] .rv-verso::after{content:"✦";position:relative;color:#bcffe7;font-size:calc(var(--w)*.50);text-shadow:0 0 12px #cd9efc}
.rv[data-rv-edicao="semanal"] .rv-arte{top:17%;height:59%}
.rv[data-rv-edicao="semanal"] .rv-semanal-item .rv-arte{left:23%;width:54%;top:17%;height:50%}
.rv[data-rv-edicao="semanal"] .rv-nome{z-index:4;left:11%;right:11%;bottom:6%;min-height:19%;font-size:clamp(9px,calc(var(--w)*.105),22px);background:linear-gradient(#382950,#151226)}
.rv[data-rv-edicao="semanal"] .rv-semanal-destaque .rv-tier{border-color:#a8ffe5;color:#c6ffe9}
.rv[data-rv-edicao="semanal"] .rv-semanal-destaque .rv-frente{box-shadow:inset 0 0 0 2px #a8ffe5}
.rv[data-rv-edicao="semanal"] .rv-semanal-aura{position:absolute;inset:-14%;border:3px solid #a8ffe5;border-radius:35%;box-shadow:0 0 9px #c9a1ff;opacity:0;pointer-events:none;z-index:4;animation:rv-semanal-pulso .43s ease-out}
.rv[data-rv-edicao="semanal"] .rv-semanal-destaque .rv-semanal-aura{animation-duration:.78s;border-width:4px}
@keyframes rv-semanal-pulso{0%{transform:scale(.72) rotate(-9deg);opacity:.82}100%{transform:scale(1.42) rotate(10deg);opacity:0}}
@media (prefers-reduced-motion: reduce){.rv-ovo svg path{transition:none}.rv .rv-semanal-aura{animation:none}}`;
const injetar = () => { if (cssOk) return; cssOk = true; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); };

// ---------- estrutura comum ----------
export function removerPalcoRevelacao(el, campo) {
  // O motor Canvas mantém um rAF enquanto houver partículas. Não tente
  // desenhar este palco no quadro em que o painel do jogo está voltando.
  if (campo._fx) campo._fx.itens.length = 0;
  el.remove();
}

function criarPalco({ titulo, ed, raiz, modal = false }) {
  injetar();
  const E = EDICOES[ed] || EDICOES.padrao, base = E.porElemento ? EDICOES.padrao : ed === 'dragoes' ? E.luz : E;
  const el = document.createElement(modal ? 'dialog' : 'div'); el.className = 'rv'; el.style.setProperty('--c1', base.c1); el.style.setProperty('--c2', base.c2);
  el.innerHTML = `<div class="rv-topo"><b>${esc(titulo)}</b><button data-vol="1" title="Volume">${iconeVolume()}</button><button data-pular="1">Pular</button></div><div class="rv-mesa"></div><div class="rv-campo"></div><div class="rv-dica"></div>`;
  if (ed === 'semanal') el.dataset.rvEdicao = ed;
  if (modal) el.setAttribute('aria-label', titulo);
  document.body.append(el);
  const campo = el.querySelector('.rv-campo');
  const mobile = matchMedia('(pointer: coarse)').matches;
  const ctx = { arena: el, campo, k: pref.reduzir ? 0.6 : 1, dens: mobile ? 0.55 : 1 };
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-vol]'); if (b) { proximoVolume(); b.textContent = iconeVolume(); tocar('toque'); } });
  const remover = () => removerPalcoRevelacao(el, campo);
  return { el, remover, mesa: el.querySelector('.rv-mesa'), dica: el.querySelector('.rv-dica'), ctx, M: () => camada(ctx), raiz, mobile };
}
const centro = (P, alvo) => { const a = P.el.getBoundingClientRect(), r = alvo.getBoundingClientRect(); return { x: r.left + r.width / 2 - a.left, y: r.top + r.height / 2 - a.top, w: r.width, h: r.height, topo: r.top - a.top, pe: r.bottom - a.top }; };
function tremerPalco(P, forca, ms) { if (pref.reduzir) return; const n = Math.round(ms / 34), kf = []; for (let i = 0; i <= n; i++) { const q = 1 - i / n, f = forca * q; kf.push({ transform: `translate(${R(-f, f)}px,${R(-f, f) * 0.7}px)` }); } kf[n] = { transform: 'none' }; P.mesa.animate(kf, { duration: ms }); }
function flashPalco(P, cor, ms = 200, op = 0.5) { const f = document.createElement('i'); f.style.cssText = `position:absolute;inset:0;background:${cor};opacity:0;pointer-events:none;z-index:7`; P.el.append(f); f.animate([{ opacity: op }, { opacity: 0 }], { duration: ms }); setTimeout(() => f.remove(), ms + 40); }
function faixa(P, txt, cor, ms = 1300) { const f = document.createElement('div'); f.className = 'rv-faixa'; f.style.setProperty('--c2', cor); f.textContent = txt; P.el.append(f); f.animate([{ opacity: 0, letterSpacing: '.5em', transform: 'scaleY(.2)' }, { opacity: 1, letterSpacing: '.06em', transform: 'scaleY(1)', offset: 0.18 }, { opacity: 1, offset: 0.8 }, { opacity: 0, transform: 'scaleY(.6)' }], { duration: ms, fill: 'forwards' }); setTimeout(() => f.remove(), ms + 50); }
// Estrelas vêm do dado verdadeiro do Onírico (1–30, mostradas até 6 ícones + número); o tier fica só na moldura
const estrelas = (n) => (n > 6 ? `★×${n}` : '★'.repeat(n));

// Frente da carta (Onírico, tier, moldura e, no Adventurer, a carta extra)
function htmlCarta(P, carta, i, ed) {
  const t = Math.max(1, Math.min(5, carta.tier || 1)), pal = paleta(ed, carta), tc = TIER[t].cor, r = P.raiz;
  const semanal = ed === 'semanal';
  const destaqueSemanal = semanal && carta.tier === 6;
  return `<div class="rv-carta t${t}${destaqueSemanal ? ' rv-semanal-destaque' : semanal && (!carta.especie || carta.item) ? ' rv-semanal-item' : ''}" data-i="${i}" style="--tc:${destaqueSemanal ? '#a8ffe5' : tc}"><div class="rv-gira"><div class="rv-face rv-verso"${semanal ? '' : ` style="background-image:url('${r}${ART_BANNER}/verso.png')"`}></div>
    <div class="rv-face rv-frente"><div class="rv-fundo" style="background:radial-gradient(circle at 50% 45%, #fff6 0, ${pal.c2}dd 22%, ${pal.c1} 66%, #07040c 100%)"></div>${carta.arte ? `<img class="rv-arte" data-arte-banner src="${r}${esc(carta.arte)}"${ehBrilhanteRevelado(carta) && !carta.artePropriaShiny ? attrsBrilhante({ especie: carta.especie, shiny: true }) : ''} alt="">` : `<div class="rv-arte" style="display:grid;place-items:center;font-size:calc(var(--w)*.42)">${esc(carta.icone || '✨')}</div>`}<img class="rv-moldura" src="${r}${ART_BANNER}/moldura-${t}.png" alt="">${destaqueSemanal ? '<div class="rv-tier">T6 · Exclusivo</div>' : carta.estrelas > 0 || carta.nivel ? `<div class="rv-tier">${carta.nivel ? `Nv. ${carta.nivel}` : ''}${carta.nivel && carta.estrelas > 0 ? ' · ' : ''}${carta.estrelas > 0 ? estrelas(carta.estrelas) : ''}</div>` : ''}<div class="rv-nome">${ehBrilhanteRevelado(carta) ? '✨ ' : ''}${esc(carta.nome || carta.especie)}${ehBrilhanteRevelado(carta) ? ' · Shiny' : ''}</div></div></div>
    ${carta.extra ? `<div class="rv-extra">${carta.arte ? `<img src="${r}${esc(carta.arte)}" alt="">` : ''}<i>+ ${esc(carta.extra.nome || 'Extra')}</i></div>` : ''}</div>`;
}
// Partículas próprias da edição
function especial(M, c, ed, pal, carta, forca) {
  const n = Math.round(10 * forca);
  if (ed === 'halloween') { rajada(M, c.x, c.y, { n, forma: 'morcego', cor: '#12061c', cor2: '#fb923c', tam: 12, v: 300, sobe: 120, vida: 1.2, atrito: 0.5, bate: 28 }); rajada(M, c.x, c.y, { n: Math.ceil(n / 2), forma: 'abobora', tam: 8, v: 220, sobe: 160, grav: 300, vida: 1.2, atrito: 0.4 }); }
  else if (ed === 'dinossauros') { rajada(M, c.x, c.y, { n: n + 4, forma: 'caco', cor: '#b45309', cor2: '#fde68a', tam: 9, v: 320, grav: 500, vida: 1.1, atrito: 0.5 }); rajada(M, c.x, c.pe, { n: 6, forma: 'fumaca', cor: '#78350f', tam: 30, tamFim: 60, v: 90, vida: 1.2 }); }
  else if (ed === 'adventurer') rajada(M, c.x, c.y, { n: n + 6, forma: 'folha', cor: '#ea580c', cor2: '#fcd34d', tam: 8, v: 280, grav: 120, vida: 1.5, vrot: 8, atrito: 0.9 });
  else if (ed === 'elementais') { const el = carta.elemento; const forma = { fogo: 'brasa', agua: 'gota', planta: 'folha', luz: 'estrela', trevas: 'fumaca', eletrico: 'faisca', pedra: 'caco', terra: 'caco' }[el] || 'brilho'; rajada(M, c.x, c.y, { n: n + 6, forma, cor: pal.c2, cor2: pal.c3, tam: forma === 'fumaca' ? 22 : 7, v: 300, grav: forma === 'gota' || forma === 'caco' ? 500 : 60, vida: 1.1, atrito: 0.6 }); }
  else if (ed === 'dragoes') { if (carta.lado === 'sombra') { rajada(M, c.x, c.y, { n: 8, forma: 'fumaca', cor: '#1e0b36', tam: 30, tamFim: 60, v: 110, vida: 1.3, blend: 'source-over' }); rajada(M, c.x, c.y, { n: n + 4, forma: 'faisca', cor: '#a78bfa', tam: 4, v: 420, vida: 0.6 }); } else { raiosLuz(M, c.x, c.y, { cor: '#fde68a', raio: c.h * 1.2, vida: 1, n: 12 }); rajada(M, c.x, c.y, { n: n + 2, forma: 'pena', cor: '#ffffff', cor2: '#fde68a', tam: 7, v: 200, grav: 60, vida: 1.6, atrito: 0.8 }); } }
}
// Impacto da revelação, escalonado pelo tier
function impactoTier(P, M, c, t, ed, pal, carta, loteCompacto = false) {
  const T = TIER[t], forte = t >= 4, red = pref.reduzir;
  tocar('impacto', t);
  luz(M, c.x, c.y, { cor: T.cor, raio: c.w * (0.7 + t * 0.25), vida: 0.7, chao: false, forca: 0.9, nucleo: '#fff' });
  if (red) return;
  // No Revelar tudo em tela de toque, os impactos de várias cartas dividem
  // o Canvas. Preserve o brilho, a cor e o pulso de cada carta sem acumular
  // raios, tremores e flashes de tela inteira. Lendários seguem individuais.
  if (loteCompacto) {
    rajada(M, c.x, c.y, { n: t >= 4 ? 12 : Math.min(8, T.n), forma: t >= 3 ? 'estrela' : 'brilho', cor: T.cor, tam: 3 + t, v: 120 + t * 36, vida: 0.45 });
    if (t >= 3) onda(M, c.x, c.y, { cor: T.cor, r1: c.w * 1.3, esp: 3, vida: 0.42, chao: false, achata: 0.9 });
    return;
  }
  rajada(M, c.x, c.y, { n: T.n, forma: t >= 3 ? 'estrela' : 'brilho', cor: T.cor, tam: 4 + t, v: 160 + t * 60, vida: 0.8 + t * 0.08 });
  if (t >= 2) onda(M, c.x, c.y, { cor: T.cor, r1: c.w * (0.9 + t * 0.3), esp: 3 + t, vida: 0.6, chao: false, achata: 0.9 });
  if (t >= 3) raiosLuz(M, c.x, c.y, { cor: pal.c2, raio: c.h * (0.6 + t * 0.18), vida: 0.9, n: 6 + t * 2 });
  if (t >= 3) especial(M, c, ed, pal, carta, t >= 5 ? 2.2 : t >= 4 ? 1.4 : 0.8);
  if (forte) { flashPalco(P, t === 5 ? '#fff7d6' : T.cor, t === 5 ? 320 : 200, t === 5 ? 0.75 : 0.35); tremerPalco(P, t === 5 ? 14 : 6, t === 5 ? 700 : 380); }
  if (t === 5) { linhasFoco(M, c.x, c.y, { vida: 0.9, alfa: 0.5, cor: '#fff7d6' }); coluna(M, c.x, c.pe, { cor: '#fbbf24', larg: c.w * 0.6, alt: P.el.clientHeight * 1.1, vida: 1.3 }); onda(M, c.x, c.y, { cor: pal.c2, r1: c.w * 3, esp: 8, vida: 0.9, chao: false, achata: 0.9, atraso: 0.08 }); }
}
// Preparação (antes de virar): cresce com o tier; T5 escurece, treme e vaza luz
async function preparar(P, M, el, t, pal, loteCompacto = false) {
  if (pref.reduzir || P.rapido) { await ESP(60); return; }
  const T = TIER[t], c = centro(P, el), ms = T.prep;
  tocar('carga', t);
  if (loteCompacto) {
    el.animate([{ transform: 'translateY(0) scale(1)' }, { transform: `translateY(-${4 + t * 2}px) scale(${1 + t * 0.015})` }], { duration: ms, fill: 'forwards', easing: 'ease-out' });
    await ESP(ms);
    return;
  }
  el.animate([{ transform: 'translateY(0) scale(1)', filter: 'none' }, { transform: `translateY(-${4 + t * 2}px) scale(${1 + t * 0.015})`, filter: `drop-shadow(0 0 ${4 + t * 4}px ${T.cor})` }], { duration: ms, fill: 'forwards', easing: 'ease-out' });
  if (t >= 2) convergir(M, c.x, c.y, { cor: T.cor, raio: c.w * (0.8 + t * 0.15), n: 8 + t * 5, vida: ms / 1000 });
  if (t >= 4) { luz(M, c.x, c.y, { cor: pal.c2, raio: c.w * 1.4, vida: ms / 1000 + 0.3, chao: false, forca: 0.6 }); }
  if (t === 5) {
    const veu = document.createElement('i'); veu.style.cssText = 'position:absolute;inset:0;background:rgba(0,0,0,.65);opacity:0;z-index:2;pointer-events:none'; P.el.append(veu);
    veu.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: ms + 900, fill: 'forwards' }); setTimeout(() => veu.remove(), ms + 950);
    raiosLuz(M, c.x, c.y, { cor: '#fbbf24', raio: c.h * 1.1, vida: ms / 1000 + 0.2, n: 14, giro: 1.2 });
    for (let k = 0; k < 3; k++) setTimeout(() => { if (P.pulou || !el.isConnected) return; el.animate([{ transform: `translateY(-14px) scale(1.075) rotate(0)` }, { transform: `translateY(-14px) scale(1.075) rotate(${k % 2 ? -3 : 3}deg)` }, { transform: `translateY(-14px) scale(1.075) rotate(0)` }], { duration: 160 }); tocar('rachar'); onda(M, c.x, c.y, { cor: '#fbbf24', r1: c.w * (1 + k * 0.3), esp: 3, vida: 0.4, chao: false, achata: 0.9 }); }, ms * (0.3 + k * 0.22));
  }
  await ESP(ms);
}
// O Semanal usa só transform/opacity por carta: sem canvas, flash global ou vídeo.
async function virarCartaSemanal(P, el, carta, i, rapido) {
  if (pref.reduzir) { abrirSemEfeito(el, carta, P, i, false); return; }
  const destaque = carta.tier === 6;
  const gira = el.querySelector('.rv-gira');
  tocar('carga', destaque ? 5 : 1);
  const elevacao = el.animate([{ transform:'translateY(0)' }, { transform:'translateY(-5px)' }], {
    duration: destaque ? 350 : rapido ? 80 : 155, fill:'forwards', easing:'ease-out',
  });
  await elevacao.finished.catch(() => {});
  if (el.classList.contains('aberta') || !el.isConnected) return;
  tocar('virar');
  await gira.animate([{ transform:'rotateY(0)' }, { transform:'rotateY(180deg)' }], {
    duration: destaque ? 365 : rapido ? 180 : 260, easing:'cubic-bezier(.5,0,.3,1)',
  }).finished.catch(() => {});
  if (el.classList.contains('aberta') || !el.isConnected) return;
  abrirSemEfeito(el, carta, P, i, false);
  elevacao.cancel();
  tocar('impacto', destaque ? 5 : Math.max(1, Math.min(5, carta.tier || 1)));
  const aura = document.createElement('i');
  aura.className = 'rv-semanal-aura';
  aura.setAttribute('aria-hidden', 'true');
  aura.addEventListener('animationend', () => aura.remove(), { once:true });
  el.append(aura);
}
async function virar(P, el, carta, ed, i, rapido = false, loteCompacto = false) {
  if (!el.isConnected || el.classList.contains('aberta')) return;
  if (ed === 'semanal') return virarCartaSemanal(P, el, carta, i, rapido || loteCompacto);
  const t = Math.max(1, Math.min(5, carta.tier || 1)), pal = paleta(ed, carta), M = P.M();
  await preparar(P, M, el, rapido ? 1 : t, pal, loteCompacto);
  if (el.classList.contains('aberta') || !el.isConnected) return;
  const gira = el.querySelector('.rv-gira'); tocar('virar');
  if (!pref.reduzir) await gira.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(180deg) scale(1.08)', offset: 0.7 }, { transform: 'rotateY(180deg)' }], { duration: rapido ? 200 : 300, easing: 'cubic-bezier(.5,0,.3,1)' }).finished.catch(() => {});
  if (el.classList.contains('aberta') || !el.isConnected) return;
  el.classList.add('aberta'); el.getAnimations().forEach((a) => a.cancel()); marcarMolduraShiny(el, carta); P.avisarBrilhante?.(carta);
  if (!P.el.hasAttribute('data-rv-shiny-reduzir') || !ehBrilhanteRevelado(carta)) impactoTier(P, M, centro(P, el), t, ed, pal, carta, loteCompacto);
  if (carta.extra) { const x = el.querySelector('.rv-extra'); x.animate([{ opacity: 0, transform: 'scale(.4) rotate(-12deg)' }, { opacity: 1, transform: 'scale(1.15) rotate(6deg)', offset: 0.6 }, { opacity: 1, transform: 'scale(1) rotate(4deg)' }], { duration: pref.reduzir ? 1 : 420, delay: pref.reduzir ? 0 : 260, fill: 'forwards' }); }
  if (t === 5 && !pref.reduzir && !rapido) faixa(P, String(carta.nome || carta.especie).toUpperCase(), pal.c2);
  P.aoRevelar?.(i);
}
const marcarMolduraShiny = (el, carta) => { if (ehBrilhanteRevelado(carta)) el.setAttribute('data-cw-moldura-shiny', ''); };
const abrirSemEfeito = (el, carta, P, i, som) => { if (el.classList.contains('aberta')) return; el.classList.add('aberta'); marcarMolduraShiny(el, carta); P.avisarBrilhante?.(carta, { som }); if (carta.extra) { const x = el.querySelector('.rv-extra'); x.style.opacity = '1'; x.style.transform = 'scale(1) rotate(4deg)'; } P.aoRevelar?.(i); };

// ---------- invocação ----------
function ajustarGradeInvocacao(P, grade, total) {
  if (!total) return;
  const gap = 8;
  const aviso = Math.max(24, Math.ceil(P.el.clientHeight * .04) + 14);
  const largura = P.mesa.clientWidth - 24;
  const altura = P.mesa.clientHeight - aviso - 8;
  let cols = 1, tamanho = 1;
  for (let c = 1; c <= total; c++) {
    const linhas = Math.ceil(total / c);
    const porLargura = (largura - (c - 1) * gap) / c;
    const porAltura = (altura - (linhas - 1) * gap) / (linhas * 1.25);
    const w = Math.floor(Math.min(porLargura, porAltura, total === 1 ? 280 : 240));
    if (w > tamanho) { cols = c; tamanho = w; }
  }
  P.mesa.style.setProperty('--rv-aviso', `${aviso}px`);
  grade.style.setProperty('--cols', cols);
  grade.style.setProperty('--w', `${tamanho}px`);
  grade.style.setProperty('--gap', `${gap}px`);
}

// cartas: [{ especie, nome?, tier 1–5, arte, elemento?, lado? ('luz'|'sombra'), extra?: { nome, arte } }]
export function revelarInvocacao({ edicao = 'padrao', titulo, cartas = [], revelados = [], aoRevelar, tutorial = false, fichas = false, modal = false, repetirDez, raiz = '../../../' } = {}) {
  prepararArteBanner(); // corta só o transparente da arte: todas ocupam a carta igual, sem cortar asas e caudas
  return new Promise((fim) => {
    const P = criarPalco({ titulo: titulo || `Invocação · ${(EDICOES[edicao] || EDICOES.padrao).nome}`, ed: edicao, raiz, modal }); P.aoRevelar = aoRevelar;
    P.el.toggleAttribute('data-rv-shiny-reduzir', pref.reduzir);
    P.avisarBrilhante = criarAvisoBrilhanteRevelacao(P.el);
    const n = cartas.length;
    P.mesa.classList.add('rv-mesa-cartas');
    P.mesa.innerHTML = `<div class="rv-grade rv-grade-invocacao">${cartas.map((c, i) => htmlCarta(P, c, i, edicao)).join('')}</div>`;
    const grade = P.mesa.querySelector('.rv-grade-invocacao');
    const ajustarGrade = () => ajustarGradeInvocacao(P, grade, n);
    const resize = new ResizeObserver(ajustarGrade);
    const els = [...P.mesa.querySelectorAll('.rv-carta')];
    const teclasModal = modal ? new AbortController() : null;
    if (modal) for (const [i, el] of els.entries()) {
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', `Revelar carta ${i + 1}`);
      el.addEventListener('keydown', (e) => {
        if (e.target !== el || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        el.click();
      });
    }
    revelados.forEach((v, i) => { if (v && els[i]) abrirSemEfeito(els[i], cartas[i], { aoRevelar: null }, i); });
    const topo = P.el.querySelector('.rv-topo');
    const bTudo = document.createElement('button'); bTudo.className = 'pri'; bTudo.textContent = 'Revelar tudo'; bTudo.dataset.tudo = '1'; if (n > 1) topo.insertBefore(bTudo, topo.querySelector('[data-vol]'));
    const bFim = document.createElement('button'); bFim.className = 'pri'; bFim.textContent = fichas ? 'Ver resultado' : 'Continuar'; bFim.dataset.fim = '1';
    const habilitaRepetir = n === 10 && !tutorial && typeof repetirDez === 'function';
    const bRepetir = document.createElement('button');
    bRepetir.type = 'button'; bRepetir.dataset.rvRepetir = '1'; bRepetir.textContent = 'Invocar novamente ×10';
    const confirmar = document.createElement('div');
    confirmar.className = 'rv-repetir-acoes'; confirmar.hidden = true;
    confirmar.innerHTML = '<span role="status" data-rv-cotacao></span><button type="button" data-rv-cancelar-repetir>Cancelar</button><button type="button" class="pri" data-rv-confirmar-repetir>Confirmar ×10</button>';
    let confirmacaoArmadaEm = 0;
    const bConfirmar = confirmar.querySelector('[data-rv-confirmar-repetir]');
    const bCancelar = confirmar.querySelector('[data-rv-cancelar-repetir]');
    const textoCotacao = confirmar.querySelector('[data-rv-cotacao]');
    function mostrarCotacao() {
      const atual = repetirDez();
      textoCotacao.textContent = atual?.texto || 'Este banner não está mais disponível.';
      bConfirmar.disabled = !atual?.pode;
      return !bConfirmar.disabled;
    }
    function cancelarRepeticao() {
      confirmar.hidden = true; bRepetir.hidden = false; bFim.hidden = false;
      bRepetir.focus({ preventScroll: true });
    }
    if (tutorial) { bTudo.setAttribute(setaTutorial(), ''); bFim.setAttribute(setaTutorial(), ''); }
    let ocupado = false;
    const faltam = () => els.filter((e) => !e.classList.contains('aberta'));
    const atualizar = () => {
      if (!P.el.isConnected) return;
      const pendentes = faltam(), f = pendentes.length;
      P.dica.textContent = f ? (n > 1 ? `Toque numa carta para revelar (${f} restantes)` : 'Toque na carta para revelar')
        : fichas ? 'Abra a ficha de uma carta ou veja o resultado completo.' : '';
      const ativo = document.activeElement;
      const acabouControle = modal && (els.some(el => el === ativo && el.classList.contains('aberta'))
        || (!f && (ativo === bTudo || ativo?.matches?.('[data-pular]'))));
      if (modal) for (const carta of els) if (carta.classList.contains('aberta')) {
        carta.removeAttribute('tabindex');
        carta.removeAttribute('role');
        carta.removeAttribute('aria-label');
      }
      if (f) {
        if (acabouControle) pendentes[0].focus({ preventScroll: true });
        return;
      }
      bTudo.remove();
      P.el.querySelector('[data-pular]')?.remove();
      if (!bFim.isConnected) topo.append(bFim);
      if (habilitaRepetir && !bRepetir.isConnected) topo.append(bRepetir, confirmar);
      if (fichas) for (const [i, el] of els.entries()) {
        if (el.querySelector('[data-rv-ficha]')) continue;
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.className = 'rv-ver-ficha';
        botao.dataset.rvFicha = String(i);
        botao.setAttribute('aria-label', `Ver ficha de ${cartas[i].nome || cartas[i].especie}, resultado ${i + 1}`);
        botao.innerHTML = '<span>Ver ficha</span>';
        el.append(botao);
      }
      if (acabouControle) bFim.focus({ preventScroll: true });
    };
    let encerrado = false;
    function fechar(fichaIndice = null, novoLote = false) {
      if (encerrado) return;
      encerrado = true;
      teclasModal?.abort();
      if (modal && P.el.open) P.el.close();
      resize.disconnect();
      P.remover();
      fim({ revelados: els.map(x => x.classList.contains('aberta')), fichaIndice, repetirDez: novoLote });
    }
    async function tudo() {
      if (ocupado) return; ocupado = true;
      const pend = faltam(), fortes = pend.filter((e) => cartas[e.dataset.i].tier >= 5), leves = pend.filter((e) => cartas[e.dataset.i].tier < 5);
      // Comuns rápidas em sequência; os Tier 5 ficam para o fim, com apresentação inteira.
      const loteCompacto = P.mobile && leves.length >= 4;
      await Promise.all(leves.map((e, k) => ESP(k * (pref.reduzir ? 30 : 130)).then(() => virar(P, e, cartas[e.dataset.i], edicao, Number(e.dataset.i), cartas[e.dataset.i].tier < 4, loteCompacto))));
      for (const e of fortes) {
        if (P.pulou || !P.el.isConnected) break;
        await ESP(250);
        if (P.pulou || !P.el.isConnected) break;
        await virar(P, e, cartas[e.dataset.i], edicao, Number(e.dataset.i));
        if (P.pulou || !P.el.isConnected) break;
        await ESP(600);
      }
      ocupado = false; atualizar();
    }
    const pular = () => {
      P.pulou = true;
      ocupado = false;
      els.forEach((x, i) => {
        x.getAnimations({ subtree:true }).forEach((a) => a.cancel());
        abrirSemEfeito(x, cartas[i], P, i, true);
      });
      atualizar();
    };
    P.el.addEventListener('click', async (e) => {
      if (encerrado) return;
      if (!confirmar.hidden) {
        if (e.target.closest('[data-rv-cancelar-repetir]')) cancelarRepeticao();
        if (e.target.closest('[data-rv-confirmar-repetir]')) {
          // Duplo clique: ignora o clique que cai no "Confirmar ×10"
          // recém-nascido; a confirmação continua armada para o clique real.
          if (!confirmacaoRepetirDezPronta(confirmacaoArmadaEm)) return;
          const cotacaoVista = textoCotacao.textContent;
          if (!mostrarCotacao()) return;
          if (textoCotacao.textContent !== cotacaoVista) {
            bConfirmar.textContent = 'Confirmar nova cotação ×10';
            return;
          }
          fechar(null, true);
        }
        return;
      }
      if (e.target.closest('[data-rv-repetir]') && habilitaRepetir && !faltam().length) {
        confirmar.hidden = false; bRepetir.hidden = true; bFim.hidden = true;
        confirmacaoArmadaEm = Date.now();
        bConfirmar.textContent = 'Confirmar ×10';
        mostrarCotacao();
        bCancelar.focus({ preventScroll: true });
        return;
      }
      if (e.target.closest('[data-fim]')) { fechar(); return; }
      const ficha = e.target.closest('[data-rv-ficha]');
      if (fichas && ficha && !ocupado && !faltam().length) { fechar(Number(ficha.dataset.rvFicha)); return; }
      if (e.target.closest('[data-pular]')) { pular(); return; }
      if (e.target.closest('[data-tudo]')) { tudo(); return; }
      const c = e.target.closest('.rv-carta'); if (!c || ocupado || c.classList.contains('aberta')) return;
      ocupado = true; await virar(P, c, cartas[c.dataset.i], edicao, Number(c.dataset.i)); ocupado = false; atualizar();
    });
    if (pref.pular && !tutorial) els.forEach((x, i) => abrirSemEfeito(x, cartas[i], P, i, false));
    atualizar();
    if (modal) {
      const sairOuRevelar = () => {
        if (!confirmar.hidden) { cancelarRepeticao(); return; }
        if (!faltam().length) { fechar(); return; }
        pular();
        bFim.focus({ preventScroll: true });
      };
      P.el.addEventListener('cancel', e => { e.preventDefault(); sairOuRevelar(); });
      document.addEventListener('keydown', e => {
        if (!P.el.open) return;
        if (e.key === 'Escape') {
          e.preventDefault(); e.stopPropagation();
          if (!e.repeat) sairOuRevelar();
        } else if (e.key === 'Tab') {
          const limite = confirmar.hidden ? P.el : confirmar;
          const botoes = [...limite.querySelectorAll('button:enabled, [role="button"][tabindex="0"]')].filter(b => !b.closest('[hidden]'));
          const i = botoes.indexOf(document.activeElement);
          if (botoes.length && (i < 0 || (e.shiftKey ? i === 0 : i === botoes.length - 1))) {
            e.preventDefault();
            (e.shiftKey ? botoes.at(-1) : botoes[0]).focus();
          }
        }
      }, { capture: true, signal: teclasModal.signal });
      // Se o diálogo modal não abrir (ex.: outro modal no topo em aparelho
      // fraco), fecha e devolve o jogador ao banner com o recibo já salvo,
      // em vez de deixar a tela preta/travada sobre o jogo.
      try { P.el.showModal(); } catch { fechar(); return; }
      (bFim.isConnected ? bFim : els[0] || P.el.querySelector('[data-pular]')).focus({ preventScroll: true });
    }
    ajustarGrade();
    resize.observe(P.mesa, { box: 'border-box' });
  });
}

// ---------- ovos do Passe ----------
// ovo: { nome ('Ovo de Dinossauro'), tier 1–5 } — mostrado primeiro, com a origem no título ('Passe · Nível N').
// recompensa (só se houver eclosão): o Onírico que nasce, { especie, nome?, tier, arte, nivel (1), estrelas (dado real), elemento? }.
// Nível 100 + ovo T5 recebe a apresentação máxima.
export function revelarOvo({ edicao = 'padrao', ovo: ovoDado, recompensa = null, nivel = 1, titulo = null, aberto = false, modal = false, aoRevelar, raiz = '../../../' } = {}) {
  return new Promise((fim) => {
    const od = ovoDado || { nome: 'Ovo', tier: recompensa?.tier || 1 };
    const t = Math.max(1, Math.min(5, od.tier || 1)), maximo = t === 5 && nivel >= 100, pal = paleta(edicao, recompensa || {}), T = TIER[t];
    if (recompensa) recompensa = { nivel: 1, ...recompensa };
    const P = criarPalco({ titulo: titulo || `Passe · Nível ${nivel}`, ed: edicao, raiz, modal }); P.aoRevelar = aoRevelar;
    P.el.toggleAttribute('data-rv-shiny-reduzir', pref.reduzir);
    P.avisarBrilhante = criarAvisoBrilhanteRevelacao(P.el);
    const w = Math.round(Math.min(innerHeight * 0.36, innerWidth * 0.3));
    garantirEstiloOvos();
    const dadosOvo = { ...od, especie: od.especie || recompensa?.especie, elemento: od.elemento || recompensa?.elemento };
    const v = visualOvo(dadosOvo);
    P.mesa.innerHTML = `<div class="rv-ovo" style="--w:${w}px;--o1:${v.cor};--o2:${v.cor};--o3:${v.sombra}">${renderIconeOvo(dadosOvo, { tamanho: w })}<svg viewBox="0 0 100 128" aria-hidden="true"><path d="M50 10 L44 30 L54 42 L46 58"/><path d="M46 58 L30 66 L22 82"/><path d="M54 42 L70 50 L76 66 L68 80"/><path d="M22 82 L40 90 L58 86 L68 80"/></svg></div>`;
    const ovo = P.mesa.querySelector('.rv-ovo'), trincas = [...ovo.querySelectorAll('path')];
    const rot = document.createElement('div'); rot.className = 'rv-rotulo'; rot.style.setProperty('--tc', T.cor); rot.textContent = `${od.nome} · T${t}${v.elemento ? ` · ${v.nomeElemento}` : ''}${v.shiny ? ' · Brilhante' : ''}`; P.el.append(rot);
    rot.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: pref.reduzir ? 1 : 380, fill: 'backwards' });
    const bFim = document.createElement('button'); bFim.className = 'pri'; bFim.textContent = 'Continuar'; bFim.dataset.fim = '1';
    let feito = false, cartaMostrada = false, veu = null;
    const teclasModal = modal ? new AbortController() : null;
    const fechar = () => {
      teclasModal?.abort();
      if (modal && P.el.open) P.el.close();
      P.remover();
      fim({ revelado: true });
    };
    const mostrarCarta = (comEfeito) => {
      if (cartaMostrada) return;
      cartaMostrada = true;
      const grade = document.createElement('div'); grade.className = 'rv-grade'; grade.style.cssText = `--cols:1;--w:${Math.round(Math.min(w * 1.35, (innerHeight - 110) / 1.25))}px`; grade.innerHTML = htmlCarta(P, recompensa, 0, edicao);
      ovo.replaceWith(grade); rot.textContent = `${recompensa.nome || recompensa.especie} · Nível ${recompensa.nivel}`; const el = grade.querySelector('.rv-carta'); el.classList.add('aberta'); marcarMolduraShiny(el, recompensa);
      if (!aberto) P.avisarBrilhante(recompensa, { som: comEfeito });
      if (recompensa.extra) { const x = el.querySelector('.rv-extra'); x.style.opacity = '1'; x.style.transform = 'scale(1) rotate(4deg)'; }
      if (comEfeito) { const M = P.M(), c = centro(P, el); impactoTier(P, M, c, t, edicao, pal, recompensa); el.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)' }], { duration: pref.reduzir ? 1 : 420 }); if (maximo && !pref.reduzir) faixa(P, `${String(recompensa.nome || recompensa.especie).toUpperCase()} · NÍVEL ${recompensa.nivel}`, pal.c2, 1800); }
      P.dica.textContent = ''; P.el.querySelector('[data-pular]')?.remove(); P.el.querySelector('.rv-topo').append(bFim); if (modal && P.el.open) bFim.focus(); P.aoRevelar?.(0);
    };
    async function chocar() {
      if (feito || !recompensa) return; feito = true; const M = P.M(), c = centro(P, ovo);
      if (pref.reduzir) { mostrarCarta(true); return; }
      const golpes = maximo ? 4 : Math.max(1, Math.ceil(t / 2));
      if (maximo) { veu = document.createElement('i'); veu.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;z-index:2;pointer-events:none'; P.el.append(veu); veu.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.2 }, { opacity: 0.85, offset: 0.85 }, { opacity: 0 }], { duration: 3600, fill: 'forwards' }); setTimeout(() => veu.remove(), 3700);
        ovo.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-18px) scale(1.06)' }], { duration: 700, fill: 'forwards', easing: 'ease-out' }); raiosLuz(M, c.x, c.y, { cor: '#fbbf24', raio: c.h * 1.6, vida: 3.2, n: 16, giro: 0.8, forca: 0.55 }); convergir(M, c.x, c.y, { cor: '#fde68a', raio: c.w * 2, n: 40, vida: 1.2, espalhaT: 1 }); tocar('carga', 5); await ESP(700); }
      if (cartaMostrada) return;
      for (let k = 0; k < golpes; k++) {
        const ang = k % 2 ? -1 : 1, f = maximo ? 9 + k * 3 : 6 + t;
        await ovo.animate([{ rotate: '0deg' }, { rotate: `${ang * f}deg` }, { rotate: `${-ang * f * 0.7}deg` }, { rotate: '0deg' }], { duration: maximo ? 380 : 260, composite: 'add' }).finished.catch(() => {});
        if (cartaMostrada) return;
        tocar('rachar'); const p = trincas[Math.min(trincas.length - 1, Math.floor(((k + 1) / golpes) * trincas.length) - 1)];
        trincas.slice(0, Math.ceil(((k + 1) / golpes) * trincas.length)).forEach((pp) => pp.animate([{ strokeDashoffset: getComputedStyle(pp).strokeDashoffset }, { strokeDashoffset: 0 }], { duration: 220, fill: 'forwards' })); void p;
        luz(M, c.x, c.y, { cor: pal.c2, raio: c.w * (0.6 + k * 0.25), vida: 0.45, chao: false, forca: 0.7 }); rajada(M, c.x, c.y, { n: 6 + k * 3, forma: 'faisca', cor: T.cor, tam: 3, v: 220, vida: 0.4 });
        if (maximo) { tremerPalco(P, 4 + k * 3, 300); flashPalco(P, '#fbbf24', 140, 0.2 + k * 0.08); }
        await ESP(maximo ? 260 : 110);
        if (cartaMostrada) return;
      }
      // a casca estoura
      flashPalco(P, maximo ? '#fffbeb' : T.cor, maximo ? 420 : 180, maximo ? 0.95 : 0.4);
      rajada(M, c.x, c.y, { n: maximo ? 26 : 12, forma: 'caco', cor: T.cor, cor2: '#fff8dc', tam: 10, v: 380, grav: 700, sobe: 120, achata: 1, vida: 1, atrito: 0.4 });
      mostrarCarta(true);
    }
    const pular = () => {
      if (cartaMostrada || !recompensa) return;
      feito = true;
      veu?.remove();
      for (const animacao of (ovo.getAnimations?.({ subtree: true }) || [])) animacao.cancel();
      mostrarCarta(false);
    };
    P.el.addEventListener('click', (e) => {
      if (e.target.closest('[data-fim]')) { fechar(); return; }
      if (e.target.closest('[data-pular]')) { pular(); return; }
      if (e.target.closest('.rv-ovo')) chocar();
    });
    if (modal) {
      ovo.tabIndex = 0;
      ovo.setAttribute('role', 'button');
      ovo.setAttribute('aria-label', `Chocar ${od.nome}`);
      ovo.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        chocar();
      });
      const sairOuRevelar = () => {
        // Primeiro Escape pula a animação; a recompensa já registrada continua visível.
        if (cartaMostrada || !recompensa) fechar(); else pular();
      };
      P.el.addEventListener('cancel', (e) => { e.preventDefault(); sairOuRevelar(); });
      document.addEventListener('keydown', (e) => {
        if (!P.el.open) return;
        if (e.key === 'Escape') {
          e.preventDefault(); e.stopPropagation();
          if (!e.repeat) sairOuRevelar();
        } else if (e.key === 'Tab') {
          const controles = [...P.el.querySelectorAll('button:not(:disabled), [role="button"][tabindex="0"]')];
          const i = controles.indexOf(document.activeElement);
          if (controles.length && (i < 0 || (e.shiftKey ? i === 0 : i === controles.length - 1))) {
            e.preventDefault();
            (e.shiftKey ? controles.at(-1) : controles[0]).focus();
          }
        }
      }, { capture: true, signal: teclasModal.signal });
    }
    const abrirModalOvo = () => {
      if (!modal) return;
      try { P.el.showModal(); } catch { fechar(); return; }
      (bFim.isConnected ? bFim : ovo).focus();
    };
    // flutua devagar enquanto espera
    if (!pref.reduzir) ovo.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }], { duration: 1800, iterations: Infinity, easing: 'ease-in-out' });
    if (!recompensa) { P.avisarBrilhante(ovoDado, { ovo: true, som: !aberto && !pref.pular }); P.dica.textContent = 'Ovo guardado: choca na incubadora.'; P.el.querySelector('[data-pular]')?.remove(); P.el.querySelector('.rv-topo').append(bFim); if (!pref.reduzir) { const M = P.M(), c = centro(P, ovo); impactoTier(P, M, c, t, edicao, pal, {}); } P.aoRevelar?.(0); abrirModalOvo(); return; }
    P.dica.textContent = maximo ? 'O ovo lendário do nível 100 pulsa… toque para chocar' : 'Toque no ovo para chocar';
    if (aberto || pref.pular) { feito = true; mostrarCarta(false); }
    abrirModalOvo();
  });
}
// Recompensas comuns do Passe: aparecem rápido, sem bloquear (somem sozinhas ou ao tocar)
export function mostrarRecompensas(lista = [], { raiz = '../../../', ms = 1500 } = {}) {
  injetar(); const box = document.createElement('div'); box.className = 'rv-rapida';
  box.innerHTML = lista.map((r) => `<span class="rv-chip">${r.arte ? `<img src="${raiz}${esc(r.arte)}" alt="">` : esc(r.icone || '🎁')} ${esc(r.qtd ? `${r.qtd}× ` : '')}${esc(r.nome)}</span>`).join('');
  document.body.append(box); tocar('toque');
  [...box.children].forEach((ch, i) => ch.animate([{ transform: 'translateY(-10px) scale(.7)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: pref.reduzir ? 1 : 220, delay: pref.reduzir ? 0 : i * 60, fill: 'backwards' }));
  const sair = () => { if (!box.isConnected) return; box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); setTimeout(() => box.remove(), 220); };
  box.addEventListener('click', sair); setTimeout(sair, ms);
  return box;
}
// Ajuda para o sistema: monta as cartas de uma invocação a partir de espécies e tiers
export const cartaDe = (r, arteDe = () => '', elementoDe = () => 'neutro') => ({ especie: r.especie, nome: r.nome || r.especie, tier: r.tier, arte: r.arte || arteDe(r), elemento: r.elemento || elementoDe(r.especie), lado: r.lado, extra: r.extra });
