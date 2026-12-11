// Cinco clipes F1 confirmados no catálogo, apenas para a arena do Capítulo 1.
// Não derive URLs do nome da espécie: isso procuraria clipes de formas não entregues.
const SITE = 'https://dioh-cpu.github.io';
const PAGINA = '/psyworld/confusion/web/teste-quarteirao/regiao1.html';
const ORIGEM = 'https://confusion-waves-lab-assets.pages.dev';

// União de 192 quadros por clipe, folga de 4px. Formato x0,y0,x1,y1 em 640×360.
const CAIXAS = Object.freeze({
  cindrapo:[70,6,547,353], coralico:[49,79,472,302], barropardo:[136,29,459,345],
  brasastim:[134,38,508,287], fendaz:[72,6,589,354],
});
const caixa = ([x0,y0,x1,y1]) => ({
  inset: `inset(${100*y0/360}% ${100*(640-x1)/640}% ${100*(360-y1)/360}% ${100*x0/640}%)`,
  proporcao: (x1-x0)/(y1-y0),
});
const CLIPES_CAP1 = Object.freeze(Object.fromEntries(Object.entries({
  Cindrinha:'cindrapo', Coralito:'coralico', Barrinho:'barropardo', Brasito:'brasastim', Fendita:'fendaz',
}).map(([especie, id]) => [especie, {
  direita: `${ORIGEM}/assets/confusion/animacoes/capitulo-1/${id}-f1-idle.webm`,
  espelhoAprovado: true, caixa: { direita: caixa(CAIXAS[id]) },
}])));

function urlAprovada(valor) {
  if (typeof valor !== 'string') return null;
  let url;
  try { url = new URL(valor); } catch { return null; }
  return url.origin === ORIGEM && !url.username && !url.password && !url.hash && !url.search
    && /^\/assets\/confusion\/animacoes\/capitulo-1\/(?:cindrapo|coralico|barropardo|brasastim|fendaz)-f1-idle\.webm$/.test(url.pathname)
    ? url.href : null;
}

export function idleCap1R2({ especie, forma, lado, miniCap1, brilhante = false }, {
  loc = globalThis.location, reduzirMovimento = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  clipes = CLIPES_CAP1,
} = {}) {
  if (loc?.origin !== SITE || loc.pathname !== PAGINA || miniCap1 !== true ||
      forma !== 1 || brilhante || reduzirMovimento || !['a', 'i'].includes(lado) || !Object.hasOwn(clipes, especie)) return null;
  const clip = clipes[especie];
  const alvo = lado === 'a' ? 'direita' : 'esquerda';
  const outro = alvo === 'direita' ? 'esquerda' : 'direita';
  const nativo = urlAprovada(clip[alvo]);
  if (nativo) return { url: nativo, espelhar: false, caixa: clip.caixa?.[alvo] };
  const simetrico = clip.espelhoAprovado === true && urlAprovada(clip[outro]);
  return simetrico ? { url: simetrico, espelhar: true, caixa: clip.caixa?.[outro] } : null;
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
      v.style.display = 'block';
    });
    fig.append(v);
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
