import { midiaR2DeslocadaPreview } from './regiao1-midia-r2-preview.js';
// Otimizações de desempenho no celular:
// 1. Pré-carregamento sob demanda apenas dos vídeos de habilidade do time aliado e dos inimigos da batalha atual.
// 2. Pool LRU com limite de vídeos simultâneos em memória (8 no celular, 10 no desktop) e liberação explícita de buffers/decoders.
// 3. Agendamento ocioso para recursos não críticos na abertura e telemetria leve (window.regiaoPerf).
// Não altera regiao1-vfx.js (consome apenas seus mapas exportados em modo somente leitura).
import { resolverAnimacaoOnirico } from './regiao1-poses.js?v=vistas-validas-20261206';
import { FX_HABILIDADES, CLIPES_POR_ESPECIE, clipeFormaAbyssar, clipeElemental, aquecerClipesVfx } from './regiao1-vfx.js';
import { arteHabilidadeNebulimperatriz, dadosVisualNebulimperatriz, temVisualOriginalNebulimperatriz, visualNebulimperatriz, BOLHA_VEU_DA_RAINHA } from './regiao1-nebulimperatriz-arena.js';

export const LIMITE_VIDEOS_MOBILE = 8;
export const LIMITE_VIDEOS_DESKTOP = 10;

export function ehAmbienteMobile() {
  if (typeof window === 'undefined') return false;
  try {
    return window.innerWidth <= 900 || Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
  } catch {
    return window.innerWidth <= 900;
  }
}

export function normalizarUrlClipe(src) {
  if (!src || typeof src !== 'string') return null;
  if (/^(https?:|\/|\.\.\/|blob:|data:)/.test(src)) return src;
  return `../../../${src}`;
}

// Cada rodada dá a cada Onírico visível sua vez antes de pré-carregar outro clipe do mesmo kit.
export function coletarClipesBatalha(b) {
  if (!b) return [];
  const emCampo = [
    ...(Array.isArray(b.aliados) ? b.aliados : []),
    ...(Array.isArray(b.inimigos) ? b.inimigos : []),
  ].filter(u => u && !(u.hp <= 0));
  const reserva = Array.isArray(b.esperaI) ? b.esperaI.filter(Boolean) : [];
  const vistos = new Set();
  const urls = [];
  for (const grupo of [emCampo, reserva]) {
    const porUnidade = grupo.map(u => {
      const esp = u.especie || '';
      const kit = Array.isArray(u.kit) ? u.kit : [];
      // Mesma resolução do VFX (tocarEvento): os clipes H1–H3 da
      // Nebulimperatriz (e a Suprema Brilhante) vêm de
      // arteHabilidadeNebulimperatriz, não de FX_HABILIDADES/arteSuprema —
      // sem isso eles carregavam a frio na hora de conjurar e um timeout de
      // 2,5 s marcava o clipe como falho pelo resto da sessão.
      const visual = esp === 'Nebulimperatriz'
        ? (temVisualOriginalNebulimperatriz(u) ? visualNebulimperatriz(u) : null) : 0;
      const urlsKit = kit.filter(Boolean).map(hab => {
        const cfg = (hab.id && arteHabilidadeNebulimperatriz(esp, hab.id, visual))
          || hab.arteSuprema || (hab.id ? FX_HABILIDADES[hab.id] : null);
        const varForma = hab.id && (CLIPES_POR_ESPECIE[esp]?.[hab.id] || clipeFormaAbyssar(esp, u.arte, hab.id));
        const cfgClip = varForma ? { ...(cfg || {}), ...varForma } : cfg || clipeElemental(hab);
        return normalizarUrlClipe(cfgClip?.clip || hab.clip || null);
      }).filter(Boolean);
      // A bolha do Véu da Rainha também nasce a frio no pintar() da H2, e o
      // idle com escudo da Suprema só é pedido quando o escudo entra: sem
      // pré-carga ele carrega a frio no meio da batalha (e uma falha de rede
      // ali deixa a arte parada até o escudo cair e voltar). Brilhante não
      // tem idle-escudo próprio, então só o visual normal entra na fila.
      if (esp === 'Nebulimperatriz') {
        urlsKit.push(normalizarUrlClipe(BOLHA_VEU_DA_RAINHA));
        if (visual !== null) urlsKit.push(normalizarUrlClipe(dadosVisualNebulimperatriz(visual).idleEscudo));
      }
      return [...new Set(urlsKit)];
    });
    const max = Math.max(0, ...porUnidade.map(fila => fila.length));
    for (let i = 0; i < max; i++) {
      for (const fila of porUnidade) {
        const url = fila[i];
        if (!url || vistos.has(url)) continue;
        vistos.add(url); urls.push(url);
      }
    }
  }
  return urls;
}

