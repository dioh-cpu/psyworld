// Efeito de recebimento de escudo por elemento (18/12/2026). Os escudos
// animados (WebM com fundo transparente) foram gerados pelo usuário e ficam
// no R2, fora do repositório e do Pages. Cada elemento usa o seu; Psíquico usa
// o de fada puxado para rosa neon e Fantasma usa o noturno com leve desfoque,
// como ele pediu. Elemento sem escudo próprio continua com a bolha desenhada
// no código (regiao1-vfx.js).
export const ESCUDO_AGUA_R2 = 'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/escudo-agua.webm';
export const ESCUDO_FADA_R2 = 'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/escudo-fada.webm';
export const ESCUDO_FOGO_R2 = 'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/escudo-fogo.webm';
export const ESCUDO_LUZ_R2 = 'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/escudo-luz.webm';
export const ESCUDO_NOTURNO_R2 = 'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/escudo-noturno.webm';
export const ESCUDO_PLANTA_R2 = 'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/escudo-planta.webm';

// [arquivo, filtro de cor, diâmetro da bolha em fração da altura do quadro]
const POR_ELEMENTO = Object.freeze({
  agua: [ESCUDO_AGUA_R2, ''],
  fada: [ESCUDO_FADA_R2, ''],
  psiquico: [ESCUDO_FADA_R2, 'hue-rotate(-14deg) saturate(1.75) brightness(1.15)'],
  fogo: [ESCUDO_FOGO_R2, ''],
  luz: [ESCUDO_LUZ_R2, ''],
  planta: [ESCUDO_PLANTA_R2, ''],
  trevas: [ESCUDO_NOTURNO_R2, ''],
  fantasma: [ESCUDO_NOTURNO_R2, 'blur(1.6px)'],
  // Terra (e Pedra): o escudo de luz, de raios e brilhos, puxado para bronze e âmbar de terra.
  terra: [ESCUDO_LUZ_R2, 'sepia(.8) saturate(1.3) hue-rotate(-14deg) brightness(.72) contrast(1.3)'],
  pedra: [ESCUDO_LUZ_R2, 'sepia(.8) saturate(1.3) hue-rotate(-14deg) brightness(.72) contrast(1.3)'],
});
// Parte do quadro ocupada pela bolha (medida nos seis arquivos): o vídeo é
// esticado para a bolha cobrir o corpo inteiro do Onírico.
const FRACAO_BOLHA = 0.85;
const ASPECTO = 16 / 9;

export function escudoDoElemento(elem) {
  const e = POR_ELEMENTO[elem];
  return e ? { src: e[0], filtro: e[1] } : null;
}

const falhos = new Set();
const aquecidos = new Map();
// Baixa em segundo plano os escudos dos elementos da luta, para o primeiro
// escudo já aparecer na hora.
export function aquecerEscudos(elementos = []) {
  for (const elem of new Set(elementos)) {
    const e = escudoDoElemento(elem);
    if (!e || aquecidos.has(e.src) || typeof document === 'undefined') continue;
    const v = document.createElement('video');
    v.preload = 'auto'; v.muted = true; v.playsInline = true;
    v.addEventListener('error', () => falhos.add(e.src), { once: true });
    v.src = e.src; v.load();
    aquecidos.set(e.src, v);
  }
}

// Escudo em loop sobre o Onírico enquanto o escudo durar (o arquivo é um
// idle em loop): entra ao receber, pulsa ao segurar um golpe e some só quando
// o escudo quebra ou acaba. Fica dentro de .un-fig para acompanhar o corpo.
const ESPECIES_COM_ESCUDO_PROPRIO = new Set(['Nebulimperatriz']);
function caixaDoCorpo(fig) {
  const img = fig.querySelector('img');
  const w = img?.offsetWidth || fig.offsetWidth || 0, h = img?.offsetHeight || fig.offsetHeight || 0;
  return { x: (img ? img.offsetLeft : 0) + w / 2, y: (img ? img.offsetTop : 0) + h / 2, w, h };
}
function removerEscudo(v) {
  if (!v || v._saindo) return;
  v._saindo = true;
  v.animate?.([{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.08)' }], { duration: 380, fill: 'forwards' });
  setTimeout(() => { v.pause?.(); v.removeAttribute('src'); v.load?.(); v.remove(); }, 420);
}
// Devolve true quando o escudo animado está (ou continua) sobre o Onírico.
export function sincronizarEscudoIdle(unEl, ativo, elem, { escala = 1.2 } = {}) {
  const fig = unEl?.querySelector?.('.un-fig');
  if (!fig || typeof document === 'undefined') return false;
  let v = fig.querySelector(':scope > video.un-escudo-idle');
  const e = ativo && !ESPECIES_COM_ESCUDO_PROPRIO.has(unEl.dataset?.especie) ? escudoDoElemento(elem) : null;
  if (!e || falhos.has(e.src)) { removerEscudo(v); return false; }
  if (v && (v._src !== e.src || v._saindo)) { if (!v._saindo) v.remove(); v = null; }
  const c = caixaDoCorpo(fig), diam = Math.max(c.w, c.h) * escala, h = diam / FRACAO_BOLHA, w = h * ASPECTO;
  if (!v) {
    v = document.createElement('video');
    v.className = 'un-escudo-idle'; v._src = e.src;
    v.muted = true; v.playsInline = true; v.loop = true; v.autoplay = true;
    v.style.cssText = `position:absolute;pointer-events:none;z-index:3;object-fit:contain;transform:translate(-50%,-50%);${e.filtro ? `filter:${e.filtro};` : ''}`;
    v.addEventListener('error', () => { falhos.add(e.src); v.remove(); }, { once: true });
    v.src = e.src;
    fig.append(v);
    v.play?.()?.catch?.(() => {});
    v.animate?.([
      { opacity: 0, transform: 'translate(-50%,-50%) scale(.55)' },
      { opacity: 1, transform: 'translate(-50%,-50%) scale(1.04)', offset: 0.7 },
      { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' },
    ], { duration: 520, easing: 'ease-out' });
  }
  Object.assign(v.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${w}px`, height: `${h}px` });
  return true;
}
// Brilho rápido no escudo que está segurando um golpe. false se não há escudo animado.
export function pulsarEscudoIdle(unEl) {
  const v = unEl?.querySelector?.('.un-fig > video.un-escudo-idle');
  if (!v || v._saindo) return false;
  const base = v.style.filter || '';
  v.animate?.([{ filter: `${base} brightness(1)` }, { filter: `${base} brightness(2)`, offset: 0.3 }, { filter: `${base} brightness(1)` }], { duration: 320 });
  return true;
}
