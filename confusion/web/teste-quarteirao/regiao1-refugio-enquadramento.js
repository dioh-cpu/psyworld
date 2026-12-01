// Refúgio: encaixa o conteúdo alfa, não o quadro transparente, no espaço da vaga.
const silhuetas = new Map();
const LIMITE_CACHE = 96;

function limites(serie, total) {
  // Despreza pixels isolados de chroma e mantém pequena folga para extremidades.
  const percentil = (p) => {
    let soma = 0;
    return serie.findIndex((q) => (soma += q) >= total * p);
  };
  return [Math.max(0, percentil(.007) - 2), Math.min(serie.length, percentil(.993) + 2)];
}

function medir(media) {
  const url = media.currentSrc || media.src;
  if (!url) return null;
  if (silhuetas.has(url)) return silhuetas.get(url);
  const video = media instanceof HTMLVideoElement;
  const w = video ? media.videoWidth : media.naturalWidth;
  const h = video ? media.videoHeight : media.naturalHeight;
  if (!w || !h || (video && media.readyState < 2)) return null;
  const fator = 96 / Math.max(w, h);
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
    if (alfa[(y * canvas.width + x) * 4 + 3] < 96) continue;
    cols[x]++; rows[y]++; total++;
  }
  // Decodificadores sem WebM alfa mostram um retângulo sólido; neles a arte fica visível.
  if (!total || (video && total >= canvas.width * canvas.height * .98)) return null;
  const [x0, x1] = limites(cols, total), [y0, y1] = limites(rows, total);
  if (x1 <= x0 || y1 <= y0) return null;
  const b = { x0: x0 / canvas.width, y0: y0 / canvas.height,
    x1: x1 / canvas.width, y1: y1 / canvas.height, proporcao: w / h };
  silhuetas.set(url, b);
  if (silhuetas.size > LIMITE_CACHE) silhuetas.delete(silhuetas.keys().next().value);
  return b;
}

export function enquadrarMediaRefugio(media, vaga) {
  const b = medir(media);
  if (!b) return false;
  const w = vaga.clientWidth, h = vaga.clientHeight;
  if (!w || !h) return true; // ResizeObserver reencaixa quando a tela abre.
  const altura = Math.min(h / (b.y1 - b.y0), w / ((b.x1 - b.x0) * b.proporcao));
  const largura = altura * b.proporcao;
  Object.assign(media.style, {
    width: `${largura}px`, height: `${altura}px`,
    left: `${(w - largura * (b.x0 + b.x1)) / 2}px`,
    bottom: `${-altura * (1 - b.y1)}px`,
    top: 'auto', right: 'auto', objectFit: 'fill',
    transformOrigin: `center ${b.y1 * 100}%`,
  });
  return true;
}