function liberarElementoVideo(v) {
  if (!v) return;
  try { v.pause?.(); } catch {}
  try { v.removeAttribute?.('src'); } catch {}
  try { v.load?.(); } catch {}
}

function criarElementoVideoPadrao(url, mobile) {
  if (typeof document === 'undefined') return null;
  const v = document.createElement('video');
  v.muted = true;
  v.defaultMuted = true;
  v.playsInline = true;
  // Em conexões móveis lentas (saveData / 2g), limita ao metadata; nas demais aquece o cache HTTP da batalha atual
  const conn = typeof navigator !== 'undefined' ? navigator.connection : null;
  const economia = Boolean(conn?.saveData || /^(slow-2g|2g)$/.test(String(conn?.effectiveType || '')));
  v.preload = economia ? 'metadata' : (mobile ? 'auto' : 'auto');
  v.src = url;
  try { v.load(); } catch {}
  return v;
}

// Pool LRU de vídeos em memória com limite rígido e liberação determinística.
export function criarPoolVideos({ maxMemoria = null, mobile = ehAmbienteMobile(), criarElemento = null } = {}) {
  const limite = Math.max(1, Math.floor(Number(maxMemoria) || (mobile ? LIMITE_VIDEOS_MOBILE : LIMITE_VIDEOS_DESKTOP)));
  const fabrica = criarElemento || ((url) => criarElementoVideoPadrao(url, mobile));
  const mapa = new Map(); // url -> { el, ts }
  let totalPrecarregados = 0;
  let totalEvictados = 0;

  function evictarAte(alvo) {
    while (mapa.size > alvo) {
      const oldestKey = mapa.keys().next().value;
      const entry = mapa.get(oldestKey);
      mapa.delete(oldestKey);
      liberarElementoVideo(entry?.el);
      totalEvictados += 1;
    }
  }

  function tocarOuInserir(url) {
    if (!url) return false;
    if (mapa.has(url)) {
      const item = mapa.get(url);
      mapa.delete(url);
      item.ts = Date.now();
      mapa.set(url, item);
      return false;
    }
    evictarAte(limite - 1);
    const el = fabrica(url);
    if (!el) return false;
    mapa.set(url, { el, ts: Date.now() });
    totalPrecarregados += 1;
    return true;
  }

  function precarregarUrls(urls) {
    if (!Array.isArray(urls) || !urls.length) return [];
    // A mídia deslocada tem um único dono de rede: o VFX quando a habilidade roda.
    const selecionadas = urls.filter(url => !midiaR2DeslocadaPreview(url)).slice(0, limite);
    const novas = [];
    for (const url of selecionadas) {
      if (tocarOuInserir(url)) novas.push(url);
    }
    return novas;
  }

  function precarregarBatalha(b) {
    return precarregarUrls(coletarClipesBatalha(b));
  }

  function liberarTodos(manter = 0) {
    evictarAte(Math.max(0, Math.floor(Number(manter) || 0)));
  }

  function estatisticas() {
    return {
      ativos: mapa.size,
      limite,
      mobile: Boolean(mobile),
      totalPrecarregados,
      totalEvictados,
      urls: [...mapa.keys()],
    };
  }

  return { precarregarUrls, precarregarBatalha, liberarTodos, estatisticas };
}

let poolGlobal = null;
function garantirPool() {
  if (!poolGlobal) poolGlobal = criarPoolVideos();
  return poolGlobal;
}

// Quem entra no meio da luta vai na frente da fila, mas a fila pendente
// (montar()/reforço anterior, ainda drenando em lotes ociosos no celular)
// não pode ser descartada: sem isso os clipes de quem já está em campo
// conjuram a frio e um timeout de 2,5 s marca o clipe como falho por 60 s.
export function mesclarFilaPrecarregamento(novas, pendentes, limite) {
  return [...new Set([...(novas || []), ...(pendentes || [])])].slice(0, limite);
}

