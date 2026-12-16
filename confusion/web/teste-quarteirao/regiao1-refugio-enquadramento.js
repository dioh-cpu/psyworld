// Refúgio: encaixa o conteúdo alfa, não o quadro transparente, no espaço da vaga.
import { CAIXAS_IDLE } from './regiao1-animacoes-caixas.js';
const silhuetas = new Map();
const LIMITE_CACHE = 96;

function limites(serie, total, corte = .002) {
  // Despreza pixels isolados de chroma e mantém pequena folga para extremidades.
  const percentil = (p) => {
    let soma = 0;
    return serie.findIndex((q) => (soma += q) >= total * p && q > 0);
  };
  return [Math.max(0, percentil(corte) - 2), Math.min(serie.length, percentil(1 - corte) + 2)];
}

// Vídeos de repouso: caixa do alfa somada em todos os quadros do idle (tools/medir_caixas_animacoes.py),
// para cauda, asa ou juba que só abrem no meio do loop não saírem da vaga (ex.: lanterna do Ignaraz).
function caixaDoLoop(url, w, h) {
  const m = /\/animacoes\/([^/]+)\/idle-(frente|direita|costas|esquerda)\.webm(?:[?#]|$)/.exec(url);
  const c = m && CAIXAS_IDLE[`${m[1]}/${m[2]}`];
  if (!c || c[0] !== w || c[1] !== h) return null;
  return { x0: c[2] / w, y0: c[3] / h, x1: c[4] / w, y1: c[5] / h, proporcao: w / h };
}

function medir(media) {
  const url = media.currentSrc || media.src;
  if (!url) return null;
  if (silhuetas.has(url)) return silhuetas.get(url);
  const video = media instanceof HTMLVideoElement;
  const w = video ? media.videoWidth : media.naturalWidth;
  const h = video ? media.videoHeight : media.naturalHeight;
  if (!w || !h || (video && media.readyState < 2)) return null;
  const fator = (video ? 96 : 160) / Math.max(w, h);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * fator));
  canvas.height = Math.max(1, Math.round(h * fator));
  const cols = Array(canvas.width).fill(0), rows = Array(canvas.height).fill(0);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  let alfa;
  try {
    ctx.drawImage(media, 0, 0, canvas.width, canvas.height);
    alfa = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  } catch { return null; }
  let total = 0;
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
    if (alfa[(y * canvas.width + x) * 4 + 3] < (video ? 96 : 24)) continue; // antenas e bigodes finos somem com 96 na miniatura
    cols[x]++; rows[y]++; total++;
  }
  // Decodificadores sem WebM alfa mostram um retângulo sólido; neles a arte fica visível.
  if (!total || (video && total >= canvas.width * canvas.height * .98)) return null;
  // Imagens são limpas: medir até a última antena/bigode. Vídeos ainda desprezam pixels soltos de chroma.
  const corte = video ? .002 : 0;
  const [x0, x1] = limites(cols, total, corte), [y0, y1] = limites(rows, total, corte);
  if (x1 <= x0 || y1 <= y0) return null;
  // O recorte inicial não inclui a maior extensão durante todo o idle.
  // Envelopes amostrados de todos os quadros laterais com 4 px de margem.
  const idleLongo = video && /\/(gotalume|xistolim)-f1\/idle-direita\.webm(?:[?#]|$)/.exec(url);
  const loop = video ? caixaDoLoop(url, w, h) : null;
  const b = loop || (idleLongo
    ? { x0: 5 / 256, x1: 251 / 256, y0: (idleLongo[1] === 'xistolim' ? 107 : 90) / 256, y1: 244 / 256, proporcao: w / h }
    : { x0: x0 / canvas.width, y0: y0 / canvas.height,
        x1: x1 / canvas.width, y1: y1 / canvas.height, proporcao: w / h, opaco: total >= canvas.width * canvas.height * .98 });
  silhuetas.set(url, b);
  if (silhuetas.size > LIMITE_CACHE) silhuetas.delete(silhuetas.keys().next().value);
  return b;
}

// Silhueta medida (fração do quadro ocupada pelo alfa), ou null se ainda não deu para medir.
export const silhuetaMedia = (media) => medir(media);

// `caixa` ({x, y, w, h}, relativa à vaga) encaixa a silhueta numa área livre
// calculada por quem chama (ex.: palco da Equipe sem os espaços de Relíquia).
export function enquadrarMediaRefugio(media, vaga, { centrar = false, caixa = null, margem: margemPedida = 0 } = {}) {
  const b = medir(media);
  if (!b || (centrar && b.opaco)) return false;
  const w = caixa ? caixa.w : vaga.clientWidth, h = caixa ? caixa.h : vaga.clientHeight;
  const cx = caixa ? caixa.x : 0, cy = caixa ? caixa.y : 0;
  if (!w || !h) return true; // ResizeObserver reencaixa quando a tela abre.
  // Folga para a respiração (scaleY 1.028) e para pontas de cauda/asa fora do percentil.
  const margem = centrar ? 0.90 : 0.92;
  const fator = margemPedida > 0 && margemPedida <= 0.96 ? margemPedida : margem;
  const altura = fator * Math.min(h / (b.y1 - b.y0), w / ((b.x1 - b.x0) * b.proporcao));
  const largura = altura * b.proporcao;
  Object.assign(media.style, {
    width: `${largura}px`, height: `${altura}px`,
    left: `${cx + (w - largura * (b.x0 + b.x1)) / 2}px`,
    bottom: centrar ? 'auto' : `${-altura * (1 - b.y1)}px`,
    top: centrar ? `${cy + (h - altura * (b.y0 + b.y1)) / 2}px` : 'auto',
    right: 'auto', objectFit: 'fill',
    transformOrigin: media.dataset.refEspelhar === '1'
      ? `${(b.x0 + b.x1) * 50}% ${b.y1 * 100}%` : `center ${b.y1 * 100}%`,
  });
  return true;
}
