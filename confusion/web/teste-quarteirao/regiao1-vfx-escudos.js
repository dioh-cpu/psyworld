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

// Toca o escudo animado sobre o corpo c (caixa do Onírico no campo). Devolve
// false quando o elemento não tem escudo ou o arquivo falhou, para quem chamou
// usar a bolha desenhada.
export function tocarEscudoAnimado(campo, c, elem, { ms = 1800, k = 1, escala = 1.2 } = {}) {
  const e = escudoDoElemento(elem);
  if (!e || !campo || !c || falhos.has(e.src) || typeof document === 'undefined') return false;
  const diam = Math.max(c.w, c.h) * escala, h = diam / FRACAO_BOLHA, w = h * ASPECTO;
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.loop = true; v.autoplay = true;
  v.style.cssText = `position:absolute;pointer-events:none;left:${c.x - w / 2}px;top:${c.y - h / 2}px;width:${w}px;height:${h}px;object-fit:contain;z-index:46;opacity:0;${e.filtro ? `filter:${e.filtro};` : ''}`;
  v.addEventListener('error', () => { falhos.add(e.src); v.remove(); }, { once: true });
  v.src = e.src;
  v.playbackRate = 1 / (k || 1);
  campo.append(v);
  v.play?.()?.catch?.(() => {});
  const dur = ms * (k || 1);
  v.animate?.([
    { opacity: 0, transform: 'scale(.55)' },
    { opacity: 1, transform: 'scale(1)', offset: 0.18 },
    { opacity: 1, transform: 'scale(1)', offset: 0.78 },
    { opacity: 0, transform: 'scale(1.06)' },
  ], { duration: dur, fill: 'forwards', easing: 'ease-out' });
  setTimeout(() => { v.pause?.(); v.removeAttribute('src'); v.load?.(); v.remove(); }, dur + 80);
  return true;
}
