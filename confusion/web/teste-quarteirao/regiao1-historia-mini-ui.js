import { HISTORIA_CAMPANHA_MINI as D } from './regiao1-historia-campanha-dados.js';

/**
 * Piloto local. Nenhuma chave do save, storage, prêmio ou progresso é escrita
 * por este módulo. A arena continua sendo aberta pelo dono do fluxo original.
 */
const sessao = () => ({
  tentadas: new Set(),
  lidas: new Set(),
  puladas: new Set(),
  epilogos: new Set(),
  iniciais: new Map(),
});
const sessoesPorSave = new WeakMap();
const sessaoSemSave = sessao();
let ultimaSessao = sessaoSemSave;
let aberto = null;
let iniciando = false;

const chave = (x) => typeof x === 'string'
  ? x.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[\s_-]+/g, '')
  : '';
const NOMES_FORMA_INICIAL = {
  penumbrio: 'Penumbrio', noctarn: 'Penumbrio', noctarion: 'Penumbrio',
  brasinha: 'Brasinha', ignavor: 'Brasinha', ignaraz: 'Brasinha',
  gotalume: 'Gotalume', vaelith: 'Gotalume', vaelirion: 'Gotalume',
  sementil: 'Sementil', brotavel: 'Sementil', florivel: 'Sementil',
  solinho: 'Solinho', solarin: 'Solinho', helissio: 'Solinho',
};
const params = () => new URLSearchParams(globalThis.location?.search || '');
function pilotoLocal(href, flag) {
  try {
    const u = new URL(href);
    const caminho = '/confusion/web/teste-quarteirao/regiao1.html';
    return ['http:', 'https:'].includes(u.protocol) &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname) &&
      [caminho, '/psyworld' + caminho].includes(u.pathname) &&
      u.searchParams.get('testeLocal') === '1' &&
      u.searchParams.get(flag) === '1';
  } catch { return false; }
}

export function historiaMiniAtiva(href = globalThis.location?.href) {
  return pilotoLocal(href, 'historiaMini');
}

export function historiaProvisoriaC1Ativa(href = globalThis.location?.href) {
  return pilotoLocal(href, 'historiaProvisoriaC1');
}

// O roteiro provisório nunca intercepta 1-1, outras regiões ou rotas opcionais.
const somenteProvisoria = () => historiaProvisoriaC1Ativa() && !historiaMiniAtiva();
export function cenaProvisoriaC1(id) {
  return typeof id === 'string' && /^mini:1-(?:[2-9]|10):pre$|^mini:1-10:epilogo$/.test(id);
}

export function capituloHistoriaAtivo(cap) {
  const ate = Number(params().get('historiaAte') || 12);
  return historiaMiniAtiva() && Number.isInteger(ate) &&
    Number.isInteger(cap) && cap >= 1 && cap <= Math.min(12, ate);
}

function cenaHabilitada(id) {
  const s = typeof id === 'string' && Object.hasOwn(D.scenes, id) ? D.scenes[id] : null;
  return Boolean(s && (capituloHistoriaAtivo(s.cap || 1) || (somenteProvisoria() && cenaProvisoriaC1(id))));
}

// Dados do próprio jogo; não aceita fontes externas nem escreve no save.
export function registrarCenasExtrasMini(extras) {
  for (const extra of Object.values(extras)) {
    for (const [momento, sufixo] of [['antes','pre'], ['depois','epilogo']]) {
      D.scenes[`${extra.id}:${sufixo}`] = {
        cap: extra.capitulo, title: extra.nome, label: `C${extra.capitulo}`, kind: 'Extra opcional',
        lines: extra.dialogos[momento].map(({ quem, texto, variantes }) => ({ speaker: quem, text: texto, variantes })),
      };
    }
  }
}
export function acrescentarDesfechoHistoria(overlay, id) {
  if (!overlay || !cenaHabilitada(id)) return;
  const texto = D.scenes[id].result || D.c1Results[id];
  if (!texto) return;
  const botoes = overlay.querySelector('.rb-bts');
  if (!botoes) return;
  const detalhe = no('details');
  detalhe.dataset.historiaDesfecho = '1';
  detalhe.style.cssText = 'padding:.45em .72em;margin:.25em .4em;border:1px solid currentColor;border-radius:.65em';
  detalhe.append(no('summary', null, 'Depois da batalha'), no('p', null, texto));
  botoes.before(detalhe);
}