let cancelarPrecarregamento = () => {};
let filaPrecarregamento = [];
export function precarregarVideosBatalha(b, { substituir = false } = {}) {
  if (typeof document === 'undefined') return [];
  cancelarPrecarregamento();
  const todas = coletarClipesBatalha(b);
  const pool = garantirPool(), urls = todas.filter(url => !midiaR2DeslocadaPreview(url));
  const mobile = ehAmbienteMobile();
  // A deslocada continua com um único dono de rede (o VFX), mas ele já começa a baixar no início da luta,
  // primeiro as habilidades do meio do time do jogador (a IA usa cedo), depois o resto.
  const doMeio = coletarClipesBatalha({ aliados: (Array.isArray(b.aliados) ? b.aliados : []).map(u => (u && Array.isArray(u.kit) && u.kit.length > 1 ? { ...u, kit: [...u.kit.slice(1), u.kit[0]] } : u)) });
  aquecerClipesVfx([...doMeio, ...todas].filter(url => midiaR2DeslocadaPreview(url)), mobile ? 5 : 6);
  const limite = mobile ? LIMITE_VIDEOS_MOBILE : LIMITE_VIDEOS_DESKTOP;
  // Batalha nova substitui a fila da anterior; reforço/onda mescla na frente.
  filaPrecarregamento = mesclarFilaPrecarregamento(
    urls.slice(0, limite), substituir ? [] : filaPrecarregamento, limite);
  const lote = mobile ? 2 : LIMITE_VIDEOS_DESKTOP;
  const avancar = () => {
    pool.precarregarUrls(filaPrecarregamento.splice(0, lote));
    if (filaPrecarregamento.length) cancelarPrecarregamento = agendarOcioso(avancar, 120);
  };
  if (filaPrecarregamento.length) cancelarPrecarregamento = agendarOcioso(avancar, 120);
  return urls;
}

export function liberarVideosBatalha() {
  cancelarPrecarregamento();
  filaPrecarregamento = [];
  if (!poolGlobal) return;
  // No celular libera tudo ao sair da arena; no desktop mantém até 2 mais recentes
  poolGlobal.liberarTodos(ehAmbienteMobile() ? 0 : 2);
}

export function agendarOcioso(fn, atrasoMs = 300) {
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    let cancelado = false;
    const t = setTimeout(() => {
      if (cancelado) return;
      window.requestIdleCallback(() => { if (!cancelado) fn(); }, { timeout: 1500 });
    }, atrasoMs);
    return () => { cancelado = true; clearTimeout(t); };
  }
  const t = setTimeout(fn, atrasoMs);
  return () => clearTimeout(t);
}

// Verdadeiro enquanto o gate de conta (.vis ou aguardando liberação) ou um modal em tela cheia (ex.: Refúgio) cobre o mapa 3D.
export function mapaCobertoNaAbertura() {
  if (typeof document === 'undefined') return false;
  try { if (sessionStorage.getItem('cw-gate-ok') !== '1') return true; } catch {}
  const gate = document.getElementById('conta-gate');
  if (!gate || gate.classList.contains('vis')) return true;
  const exp = document.getElementById('modal-exp');
  if (exp && exp.classList.contains('aberto')) return true;
  return false;
}

export function medirAbertura() {
  if (typeof performance === 'undefined') return null;
  const nav = performance.getEntriesByType?.('navigation')?.[0];
  const res = performance.getEntriesByType?.('resource') || [];
  const totalKB = Math.round(res.reduce((acc, r) => acc + (r.encodedBodySize || r.transferSize || 0), 0) / 1024);
  return {
    mobile: ehAmbienteMobile(),
    domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
    loadEventMs: nav ? Math.round(nav.loadEventEnd) : 0,
    recursos: res.length,
    totalKB,
    poolVideos: garantirPool().estatisticas(),
  };
}

export const RAIZ_TELAS_V2 = 'assets/confusion/interface/telas-v2';

