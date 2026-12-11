import { ICONES_PERFIL_POR_ID, iconePerfilDesbloqueado } from './regiao1-perfil-regras.js';

export const AVATAR_PADRAO = '../../../assets/confusion/interface/descanso-v1/avatar-azazel.webp';
const AVATAR_ICONE_170 = {
  padrao: AVATAR_PADRAO,
  'icone-tiranox': '../../../assets/confusion/interface/passe-dinossauros-v2/icones/tiranox.png',
  'icone-tricerax': '../../../assets/confusion/interface/passe-dinossauros-v2/icones/tricerax.png',
  'icone-veloxar': '../../../assets/confusion/interface/passe-dinossauros-v2/icones/veloxar.png',
  'icone-pteronox': '../../../assets/confusion/interface/passe-dinossauros-v2/icones/pteronox.png',
};
const ORIGEM_EMOTES = 'https://pub-98e0dfdeca0f44d699d9d565b0ee85c2.r2.dev/domador-brasinha-v1/';
const CHAVE_EMOTE = /^(?:normal|roxinho|shiny-azul)-0[1-5]$/;
function midiaEmote(ic, ext) {
  return CHAVE_EMOTE.test(ic?.midiaPerfil ?? '') ? ORIGEM_EMOTES + ic.midiaPerfil + '.' + ext : null;
}
export const srcIconePerfil = (ic) => AVATAR_ICONE_170[ic.id] || midiaEmote(ic, 'webp')
  || (ic.arq ? `../../../${ic.arq}` : AVATAR_PADRAO);

function iconeAtivo(save, pf) {
  const ic = ICONES_PERFIL_POR_ID[pf.icone] || ICONES_PERFIL_POR_ID.padrao;
  return ic.midiaPerfil && !iconePerfilDesbloqueado(save, ic.id) ? ICONES_PERFIL_POR_ID.padrao : ic;
}

export function animacaoAtivaPerfil(save) {
  const pf = save?.idle?.jogador?.perfil || {};
  return usaFotoAprovada(pf) ? null : midiaEmote(iconeAtivo(save, pf), 'webm');
}

// Ícone animado do Brasinha (WebM/WebP com alfa): o retrato fica sem
// preenchimento atrás para o recorte mostrar o fundo do card.
export function retratoTemAlfa(save) {
  const pf = save?.idle?.jogador?.perfil || {};
  return !usaFotoAprovada(pf) && Boolean(midiaEmote(iconeAtivo(save, pf), 'webp'));
}

// Anima o retrato equipado ou o seletor visível. O poster
// permanece no layout e volta imediatamente em erro/timeout.
export function montarAnimacaoPerfil(img, url, reduzir = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, aoFalhar) {
  if (!img || !url || reduzir) return null;
  const v = img.ownerDocument.createElement('video');
  v.className = 'dom-retrato-animado';
  v.muted = v.defaultMuted = v.loop = v.playsInline = true;
  v.setAttribute('aria-hidden', 'true');
  v.hidden = true;
  let encerrado = false;
  const limpar = () => {
    if (encerrado) return;
    encerrado = true;
    clearTimeout(prazo);
    v.pause();
    img.style.visibility = '';
    v.remove();
    v.removeAttribute('src');
    v.load();
  };
  const falhar = () => { if (!encerrado) { limpar(); aoFalhar?.(); } };
  const prazo = setTimeout(falhar, 3500);
  v.addEventListener('error', falhar, { once: true });
  v.pararPerfil = limpar;
  v.addEventListener('playing', () => {
    if (!v.isConnected || !v.videoWidth) return;
    clearTimeout(prazo);
    img.style.visibility = 'hidden';
    v.hidden = false;
  }, { once: true });
  img.after(v);
  v.src = url;
  v.play().catch(falhar);
  return v;
}

export const temFotoAprovada = pf => Boolean(pf.foto?.status === 'aprovada' && pf.foto.url);
export const usaFotoAprovada = pf => pf.retrato !== 'icone' && temFotoAprovada(pf);

// O mesmo retrato aprovado ou ícone equipado é usado no Refúgio e no Domador.
export function imagemAtivaPerfil(save) {
  const pf = save?.idle?.jogador?.perfil || {};
  if (usaFotoAprovada(pf)) return pf.foto.url;
  return srcIconePerfil(iconeAtivo(save, pf));
}

// Só inicia as opções dentro da parte visível do painel. Ao sair da área,
// remove a mídia, restaurando o poster e liberando decodificador.
export function observarIconesPerfil(painel) {
  if (!painel || !globalThis.IntersectionObserver) return () => {};
  const m = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const ativos = new Map(), falharam = new WeakSet();
  const itens = Array.from(painel.querySelectorAll('[data-icone-id] .dom-pers-quadro'));
  const parar = el => { ativos.get(el)?.pararPerfil?.(); ativos.delete(el); };
  const obs = new IntersectionObserver(entradas => {
    for (const { target: el, isIntersecting } of entradas) {
      if (!isIntersecting || m?.matches) { parar(el); continue; }
      if (ativos.has(el) || falharam.has(el) || !el.isConnected) continue;
      const id = el.closest('[data-icone-id]')?.dataset.iconeId;
      const url = midiaEmote(ICONES_PERFIL_POR_ID[id], 'webm');
      if (!url) continue;
      const video = montarAnimacaoPerfil(el.querySelector('img'), url, false, () => {
        falharam.add(el);
        ativos.delete(el);
      });
      if (video) ativos.set(el, video);
    }
  }, { threshold: .1 });
  const observar = () => {
    obs.disconnect();
    for (const el of [...ativos.keys()]) parar(el);
    if (!m?.matches) for (const el of itens) obs.observe(el);
  };
  observar();
  m?.addEventListener?.('change', observar);
  return () => {
    obs.disconnect();
    for (const el of [...ativos.keys()]) parar(el);
    m?.removeEventListener?.('change', observar);
  };
}