function donoDaSessao(getSave, paraDiario = false) {
  if (typeof getSave !== 'function') return paraDiario ? ultimaSessao : sessaoSemSave;
  let save;
  try { save = getSave(); } catch { return sessaoSemSave; }
  if (!save || typeof save !== 'object') return sessaoSemSave;
  if (!sessoesPorSave.has(save)) sessoesPorSave.set(save, sessao());
  return sessoesPorSave.get(save);
}

function perfilInicial(starter) {
  const nome = typeof starter === 'string' ? starter : starter?.nome || starter?.especie;
  const base = NOMES_FORMA_INICIAL[chave(starter?.base || nome || starter?.id)];
  if (!base) return null;
  const nomeAtual = typeof nome === 'string' && nome.trim() ? nome.trim() : base;
  const eFormaBase = chave(nomeAtual) === chave(base);
  const portrait = caminhoDaImagem(starter?.retrato) ||
    (eFormaBase ? arteDoCatalogo(D.starters[base]?.portrait) : null);
  return { base, nome: nomeAtual, portrait };
}

function arteDoCatalogo(path) {
  return typeof path === 'string' && path.startsWith('assets/')
    ? new URL('../../../' + path, import.meta.url).href : null;
}

function caminhoDaImagem(src) {
  if (typeof src !== 'string' || !src.trim()) return null;
  try {
    const url = src.startsWith('assets/') ? new URL('../../../' + src, import.meta.url)
      : new URL(src, document.baseURI);
    return url.origin === location.origin && !url.username && !url.password &&
      ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

function no(tag, klass, txt) {
  const el = document.createElement(tag);
  if (klass) el.className = klass;
  if (txt !== undefined) el.textContent = txt;
  return el;
}
function botao(txt, action, klass) {
  const el = no('button', klass, txt);
  el.type = 'button';
  el.addEventListener('click', action);
  return el;
}
function visivelFoco(el) {
  if (!el?.isConnected || typeof el.focus !== 'function') return false;
  try { el.focus({ preventScroll: true }); } catch { return false; }
  return document.activeElement === el;
}

const CSS = `
dialog[data-historia-mini] {
  color:#fcf4e3; background:#192725; border:1px solid #778477; border-radius:13px;
  inline-size:min(42rem,calc(100% - 1rem)); max-inline-size:calc(100vw - 1rem);
  max-block-size:calc(100% - 1rem); max-block-size:calc(100dvh - 1rem);
  padding:0; box-sizing:border-box; line-height:1.45; overflow:auto;
  font-family:system-ui,sans-serif; color-scheme:dark; margin:auto;
}
dialog[data-historia-mini]::backdrop { background:#07110dd9 }
dialog[data-historia-mini] *, dialog[data-historia-mini] *::before,
dialog[data-historia-mini] *::after { box-sizing:border-box }
dialog[data-historia-mini] .hm-shell { padding:clamp(.6rem,2vw,1.05rem) }
dialog[data-historia-mini] .hm-top {display:flex;align-items:start;gap:.75rem;justify-content:space-between;margin-block-end:.5rem}
dialog[data-historia-mini] .hm-overline {margin:0;color:#d9c692;font-size:.85rem;letter-spacing:.03em}
dialog[data-historia-mini] .hm-title {font-size:clamp(1.05rem,2.7vw,1.375rem);margin:.1rem 0 0;line-height:1.22}
dialog[data-historia-mini] .hm-body {display:grid;grid-template-columns:minmax(4.25rem,26%) minmax(0,1fr);gap:.65rem;align-items:start}
dialog[data-historia-mini] .hm-art {display:grid;grid-template-columns:1fr 1fr;gap:.25rem;align-items:end;min-inline-size:0}
dialog[data-historia-mini] .hm-portrait {
  display:grid;place-items:center;block-size:clamp(3.2rem,17vh,7rem);min-inline-size:0;
  text-align:center;overflow:hidden;border-radius:6px;border:1px solid #707e68;
  background:#26352d;color:#c4cfbe;
}
dialog[data-historia-mini] .hm-portrait[data-ativo="true"] {border-color:#f2c674;background:#38402b}
dialog[data-historia-mini] .hm-portrait[data-ativo="false"] {opacity:.72}
dialog[data-historia-mini] .hm-portrait img { display:block;inline-size:100%;block-size:100%;min-block-size:0;object-fit:contain }
dialog[data-historia-mini] .hm-portrait-fallback { font-size:.74rem;line-height:1.1;overflow-wrap:anywhere }
dialog[data-historia-mini] .hm-caption {min-inline-size:0;background:#253731;border:1px solid #697f70;border-radius:8px;padding:.58rem .7rem;overflow-wrap:anywhere}
dialog[data-historia-mini] .hm-speaker {display:block;font-weight:750;margin:0 0 .2rem;color:#ffe0a2}
dialog[data-historia-mini] .hm-text {margin:0;min-block-size:2.7em;font-size:1rem;line-height:1.4}
dialog[data-historia-mini] .hm-progress {font-size:.85rem;color:#d5dfce;white-space:nowrap}
dialog[data-historia-mini] .hm-cue {color:#ffe0a2;font-size:.82rem;margin:.3rem 0 0}
dialog[data-historia-mini] .hm-status:empty {display:none!important}
dialog[data-historia-mini] .hm-buttons {display:flex;gap:.42rem;align-items:center;justify-content:flex-end;flex-wrap:wrap;margin-block-start:.6rem}
dialog[data-historia-mini] button {
  color:#fcf4e3;background:#304238;border:1px solid #a6b49b;border-radius:7px;
  min-width:44px;min-height:44px;padding:.4rem .72rem;font:inherit;cursor:pointer;touch-action:manipulation;
}
dialog[data-historia-mini] button.hm-next {color:#17211d;background:#f3ce82;border-color:#f3ce82;font-weight:750}
dialog[data-historia-mini] button:focus-visible,dialog[data-historia-mini] .hm-title:focus-visible {outline:3px solid #ffe5a5;outline-offset:2px}
dialog[data-historia-mini] button.hm-next:focus-visible {outline-color:#fcf4e3}
dialog[data-historia-mini] .hm-diary {margin-block-start:.5rem}
dialog[data-historia-mini] .hm-diary p {margin:.35rem 0 .7rem}
dialog[data-historia-mini] .hm-diary ul {list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));margin:0;padding:0;gap:.4rem}
dialog[data-historia-mini] .hm-diary li > button {inline-size:100%;text-align:start}
dialog[data-historia-mini] [hidden] {display:none!important}
@media(max-width:36rem) {dialog[data-historia-mini] .hm-body {grid-template-columns:minmax(3.3rem,21%) minmax(0,1fr)}}
@media(max-width:28rem) {
 dialog[data-historia-mini] .hm-art {grid-template-columns:1fr}
 dialog[data-historia-mini] .hm-portrait[data-ativo="false"] {display:none}
 dialog[data-historia-mini] .hm-top {gap:.38rem}
}
dialog[data-hm-provisoria] { overflow:hidden }
dialog[data-hm-provisoria] .hm-shell { display:flex;flex-direction:column;max-height:calc(100dvh - 1.125rem) }
dialog[data-hm-provisoria] .hm-top, dialog[data-hm-provisoria] .hm-buttons { flex:none }
dialog[data-hm-provisoria] .hm-top > div { flex:1;min-width:0 }
dialog[data-hm-provisoria] .hm-body { overflow:auto }
dialog[data-hm-provisoria] .hm-caption { cursor:pointer; -webkit-tap-highlight-color:transparent }
dialog[data-hm-provisoria] .hm-portrait { position:relative }
dialog[data-hm-provisoria] .hm-portrait img { position:absolute;inset:0;object-fit:contain }
dialog[data-hm-provisoria] [data-hm-pular] { font-weight:700 }
dialog[data-hm-provisoria] .hm-sr {
 position:absolute;inline-size:1px;block-size:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap
}
@media(max-height:420px) {
 dialog[data-hm-provisoria] .hm-shell{padding:.5rem}
 dialog[data-hm-provisoria] .hm-top, dialog[data-hm-provisoria] .hm-buttons{margin-block:.2rem}
}
@media(prefers-reduced-motion:reduce) {
 dialog[data-historia-mini],dialog[data-historia-mini] * {transition:none!important;animation:none!important}
}
`;

function garantirEstilo() {
  if (document.getElementById('cw-historia-mini-css')) return;
  const style = no('style');
  style.id = 'cw-historia-mini-css';
  style.textContent = CSS;
  document.head.append(style);
}

function fechar(ctx, { reporFoco = true } = {}) {
  if (aberto !== ctx) return;
  aberto = null;
  ctx.pararRevelacao?.();
  if (ctx.dialog.open) ctx.dialog.close();
  ctx.dialog.remove();
  if (reporFoco) {
    const repor = () => {
      if (aberto) return;
      const anterior = ctx.focoRetorno;
      if (visivelFoco(anterior)) return;
      // A tela da Mini pode reconstruir a ficha enquanto a cena está aberta.
      const atributos = ['data-cm-lutar', 'data-cm-extra', 'data-cm-diario'];
      for (const a of atributos) {
        const v = anterior?.getAttribute?.(a);
        if (v != null && visivelFoco(document.querySelector(`[${a}="${CSS.escape(v)}"]`))) return;
      }
    };
    repor();
    requestAnimationFrame(repor);
  }
}

function abrirCasca(options, tipo, data) {
  if (typeof document === 'undefined' || aberto || iniciando || !document.body || !document.head) return null;
  const dialog = no('dialog');
  if (typeof dialog.showModal !== 'function') return null;
  garantirEstilo();
  dialog.dataset.historiaMini = tipo;
  dialog.setAttribute('lang', 'pt-BR');
  dialog.setAttribute('aria-labelledby', 'cw-hm-titulo');
  const ctx = {
    dialog, tipo, data, options,
    focoRetorno: options.focoRetorno || document.activeElement,
    retratoDomador: caminhoDaImagem(options.retratoDomador ||
      document.querySelector('[data-refugio] .ref-perfil img, #jog-avatar')?.getAttribute('src')),
  };
  dialog.addEventListener('keydown', ev => { if (ev.key === 'Escape') ev.stopPropagation(); });
  dialog.addEventListener('cancel', (ev) => {
    ev.preventDefault();
    fechar(ctx);
  });
  dialog.addEventListener('close', () => fechar(ctx), { once: true });
  document.body.append(dialog);
  try { dialog.showModal(); } catch {
      dialog.remove();
    return null;
  }
  aberto = ctx;
  return ctx;
}

function montarCasca(ctx, titulo, sobrelinha, fecharLabel = 'Fechar') {
  const shell = no('div', 'hm-shell');
  const head = no('header', 'hm-top');
  const text = no('div');
  const h = no('h2', 'hm-title', titulo);
  h.id = 'cw-hm-titulo';
  h.tabIndex = -1;
  text.append(no('p', 'hm-overline', sobrelinha), h);
  const close = botao(fecharLabel, () => fechar(ctx));
  close.dataset.hmVoltar = '1';
  head.append(text);
  head.append(close);
  shell.append(head);
  ctx.dialog.replaceChildren(shell);
  ctx.heading = h;
  return shell;
}

function retrato(speaker, ctx) {
  if (speaker === 'Domador') return ctx.retratoDomador || (ctx.provisoria ? arteDoCatalogo(D.portraits[speaker]) : null);
  if (speaker === ctx.inicial?.nome) return ctx.inicial.portrait;
  return arteDoCatalogo(D.portraits[speaker]);
}

function miniRetrato(speaker, ativo, ctx) {
  const tile = no('div', 'hm-portrait');
  tile.dataset.ativo = String(ativo);
  tile.setAttribute('aria-hidden', 'true');
  const fallback = arteDoCatalogo(D.fallbackPortrait);
  const img = no('img');
  img.alt = '';
  img.decoding = 'async';
  const placeholder = () => {
    if (!ctx.provisoria) return tile.replaceChildren(no('span', 'hm-portrait-fallback', speaker));
    const avatar = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    avatar.setAttribute('viewBox', '0 0 32 32');
    avatar.setAttribute('width', '32');
    avatar.setAttribute('height', '32');
    const silhueta = document.createElementNS(avatar.namespaceURI, 'path');
    silhueta.setAttribute('fill', 'currentColor');
    silhueta.setAttribute('d', 'M16 5a6 6 0 1 1 0 12 6 6 0 0 1 0-12ZM5 28a11 9 0 0 1 22 0Z');
    avatar.append(silhueta);
    tile.replaceChildren(avatar);
  };
  img.addEventListener('error', () => {
    if (fallback && img.src !== fallback) img.src = fallback;
    else placeholder();
  });
  const path = retrato(speaker, ctx) || fallback;
  if (path) {
    img.src = path;
    tile.append(img);
  } else placeholder();
  return tile;
}

function falaDaCena(line, inicial) {
  if (line.variantes) {
    const text = line.variantes[inicial?.base];
    return text ? { speaker: inicial.nome, text } : null;
  }
  const variante = inicial && D.starters[inicial.base];
  if (line.text === '{inicial}') {
    return variante ? { speaker: inicial.nome, text: variante.text }
      : null;
  }
  if (line.speaker === 'Companheiro') return inicial ? { ...line, speaker: inicial.nome }
    : { speaker: 'Domador', text: line.text };
  return line;
}

function concluirLeitura(ctx, id, pulou) {
  const data = ctx.data;
  if (pulou) data.puladas.add(id);
  else data.lidas.add(id);
  if (ctx.inicial) data.iniciais.set(id, ctx.inicial);
}

const iniciou = (resultado) => resultado === true || resultado?.ok === true;

function tentarIniciar(ctx, id, pulou) {
  if (aberto !== ctx || iniciando || ctx.data.tentadas.has(id)) return;
  iniciando = true;
  concluirLeitura(ctx, id, pulou);
  fechar(ctx, { reporFoco: false });
  const concluir = (result, erro) => {
    iniciando = false;
    if (iniciou(result)) {
      ctx.data.tentadas.add(id);
      return;
    }
    visivelFoco(ctx.focoRetorno);
    if (typeof ctx.options.onErro === 'function') {
      try { ctx.options.onErro(erro ?? null); } catch { /* callback opcional, não reinicia a arena */ }
    }
  };
  try {
    const r = ctx.options.iniciar();
    if (r && typeof r.then === 'function') {
      Promise.resolve(r).then((value) => concluir(value), (err) => concluir(false, err));
    } else concluir(r);
  } catch (e) {
    concluir(false, e);
  }
}

function mostrarCena(ctx, id, modo) {
  const scene = D.scenes[id];
  const provisoria = ctx.provisoria = somenteProvisoria() && cenaProvisoriaC1(id);
  ctx.cap = scene.cap || 1;
  const { data, options } = ctx;
  const inicial = modo === 'diario'
    ? data.iniciais.get(id) || perfilInicial(options.starter)
    : perfilInicial(options.starter);
  // Se o jogo não informa o inicial em um save antigo, não use a
  // variante de outro personagem: preserve o diálogo genérico do Domador.
  ctx.inicial = inicial;
  const lines = scene.lines.map((l) => falaDaCena(l, inicial)).filter(Boolean);
  let i = 0;
  const shell = montarCasca(ctx, scene.title,
    (modo === 'diario' ? 'Diário' : 'História em teste') +
    ` · ${scene.kind} ${scene.label}`,
    modo === 'batalha' ? 'Voltar' : 'Fechar');
  if (provisoria) ctx.dialog.dataset.hmProvisoria = '1';
  const body = no('section', 'hm-body');
  const arts = no('div', 'hm-art');
  const caption = no('div', 'hm-caption');
  const leitura = no('div');
  const vozLeitor = provisoria ? no('p', 'hm-sr') : leitura;
  vozLeitor.setAttribute('aria-live', 'polite');
  vozLeitor.setAttribute('aria-atomic', 'true');
  const speaker = no('p', 'hm-speaker');
  const text = no('p', 'hm-text');
  const progress = no('span', 'hm-progress');
  const cue = no('p', 'hm-cue');
  cue.hidden = true;
  const progressLine = no('p', 'hm-overline');
  progressLine.append(progress);
  leitura.append(speaker, text, progressLine, cue);
  if (provisoria) {
    leitura.setAttribute('aria-hidden', 'true');
    caption.append(vozLeitor);
  }
  caption.append(leitura);
  body.append(arts, caption);
  shell.append(body);
  const botoes = no('footer', 'hm-buttons');
  if (modo === 'diario') botoes.append(botao('Diário', () => mostrarDiario(ctx)));
  if (modo === 'batalha' || (provisoria && modo === 'epilogo')) {
    const pular = botao('Pular', () => {
      if (modo === 'batalha') tentarIniciar(ctx, id, true);
      else fechar(ctx);
    });
    pular.dataset.hmPular = '1';
    if (provisoria) shell.querySelector('.hm-top').append(pular);
    else botoes.append(pular);
  }
  let quadro = 0;
  let revelando = false;
  ctx.pararRevelacao = () => { cancelAnimationFrame(quadro); revelando = false; };
  function revelarTudo() {
    ctx.pararRevelacao();
    text.textContent = lines[i].text;
    next.textContent = i < lines.length - 1 ? 'Avançar'
      : modo === 'batalha' ? 'Iniciar batalha' : 'Concluir leitura';
  }
  const next = botao('Avançar', () => {
    if (aberto !== ctx) return;
    if (revelando) { revelarTudo(); return; }
    if (i < lines.length - 1) {
      i++;
      desenhar();
    } else if (modo === 'batalha') tentarIniciar(ctx, id, false);
    else if (modo === 'diario') mostrarDiario(ctx);
    else {
      concluirLeitura(ctx, id, false);
      fechar(ctx);
    }
  }, 'hm-next');
  if (provisoria) {
    caption.addEventListener('click', () => next.click());
  }
  botoes.append(next);
  shell.append(botoes);
  function desenhar() {
    const entry = lines[i];
    speaker.textContent = entry.speaker;
    text.textContent = entry.text;
    progress.textContent = `Fala ${i + 1} de ${lines.length}`;
    cue.hidden = !(id === 'mini:1-3:pre' && i === 1);
    cue.textContent = cue.hidden ? '' : 'Ambiente: dois toques do sino, depois uma pausa.';
    const outro = lines.slice(i + 1).find((l) => l.speaker !== entry.speaker)?.speaker ||
      lines.find((l) => l.speaker !== entry.speaker)?.speaker;
    arts.replaceChildren(miniRetrato(entry.speaker, true, ctx));
    if (outro) arts.append(miniRetrato(outro, false, ctx));
    if (provisoria) {
      vozLeitor.textContent = `${entry.speaker}: ${entry.text} ${progress.textContent}.`;
      if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        revelarTudo();
        return;
      }
      const letras = typeof Intl.Segmenter === 'function'
        ? Array.from(new Intl.Segmenter('pt-BR', { granularity: 'grapheme' }).segment(entry.text), x => x.segment)
        : Array.from(entry.text);
      text.textContent = letras[0] || '';
      revelando = true;
      const inicio = performance.now();
      next.textContent = 'Completar fala';
      const passo = (tempo) => {
        if (!revelando || aberto !== ctx) return;
        const quantidade = 1 + Math.floor((tempo - inicio) / 26);
        if (quantidade >= letras.length) return revelarTudo();
        text.textContent = letras.slice(0, Math.max(1, quantidade)).join('');
        quadro = requestAnimationFrame(passo);
      };
      quadro = requestAnimationFrame(passo);
      return;
    }
    if (i === lines.length - 1) {
      const texto = modo === 'batalha' ? 'Iniciar batalha' : 'Concluir leitura';
      next.textContent = texto;
    }
  }
  desenhar();
  visivelFoco(ctx.heading);
}

function mostrarDiario(ctx) {
  const shell = montarCasca(ctx, 'Diário', 'História em teste · Campanha Mini');
  const { lidas, puladas, epilogos } = ctx.data;
  const ids = Object.keys(D.scenes).filter((id) => cenaHabilitada(id) && (lidas.has(id) || puladas.has(id) || epilogos.has(id)));
  const pane = no('div', 'hm-diary');
  if (!ids.length) {
    pane.append(no('p', '', 'As cenas visitadas durante este teste aparecem aqui. Ainda não há cenas para rever.'));
  } else {
    pane.append(no('p', '', 'Rever uma cena não abre batalha nem altera recompensas.'));
    const lista = no('ul');
    for (const id of ids) {
      const scene = D.scenes[id];
      const li = no('li');
      li.append(botao(`${scene.label} · ${scene.title}`, () => mostrarCena(ctx, id, 'diario')));
      lista.append(li);
    }
    pane.append(lista);
  }
  shell.append(pane);
  visivelFoco(ctx.heading);
}

/**
 * Retorna false: chame o fluxo normal. Retorna true: o clique foi consumido,
 * inclusive enquanto o diálogo/continuador estiver ativo. Passe iniciar()
 * com retorno true ou { ok: true } somente quando a arena original aceitou.
 */
export function prepararCenaHistoria(options = {}) {
  const { id, iniciar, getSave } = options;
  if (!cenaHabilitada(id) || !id.endsWith(':pre') || typeof iniciar !== 'function') return false;
  if (aberto || iniciando) return true;
  const data = donoDaSessao(getSave);
  ultimaSessao = data;
  if (data.tentadas.has(id)) return false;
  const ctx = abrirCasca(options, 'cena', data);
  if (!ctx) return false;
  mostrarCena(ctx, id, 'batalha');
  return true;
}

/**
 * Registra no teste a entrada já aceita pelo fluxo automático original.
 * Não abre cena, altera leitura, libera Diário ou toca em saves.
 */
export function marcarTentativaHistoria({ id, getSave } = {}) {
  if (!cenaHabilitada(id) || !id.endsWith(':pre')) return false;
  const data = donoDaSessao(getSave);
  ultimaSessao = data;
  data.tentadas.add(id);
  return true;
}

/** Abre apenas cenas visitadas nesta sessão de teste. */
export function abrirDiarioHistoria(options = {}) {
  if (!historiaMiniAtiva()) return false;
  if (aberto || iniciando) return true;
  const ctx = abrirCasca(options, 'diario', donoDaSessao(options.getSave, true));
  if (!ctx) return false;
  mostrarDiario(ctx);
  return true;
}

/** Chamar apenas após vitória no fluxo oficial; não recebe callback da arena. */
export function mostrarEpilogoHistoria(options = {}) {
  const id = options.id || 'mini:1-10:epilogo';
  if (!cenaHabilitada(id) || !id.endsWith(':epilogo') || aberto || iniciando) return false;
  const data = donoDaSessao(options.getSave, true);
  ultimaSessao = data;
  if (data.epilogos.has(id)) return false;
  const ctx = abrirCasca(options, 'epilogo', data);
  if (!ctx) return false;
  data.epilogos.add(id);
  mostrarCena(ctx, id, 'epilogo');
  return true;
}