// Escolhe a versão 1280px no celular (telas-v2/mobile/<tela>.webp) e 2560px no desktop (telas-v2/<tela>.webp),
// carregando sob demanda apenas a arte da tela que está aberta no momento.
export function urlFundoTela(telaId, { mobile = ehAmbienteMobile(), fallback = null } = {}) {
  const slug = String(telaId || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '');
  if (!slug) return { principal: fallback, alternativo: null, fallback };
  const desktopUrl = `${RAIZ_TELAS_V2}/${slug}.webp`;
  const mobileUrl = `${RAIZ_TELAS_V2}/mobile/${slug}.webp`;
  return {
    principal: mobile ? mobileUrl : desktopUrl,
    alternativo: mobile ? desktopUrl : null,
    fallback,
  };
}

const cacheFundoTela = new Map();
export function aplicarFundoTelaSobDemanda(el, telaId, fallback = null) {
  if (!el || typeof Image === 'undefined') return Promise.resolve(fallback);
  const { principal, alternativo } = urlFundoTela(telaId, { fallback });
  const chave = `${principal}|${alternativo || ''}|${fallback || ''}`;
  const aplicar = (p) => {
    if (!p) return p;
    const url = /^(https?:|\/|\.\.\/|blob:|data:)/.test(p) ? p : `../../../${p}`;
    el.style.backgroundImage = `url('${url}')`;
    return p;
  };
  if (cacheFundoTela.has(chave)) return Promise.resolve(aplicar(cacheFundoTela.get(chave)));
  const tentar = (candidatos) => new Promise((resolve) => {
    if (!candidatos.length) { resolve(fallback); return; }
    const [atual, ...resto] = candidatos;
    if (!atual) { resolve(tentar(resto)); return; }
    const url = /^(https?:|\/|\.\.\/|blob:|data:)/.test(atual) ? atual : `../../../${atual}`;
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => { cacheFundoTela.set(chave, atual); resolve(aplicar(atual)); };
    im.onerror = () => resolve(tentar(resto));
    im.src = url;
  });
  return tentar([principal, alternativo, fallback].filter(Boolean));
}

// Share the presented form/direction with the animation resolver; never
// manufacture a request for an unconfigured species or evolution.
export function urlAnimacaoOnirico(especie, acao = 'idle', direcao = 'direita', { forma = null, formato = 'webm' } = {}) {
  const clip = resolverAnimacaoOnirico(especie, acao === 'andar' ? 'andar' : 'idle', direcao, forma);
  if (!clip) return null;
  return clip.url.replace(/^\.\.\/\.\.\/\.\.\//, '').replace(/\.webm$/, formato === 'webp' ? '.webp' : '.webm');
}

export function coletarAnimacoesEmCampo(b, { incluirAndar = true, formato = 'webm' } = {}) {
  const urls = new Set();
  const adicionar = (u, direcao) => {
    if (!u?.especie) return;
    const forma = u.formaFase ?? u.forma;
    for (const acao of incluirAndar ? ['idle', 'andar'] : ['idle']) {
      const url = urlAnimacaoOnirico(u.especie, acao, direcao, { forma, formato });
      if (url) urls.add(url);
    }
  };
  for (const a of (Array.isArray(b?.aliados) ? b.aliados : [])) adicionar(a, 'direita');
  for (const i of (Array.isArray(b?.inimigos) ? b.inimigos : [])) adicionar(i, 'esquerda');
  return [...urls];
}

export function medirFpsBatalha(duracaoMs = 900) {
  if (typeof requestAnimationFrame === 'undefined' || typeof performance === 'undefined') {
    return Promise.resolve({ fps: 0, quadros: 0, duracaoMs: 0 });
  }
  return new Promise((resolve) => {
    const inicio = performance.now();
    let quadros = 0;
    function passo(agora) {
      quadros += 1;
      const decorrido = agora - inicio;
      if (decorrido >= duracaoMs) {
        resolve({
          fps: Math.round((quadros * 1000) / Math.max(1, decorrido)),
          quadros,
          duracaoMs: Math.round(decorrido),
        });
        return;
      }
      requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
  });
}

export function iniciarPerfMobile() {
  if (typeof window === 'undefined') return;
  const pool = garantirPool();
  // Em abas em segundo plano, libera decoders de vídeo ociosos para evitar descarte pelo SO móvel
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pool.liberarTodos(0);
  });
  window.regiaoPerf = {
    medirAbertura,
    pool: () => pool.estatisticas(),
    liberarVideos: () => pool.liberarTodos(0),
    urlFundoTela,
    urlAnimacaoOnirico,
    coletarAnimacoesEmCampo,
    medirFpsBatalha,
  };
}
