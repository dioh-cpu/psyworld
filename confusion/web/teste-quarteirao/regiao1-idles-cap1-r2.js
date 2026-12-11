// Idles F1 por contexto: cinco para a Mini C1 e oito para a Arena de Teste.
// Não derive URLs do nome da espécie: isso procuraria clipes de formas não entregues.
const SITE = 'https://dioh-cpu.github.io';
const PAGINA = '/psyworld/confusion/web/teste-quarteirao/regiao1.html';
const ORIGEM = 'https://confusion-waves-lab-assets.pages.dev';
const NOVO_BRASITO = '/psyworld/assets/confusion/animacoes/capitulo-1/brasastim-f1-idle-matte-20261211.webm';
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
const caixa = ([x0,y0,x1,y1,w=640,h=360]) => ({
  inset: `inset(${100*y0/h}% ${100*(w-x1)/w}% ${100*(h-y1)/h}% ${100*x0/w}%)`,
  proporcao: (x1-x0)/(y1-y0),
});
const CLIPES_CAP1 = Object.freeze(Object.fromEntries(Object.entries({
  Cindrinha:'cindrapo', Coralito:'coralico', Barrinho:'barropardo', Brasito:'brasastim', Fendita:'fendaz', ...IDS_ARENA,
}).map(([especie, id]) => [especie, {
  direita: Object.hasOwn(IDS_ARENA, especie) ? ORIGEM_ARENA + caminhoArena(id) : `${ORIGEM}/assets/confusion/animacoes/capitulo-1/${id}-f1-idle.webm`,
  espelhoAprovado: true, caixa: { direita: caixa(CAIXAS[id]) },
}])));

function urlAprovada(valor, paraArena) {
  if (typeof valor !== 'string') return null;
  let url;
  try { url = new URL(valor); } catch { return null; }
  if (url.username || url.password || url.hash || url.search) return null;
  if (paraArena) return url.origin === ORIGEM_ARENA && CAMINHOS_ARENA.has(url.pathname) ? url.href : null;
  return url.origin === ORIGEM
    && /^\/assets\/confusion\/animacoes\/capitulo-1\/(?:cindrapo|coralico|barropardo|brasastim|fendaz)-f1-idle\.webm$/.test(url.pathname)
    ? url.href : null;
}

export function idleCap1R2({ especie, forma, lado, miniCap1, brilhante = false }, {
  loc = globalThis.location, reduzirMovimento = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  clipes = CLIPES_CAP1,
} = {}) {
  // Os idles de prévia ficam só na Arena de Teste. A Mini mantém as cinco rotas existentes.
  const paraArena = Object.hasOwn(IDS_ARENA, especie);
  const pagina = paraArena ? PAGINA_ARENA : PAGINA;
  if (loc?.origin !== SITE || loc.pathname !== pagina || miniCap1 !== true ||
      forma !== 1 || brilhante || reduzirMovimento || !['a', 'i'].includes(lado) || !Object.hasOwn(clipes, especie)) return null;
  const clip = clipes[especie];
  const alvo = lado === 'a' ? 'direita' : 'esquerda';
  const outro = alvo === 'direita' ? 'esquerda' : 'direita';
  const nativo = urlAprovada(clip[alvo], paraArena);
  const escolher = (url, espelhar, caixa) => !paraArena && clipes === CLIPES_CAP1 && especie === 'Brasito'
    ? { url: SITE + NOVO_BRASITO, fallbackOriginal: url, espelhar, caixa }
    : { url, espelhar, caixa };
  if (nativo) return escolher(nativo, false, clip.caixa?.[alvo]);
  const simetrico = clip.espelhoAprovado === true && urlAprovada(clip[outro], paraArena);
  return simetrico ? escolher(simetrico, true, clip.caixa?.[outro]) : null;
}

export function criarIdleCap1R2({ fig, base, clip, validarAlfa, prazoMs = 3500 }) {
  let video = null, ativo = false, timer = null, falhou = false;
  function remover() {
    clearTimeout(timer);
    if (ativo) {
      delete fig.dataset.animAtivo;
      base.style.visibility = 'visible';
      ativo = false;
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
    if (clip.caixa) {
      v.classList.add('com-caixa');
      v.style.setProperty('object-view-box', clip.caixa.inset);
      v.style.setProperty('--proporcao-video', clip.caixa.proporcao);
    }
    let fonte = clip.url, tentativa = 0;
    function tocar() {
      const atual = ++tentativa;
      clearTimeout(timer);
      timer = setTimeout(() => falha(atual), prazoMs);
      v.src = fonte;
      v.play().catch(() => falha(atual));
    }
    function falha(atual = tentativa) {
      if (video !== v || atual !== tentativa) return;
      if (fonte === clip.url && clip.fallbackOriginal && clip.fallbackOriginal !== fonte) {
        if (ativo) {
          delete fig.dataset.animAtivo;
          base.style.visibility = 'visible';
          v.style.display = 'none';
          ativo = false;
        }
        fonte = clip.fallbackOriginal;
        tocar();
        return;
      }
      falhou = true;
      remover();
    }
    v.addEventListener('error', () => falha());
    v.addEventListener('playing', () => {
      if (video !== v || ativo) return;
      if (validarAlfa(v) !== true) { falha(); return; }
      clearTimeout(timer);
      fig.dataset.animAtivo = '1';
      delete fig.dataset.poseAtiva;
      fig.querySelectorAll('img, .pose-ataque').forEach(im => { im.style.visibility = 'hidden'; });
      ativo = true;
      v.style.display = 'block';
    });
    fig.append(v);
    tocar();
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
