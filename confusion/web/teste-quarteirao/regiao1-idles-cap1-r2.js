// Idles F1 por contexto: treze para a Mini C1, incluindo os oito da Arena de Teste.
// Não derive URLs do nome da espécie: isso procuraria clipes de formas não entregues.
const SITE = 'https://dioh-cpu.github.io';
const PAGINA = '/psyworld/confusion/web/teste-quarteirao/regiao1.html';
const ORIGEM = 'https://confusion-waves-lab-assets.pages.dev';
const PAGINA_ARENA = '/psyworld/confusion/web/teste-quarteirao/arena-teste.html';
const ORIGEM_ARENA = 'https://confusion-waves-salinho-lab.pages.dev';
const IDS_ARENA = Object.freeze({
  Salinho:'salinho', Tatuveludo:'tatuveludo', Olarinho:'olarinho', Pexinho:'pexinho', Peninha:'peninha',
  Nacarito:'nacarito', Mantinha:'mantinha', Magmita:'magmita',
});
const caminhoArena = id => `/arena/${id}-f1-idle.webm`;
const CAMINHOS_ARENA = new Set(Object.values(IDS_ARENA).map(caminhoArena));
export const temIdleArenaF1 = (especie, forma) => forma === 1 && Object.hasOwn(IDS_ARENA, especie);

// União dos quadros com folga. Formato x0,y0,x1,y1[,largura,altura]; padrão 640×360.
const CAIXAS = Object.freeze({
  cindrapo:[70,6,547,353], coralico:[49,79,472,302], barropardo:[136,29,459,345],
  brasastim:[134,38,508,287], fendaz:[72,6,589,354],
  salinho:[161,14,615,388,768,432], tatuveludo:[181,30,600,404,768,432],
  olarinho:[160,148,612,391,768,432], pexinho:[122,64,629,387,768,432],
  peninha:[93,24,608,398,768,432],
  nacarito:[236,87,535,387,768,432], mantinha:[38,0,730,432,768,432],
  magmita:[37,34,726,413,768,432],
});
// Calibração de F1: altura entre os percentis 5 e 95 do alfa sólido (corpo),
// âncora vertical estável, e caixa total dos efeitos. Medido em quadros reais.
const ENCAIXE_F1 = Object.freeze({
  cindrapo: [640,360,177.5,286,74,10,543,349],
  coralico: [640,360,136,283,53,83,470,300],
  barropardo: [640,360,243,334,139,32,456,342],
  brasastim: [640,360,120,267,137,41,504,284],
  fendaz: [640,360,181,295,76,10,586,350],
  salinho: [768,432,172,365,165,19,611,384],
  tatuveludo: [768,432,284.5,395,185,37,596,399],
  olarinho: [768,432,173,384,166,153,608,387],
  pexinho: [768,432,202,370,126,68,625,383],
  peninha: [768,432,282,389,97,28,604,394],
  nacarito: [768,432,171,379,240,92,531,383],
  mantinha: [768,432,168,394,43,5,722,430],
  magmita: [768,432,229,368,43,38,722,409],
});
export function estiloIdleF1(encaixe, espelhar = false) {
  const [w,h,corpo,pes,x0,y0,x1] = encaixe;
  const cx = (x0+x1)/2;
  // Brasinha normal lateral: corpo sólido 294 px, envelope 609×414.
  // Limites preservam o quadro inteiro, a área de nome e as vagas vizinhas.
  const n = x => +x.toFixed(7);
  const largura = `min(calc(var(--altura-sprite) * ${n(w*294/(corpo*414))}), calc(var(--largura-un) * ${n(w*294/(corpo*609))}), calc(var(--largura-un) * ${n(w*1.18/(x1-x0))}), calc(var(--altura-sprite) * ${n(w*1.08/(pes-y0))}))`;
  return Object.freeze({ width: largura, height: `calc(var(--cw-idle-f1-w) * ${n(h/w)})`,
    bottom: `calc(var(--cw-idle-f1-w) * ${n(-(h-pes)/w)})`,
    transform: `translateX(${n(-100*cx/w)}%)${espelhar ? ' scaleX(-1)' : ''}`,
    transformOrigin: `${n(100*cx/w)}% ${n(100*pes/h)}%` });
}

