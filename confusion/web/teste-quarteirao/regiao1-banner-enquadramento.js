// Normaliza apenas o espaço transparente das artes de cartas, não o tamanho
// das molduras nem a identidade/forma da criatura. A página ainda usa contain.
const cache = new Map();
const LIMITE_CACHE = 256;
const ATRIBUTO = '[data-arte-banner]';
let ouvindo = false;
let canvas;

export function margensAlfaBanner(alfa, w, h) {
  let x0=w, y0=h, x1=-1, y1=-1;
  for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
    if (alfa[(y*w+x)*4+3] < 8) continue;
    x0=Math.min(x0,x); y0=Math.min(y0,y);
    x1=Math.max(x1,x); y1=Math.max(y1,y);
  }
  if (x1 < x0 || y1 < y0) return null;
  // Protege os traços delicados, inclusive as bordas semitransparentes e a
  // incerteza de 1 px da amostragem reduzida. Nunca corta os limites do alfa.
  const lado = Math.max(2, Math.ceil(w*.018)), alto = Math.max(2, Math.ceil(h*.018));
  const margem = [Math.max(0,y0-alto)/h, Math.max(0,w-1-x1-lado)/w,
    Math.max(0,h-1-y1-alto)/h, Math.max(0,x0-lado)/w];
  return margem.some(Boolean) ? margem : null;
}

function medir(img) {
  const { naturalWidth:w, naturalHeight:h } = img;
  if (!w || !h) return null;
  const k=Math.min(1,320/Math.max(w,h));
  canvas ||= document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(w*k));
  canvas.height=Math.max(1,Math.round(h*k));
  try {
    const c=canvas.getContext('2d',{willReadFrequently:true});
    if (!c) return null;
    c.drawImage(img,0,0,canvas.width,canvas.height);
    return margensAlfaBanner(c.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);
  } catch { return null; } // fontes opacas ou leitura indisponível preservam o original
}

export function enquadrarArteBanner(img) {
  if (!img?.matches?.(ATRIBUTO) || !img.naturalWidth) return;
  const src=img.currentSrc || img.src;
  if (!cache.has(src)) {
    cache.set(src,medir(img));
    if (cache.size>LIMITE_CACHE) cache.delete(cache.keys().next().value);
  }
  const b=cache.get(src);
  img.style.objectViewBox=b ? `inset(${b.map(x=>`${(x*100).toFixed(4)}%`).join(' ')})` : '';
  img.dataset.arteBannerPronta='1';
}

export function prepararArteBanner() {
  if (ouvindo || typeof document==='undefined' || typeof document.addEventListener!=='function') return;
  ouvindo=true;
  // O primeiro render registra antes do innerHTML; a captura também alcança
  // imagens lazy na rolagem e as artes que forem trocadas por fallback.
  document.addEventListener('load',e=>enquadrarArteBanner(e.target),true);
}