const caixa = ([x0,y0,x1,y1,w=640,h=360]) => ({
  inset: `inset(${100*y0/h}% ${100*(w-x1)/w}% ${100*(h-y1)/h}% ${100*x0/w}%)`,
  proporcao: (x1-x0)/(y1-y0),
});
const CLIPES_CAP1 = Object.freeze(Object.fromEntries(Object.entries({
  Cindrinha:'cindrapo', Coralito:'coralico', Barrinho:'barropardo', Brasito:'brasastim', Fendita:'fendaz', ...IDS_ARENA,
}).map(([especie, id]) => [especie, {
  direita: Object.hasOwn(IDS_ARENA, especie) ? ORIGEM_ARENA + caminhoArena(id) : `${ORIGEM}/assets/confusion/animacoes/capitulo-1/${id}-f1-idle.webm`,
  espelhoAprovado: true, caixa: { direita: caixa(CAIXAS[id]) }, encaixe: { direita: ENCAIXE_F1[id] },
}])));

function urlAprovada(valor, idArena) {
  if (typeof valor !== 'string') return null;
  let url;
  try { url = new URL(valor); } catch { return null; }
  if (url.username || url.password || url.hash || url.search) return null;
  if (idArena) return url.origin === ORIGEM_ARENA && CAMINHOS_ARENA.has(url.pathname)
    && url.pathname === caminhoArena(idArena) ? url.href : null;
  return url.origin === ORIGEM
    && /^\/assets\/confusion\/animacoes\/capitulo-1\/(?:cindrapo|coralico|barropardo|brasastim|fendaz)-f1-idle\.webm$/.test(url.pathname)
    ? url.href : null;
}

export function idleCap1R2({ especie, forma, lado, miniCap1, brilhante = false }, {
  loc = globalThis.location, reduzirMovimento = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  clipes = CLIPES_CAP1,
} = {}) {
  // Na Mini C1, reutiliza os mesmos oito clipes já aprovados na Arena.
  const idArena = Object.hasOwn(IDS_ARENA, especie) ? IDS_ARENA[especie] : null;
  const paginaValida = loc?.pathname === PAGINA || (idArena && loc?.pathname === PAGINA_ARENA);
  if (loc?.origin !== SITE || !paginaValida || miniCap1 !== true ||
      forma !== 1 || brilhante || reduzirMovimento || !['a', 'i'].includes(lado) || !Object.hasOwn(clipes, especie)) return null;
  const clip = clipes[especie];
  const alvo = lado === 'a' ? 'direita' : 'esquerda';
  const outro = alvo === 'direita' ? 'esquerda' : 'direita';
  const nativo = urlAprovada(clip[alvo], idArena);
  if (nativo) return { url: nativo, espelhar: false, caixa: clip.caixa?.[alvo], ...(clip.encaixe?.[alvo] ? { encaixe: clip.encaixe[alvo] } : {}) };
  const simetrico = clip.espelhoAprovado === true && urlAprovada(clip[outro], idArena);
  return simetrico ? { url: simetrico, espelhar: true, caixa: clip.caixa?.[outro], ...(clip.encaixe?.[outro] ? { encaixe: clip.encaixe[outro] } : {}) } : null;
}

export function criarIdleCap1R2({ fig, base, clip, validarAlfa, prazoMs = 3500 }) {
  let video = null, ativo = false, timer = null, falhou = false, esperando = false;
  function remover() {
    clearTimeout(timer);
    if (ativo || esperando) {
      delete fig.dataset.animAtivo;
      base.style.visibility = 'visible';
      ativo = false;
      esperando = false;
    }
    const atual = video;
    video = null;
    if (!atual) return;
    atual.pause();
    atual.removeAttribute('src');
    atual.load();
    atual.remove();
  }
  function definirAcao(acao) {
    if (acao !== 'idle') { remover(); return false; }
    if (falhou) return false;
    if (video) return true;
    const v = video = fig.ownerDocument.createElement('video');
    v.className = 'anim-loop';
    v.crossOrigin = 'anonymous';
    v.preload = 'auto';
    v.muted = v.defaultMuted = v.loop = v.playsInline = true;
    v.setAttribute('aria-hidden', 'true');
    v.style.cssText = 'position:absolute;left:50%;bottom:0;height:100%;width:auto;max-width:100%;object-fit:contain;object-position:center bottom;pointer-events:none;display:none;z-index:2';
    v.style.transform = 'translateX(-50%)' + (clip.espelhar ? ' scaleX(-1)' : '');
    if (clip.encaixe) {
      const e = estiloIdleF1(clip.encaixe, clip.espelhar);
      v.style.setProperty('--cw-idle-f1-w', e.width);
      v.style.width = 'var(--cw-idle-f1-w)';
      v.style.height = e.height;
      v.style.bottom = e.bottom;
      v.style.maxWidth = 'none';
      v.style.transform = e.transform;
      v.style.transformOrigin = e.transformOrigin;
      v.style.filter = 'var(--cw-brilho,) drop-shadow(0 4px 3px rgba(0,0,0,.55))';
    } else if (clip.caixa) {
      v.classList.add('com-caixa');
      v.style.setProperty('object-view-box', clip.caixa.inset);
      v.style.setProperty('--proporcao-video', clip.caixa.proporcao);
    }
    const falha = () => { if (video === v) { falhou = true; remover(); } };
    v.addEventListener('error', falha);
    v.addEventListener('playing', () => {
      if (video !== v || ativo) return;
      if (validarAlfa(v) !== true) { falha(); return; }
      clearTimeout(timer);
      fig.dataset.animAtivo = '1';
      delete fig.dataset.poseAtiva;
      fig.querySelectorAll('img, .pose-ataque').forEach(im => { im.style.visibility = 'hidden'; });
      ativo = true;
      esperando = false;
      v.style.display = 'block';
    });
    fig.append(v);
    // Só a sombra enquanto o clipe novo carrega: a arte parada é outra pose e
    // parecia uma animação antiga trocando pela nova. Volta só se falhar.
    esperando = true;
    base.style.visibility = 'hidden';
    timer = setTimeout(falha, prazoMs);
    v.src = clip.url;
    v.play().catch(falha);
    return true;
  }
  return { definirAcao, destruir: remover, ativo: () => ativo };
}

// Garante que o novo clipe só ocupa o repouso, sem monopolizar outros controles.
export function combinarIdleCap1({ idle, legado, pose }) {
  let atual = 'idle', tempo = null, emPose = false;
  function definirAcao(acao, ...args) {
    atual = acao;
    if (acao !== 'idle') { idle.destruir(); return legado.definirAcao(acao, ...args); }
    legado.destruir();
    return !emPose && idle.definirAcao(acao);
  }
  function destruir() {
    clearTimeout(tempo); emPose = false; idle.destruir(); legado.destruir();
  }
  function retomar() {
    emPose = false;
    if (atual === 'idle') definirAcao('idle');
  }
  const posePreservada = pose && {
    ...pose,
    mostrar(ligar, ms = 0) {
      clearTimeout(tempo);
      if (ligar) { idle.destruir(); emPose = true; }
      pose.mostrar(ligar, ms);
      if (!ligar) { if (emPose) retomar(); }
      else if (ms) tempo = setTimeout(() => { pose.mostrar(false); retomar(); }, ms + 1);
    },
  };
  return { definirAcao, destruir, ativo: () => idle.ativo() || legado.ativo(), pose: posePreservada };
}
