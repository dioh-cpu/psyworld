import { criarRngHunt, restaurarCombateHunt, temSessaoHuntSalva, VERSAO_SESSAO_HUNT } from './regiao1-idle-hunts-continuacao.js';
// Tela do novo Idle AFK por Hunts (baseada na Campanha Mini + Endless existente).
// Substitui o antigo Idle em tempo real (estilo Poketibia) por hunts divididas em
// capítulos/fases/elementos, com ondas infinitas da Endless e enquadramento idêntico ao da Campanha 1.

import { ARTE_DA_ESPECIE } from '../species.js';
import { arteDoIndividuo } from './regiao1-halloween-dados.js';
import { creditarMateriaisPatrulha, membrosFormacao } from './regiao1-exp-regras.js';
import { garantirEstadoIdle, avancarDiaria } from './regiao1-idle.js';
import { TEXTO_MATERIAIS_PATRULHA } from './regiao1-exp-dados.js';
import {
  CAPITULOS_IDLE_HUNTS,
  acumularPremiosHunt,
  concluirCicloHuntIdle,
  compactarPremiosHunt,
  criarPremiosHuntVazio,
  huntDesbloqueada,
  listarElementosCapituloHunt,
  listarHuntsDoCapitulo,
  montarConfigBatalhaHuntIdle,
  obterHuntIdle,
  ondaDoInimigoHunt,
  reterShiniesNaoPagosHunt,
  progressoHuntIdle,
  registrarOndaHuntIdle,
} from './regiao1-idle-hunts-regras.js';
import { capitulosLiberadosMini } from './regiao1-campanha-mini-regras.js';
import { prepararEquipeDaMini } from './regiao1-campanha-mini-equipe.js';
import { premiosVisiveisCampanhaMini } from './regiao1-campanha-mini.js';
import { capturarXpDaBatalha, medirXpDaBatalha } from './regiao1-resultado-xp.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';
import { arteVisualInicial, shinyInicialComArtePropria } from './regiao1-iniciais-visuais.js';
import { retratoDomadorResultado } from './regiao1-domadores-regras.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const CSS_IDLE_HUNTS = `
#modal-idle-hunts > .ih-card {
  display:flex; flex-direction:column; gap:12px; height:100%; padding:clamp(9px,2.4vw,30px);
  box-sizing:border-box; overflow:hidden; color:#f2f4eb;
  background:linear-gradient(90deg,rgba(5,15,17,.91),rgba(5,16,20,.55) 55%,rgba(7,17,22,.83)),
    url("../../../assets/confusion/interface/telas-v2/idle.webp") center 44% / cover no-repeat, #0a1b20;
}
#modal-idle-hunts .ih-head { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; flex:none; margin:0; padding:0; }
#modal-idle-hunts #ih-titulo { color:#ffdfac; font:700 clamp(20px,3.1vw,42px)/1 Georgia,serif; }
#modal-idle-hunts .ih-sub { font-size:12px; color:#dcece5; margin:6px 0 0; line-height:1.35; max-width:92ch; }
#modal-idle-hunts .btn-fechar { flex:none; min-width:44px; min-height:44px; }
#modal-idle-hunts #ih-corpo { display:grid; grid-template-columns:clamp(150px,20vw,278px) minmax(0,1fr); gap:12px; flex:1; min-height:0; }
#modal-idle-hunts .ih-caps { display:flex; flex-direction:column; gap:6px; overflow:auto; min-height:0; padding:8px; }
#modal-idle-hunts .ih-caps, #modal-idle-hunts .ih-conteudo { border:1px solid #a88b565e; border-radius:14px; background:#0c1d22ba; }
#modal-idle-hunts .ih-conteudo { display:flex; flex-direction:column; gap:8px; min-width:0; min-height:0; padding:10px; }
#modal-idle-hunts .ih-cap { flex:none; min-height:44px; padding:6px 10px; border-radius:9px; border:1px solid #99b5a743; background:#142930; color:#e7efe7; font:700 12px system-ui; cursor:pointer; text-align:left; }
#modal-idle-hunts .ih-cap.ativo { background:#3a3528; border-color:#e7bc7b; color:#ffe3ae; }
#modal-idle-hunts .ih-cap.bloq { opacity:.72; }
#modal-idle-hunts .ih-els { display:flex; gap:6px; flex:none; overflow-x:auto; }
#modal-idle-hunts .ih-el { display:flex; align-items:center; gap:5px; flex:none; min-height:38px; padding:4px 9px; border-radius:9px; border:1px solid #a0bfb45c; background:#153037; color:#eaf4ec; font:700 12px system-ui; cursor:pointer; }
#modal-idle-hunts .ih-el.ativo { background:#24534c; border-color:#a2edd0; color:#f2fff7; }
#modal-idle-hunts .ih-el img { height:18px; width:18px; object-fit:contain; }
#modal-idle-hunts .ih-info { color:#d9eee5; font-size:12px; flex:none; line-height:1.25; }
#modal-idle-hunts .ih-fases { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(240px,100%),1fr)); align-content:start; gap:8px; overflow:auto; min-height:0; flex:1; padding:1px 3px 2px 1px; margin:0; }
#modal-idle-hunts .ih-fase { background:linear-gradient(145deg,#203940f2,#10232beb); border:1px solid #9db5a656; border-radius:12px; padding:10px; display:flex; flex-direction:column; gap:6px; color:#fff3e7; }
#modal-idle-hunts .ih-fase.bloq { opacity:.75; }
#modal-idle-hunts .ih-fase-topo { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px; }
#modal-idle-hunts .ih-pill { background:#191d22; color:#ffe0a0; border:1px solid #e7c07a68; border-radius:999px; padding:2px 7px; font:700 10.5px system-ui; }
#modal-idle-hunts .ih-mobs { font-size:12px; color:#eff8ef; line-height:1.28; }
#modal-idle-hunts .ih-meta { font-size:11px; color:#b9e0d5; }
#modal-idle-hunts .ih-acoes { display:flex; gap:5px; flex-wrap:wrap; margin-top:auto; padding-top:2px; }
#modal-idle-hunts .ih-acoes button { flex:1 1 auto; min-height:44px; font-size:12px; }
#modal-idle-hunts button:focus-visible { outline:2px solid #fee5ad; outline-offset:-3px; }
@media (max-height:480px) and (orientation:landscape) {
  #modal-idle-hunts > .ih-card { padding:7px 12px; gap:5px; }
  #modal-idle-hunts #ih-corpo { grid-template-columns:142px minmax(0,1fr); gap:6px; margin-right:42px; }
  #modal-idle-hunts .ih-conteudo, #modal-idle-hunts .ih-caps { padding:5px; gap:5px; }
  #modal-idle-hunts .ih-sub { font-size:10px; margin-top:3px; }
  #modal-idle-hunts .ih-el { min-height:44px; font-size:11px; }
  #modal-idle-hunts .ih-info { font-size:10px; max-height:2.5em; overflow:auto; }
  #modal-idle-hunts .ih-fase { padding:6px 7px; gap:4px; }
}
@media (orientation:portrait) {
  #modal-idle-hunts #ih-corpo { grid-template-columns:minmax(0,1fr); grid-template-rows:auto minmax(0,1fr); gap:7px; }
  #modal-idle-hunts .ih-caps { flex-direction:row; }
}
`;

export function focarRetornoResultadoHunt(modal, id, inicio, documento = globalThis.document) {
  if (!modal?.classList.contains('aberto') || !modal.getClientRects().length) return;
  if (documento?.querySelector('dialog[open], #res-batalha-overlay')) return;
  const config = documento?.querySelector('#modal-config.aberto');
  if (config?.getClientRects().length && Number(config.style.zIndex) >= Number(modal.style.zIndex)) return;
  const acoes = [...modal.querySelectorAll('[data-ih-iniciar]:enabled')]
    .filter(botao => botao.dataset.ihIniciar === id && botao.getClientRects().length);
  const filtro = modal.querySelector('[data-ih-el][aria-pressed="true"]');
  const capitulo = modal.querySelector('[data-ih-cap][aria-pressed="true"]');
  const alvo = acoes.find(botao => Number(botao.dataset.ihOnda) === inicio) ?? acoes[0] ?? filtro ?? capitulo;
  if (!alvo) return;
  alvo.focus();
  // A única caçada disponível pode ser a última ação da janela. Nesse caso
  // dê continuidade ao teclado no filtro, em vez de sair para o jogo atrás.
  const aoTab = evento => {
    if (evento.key !== 'Tab' || evento.shiftKey || evento.altKey || evento.metaKey || evento.ctrlKey) return;
    const seguintes = [...modal.querySelectorAll('button:enabled, summary, [tabindex="0"]')]
      .some(botao => botao.tabIndex >= 0 && botao.getClientRects().length &&
        (alvo.compareDocumentPosition(botao) & Node.DOCUMENT_POSITION_FOLLOWING));
    const proximo = modal.querySelector('[data-ih-el][aria-pressed="true"]') ?? modal.querySelector('[data-ih-cap][aria-pressed="true"]');
    if (!seguintes && proximo && proximo !== alvo) {
      evento.preventDefault();
      proximo.focus();
    }
  };
  alvo.addEventListener('keydown', aoTab);
  alvo.addEventListener('blur', () => alvo.removeEventListener('keydown', aoTab), { once: true });
}

export function registrarAbateParaDiariaHunt(save, momento, agora = Date.now()) {
  const dia = ms => Math.floor(ms / 86400000);
  if (dia(momento) !== dia(agora)) return false;
  if (Number(save.idle?.diarias?.dia) !== dia(agora)) garantirEstadoIdle(save, agora);
  return avancarDiaria(save.idle, 'abates');
}

export function resumirMateriaisHunt(anterior, ganhos) {
  const resumo = {};
  const quantidade = (n) => {
    if (typeof n !== 'number' && typeof n !== 'string') return 0;
    const v = Math.trunc(Number(n));
    return Number.isSafeInteger(v) && v > 0 ? v : 0;
  };
  for (const id of ['fibra', 'cristal']) {
    const soma = quantidade(anterior?.[id]) + quantidade(ganhos?.[id]);
    if (soma > 0) resumo[id] = Math.min(Number.MAX_SAFE_INTEGER, soma);
  }
  return resumo;
}

export function medirXpResultadoHunt(save, antesXp) {
  const registros = Array.isArray(antesXp) ? antesXp.filter((a) => a
    && typeof a.uid === 'string' && Number.isFinite(a.xp)
    && Number.isFinite(a.nivel) && Number.isFinite(a.progresso)) : [];
  return medirXpDaBatalha(save, registros);
}

export function classificarEncerramentoHunt(resumo) {
  const motivo = resumo?.motivoFim;
  const estado = motivo === 'fuga' ? 'Encerrada' : resumo?.derrota ? 'Equipe derrotada' : 'Concluída';
  return { estado, motivo };
}

export function estatisticasComArteHunt(estatisticas, aliados) {
  return estatisticas?.map((stat) => {
    const entrada = aliados?.[Number(/^a(\d+)$/.exec(stat.id)?.[1])];
    const arte = stat.domador ? retratoDomadorResultado(stat.id) : entrada?.arteVisual || entrada?.arte || ARTE_DA_ESPECIE[stat.nome] || (stat.nome ? `assets/monsters/${stat.nome.toLowerCase()}/sprite-front.png` : '');
    return { ...stat, arte: arte ? `../../../${arte}` : '', artePropriaShiny: entrada?.artePropriaShiny === true };
  });
}

export function iniciarIdleHunts({
  getSave,
  salvar,
  mostrarToast,
  abrirModal,
  fecharModal,
  tela,
  batalhaBloqueando,
  atualizarHud,
}) {
  if (!document.getElementById('cw-idle-hunts-css')) {
    const st = document.createElement('style');
    st.id = 'cw-idle-hunts-css';
    st.textContent = CSS_IDLE_HUNTS;
    document.head.appendChild(st);
  }

  let modal = document.getElementById('modal-idle-hunts');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-idle-hunts';
    modal.className = 'modal-bg';
    modal.innerHTML = `
      <div class="modal-card ih-card" role="dialog" aria-modal="true" aria-labelledby="ih-titulo">
        <div class="ih-head">
          <div>
            <h3 id="ih-titulo" style="margin:0">Caçadas AFK</h3>
            <p class="ih-sub">Capítulos, elementos e fases da Campanha Mini. Ondas com nível fixo, −30% de XP e mesmas chances de saque. Guilda: com a arena aberta, ${TEXTO_MATERIAIS_PATRULHA}.</p>
          </div>
          <button class="btn-fechar" data-fechar="modal-idle-hunts" aria-label="Fechar">✕</button>
        </div>
        <div id="ih-corpo">
          <nav class="ih-caps" aria-label="Capítulos">
            ${CAPITULOS_IDLE_HUNTS.map(c => `<button type="button" class="ih-cap" data-ih-cap="${c.capitulo}" aria-pressed="false">
              <div><span data-ih-cadeado hidden>🔒 </span>Cap. ${c.capitulo} · ${esc(c.nome)}</div>
              <div style="font-size:10px;opacity:.9">Nv.${c.faixaNivel[0]}–${c.faixaNivel[1]} · ${c.elementos.length} elem.</div>
            </button>`).join('')}
          </nav>
          <section class="ih-conteudo" aria-label="Caçadas do capítulo">
            <div class="ih-els" aria-label="Elementos"></div>
            <div class="ih-info"></div>
            <div class="ih-fases"></div>
          </section>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }

  let capAtual = 1;
  let elAtual = listarElementosCapituloHunt(1)[0]?.elemento || 'terra';
  let sessaoAberta = null;
  let abrindo = false;
  let liberarLock = null;

  // Uma sessão de Hunt não pode ser executada simultaneamente em duas abas.
  // Sem Web Locks o recibo/cursor no save ainda protege a retomada sequencial.
  function travarHunt(contaUid) {
    if (!globalThis.navigator?.locks?.request) return Promise.resolve(true);
    return new Promise((resolve) => {
      navigator.locks.request(`cw-idle-hunt:${contaUid || 'local'}`, { ifAvailable: true }, lock => {
        if (!lock) { resolve(false); return; }
        return new Promise(liberar => { liberarLock = liberar; resolve(true); });
      }).catch(() => resolve(false));
    });
  }

  function temSessao() {
    const save = getSave(), s = save?.idle?.huntSessao;
    return temSessaoHuntSalva(save) && Boolean(obterHuntIdle(s.huntId));
  }

  function liberar() { const fimLock = liberarLock; liberarLock = null; fimLock?.(); }


  function garantirElementoDoCap() {
    const els = listarElementosCapituloHunt(capAtual);
    if (!els.some((e) => e.elemento === elAtual)) {
      elAtual = els[0]?.elemento || '';
    }
    return els;
  }

  const htmlPorTrecho = new WeakMap();
  function atualizarTrecho(no, html) {
    if (htmlPorTrecho.get(no) === html) return;
    no.innerHTML = html;
    htmlPorTrecho.set(no, html);
  }

  function render() {
    const corpo = modal.querySelector('#ih-corpo');
    if (!corpo) return;
    const save = getSave();
    const els = garantirElementoDoCap();
    const elInfo = els.find((e) => e.elemento === elAtual) || els[0];
    const hunts = elInfo ? listarHuntsDoCapitulo(capAtual, elInfo.elemento) : [];

    const liberados = new Set(capitulosLiberadosMini(save));
    for (const botao of corpo.querySelectorAll('[data-ih-cap]')) {
      const capitulo = Number(botao.dataset.ihCap);
      const bloqueado = !liberados.has(capitulo);
      const ativo = String(capitulo === capAtual);
      if (botao.getAttribute('aria-pressed') !== ativo) {
        botao.setAttribute('aria-pressed', ativo);
        botao.classList.toggle('ativo', ativo === 'true');
      }
      if (botao.classList.contains('bloq') !== bloqueado) {
        botao.classList.toggle('bloq', bloqueado);
        botao.querySelector('[data-ih-cadeado]').hidden = !bloqueado;
      }
    }

    const elsHtml = els.map((e) => {
      const formasTxt = e.formas.map((f) => `F${f}`).join('/');
      return `<button type="button" class="ih-el" data-ih-el="${esc(e.elemento)}" aria-pressed="false">
        <img src="../../../assets/confusion/interface/feedback-rodada/elementos-glamour/individuais/${esc(e.elemento === 'sombra' ? 'trevas' : e.elemento)}.png" alt="" onerror="this.hidden=true">
        ${esc(e.nome)} (${e.especies.length} · ${formasTxt})
      </button>`;
    }).join('');

    const elencoResumo = elInfo
      ? elInfo.especies.map((e) => `${esc(e.especie)} (F${e.forma})`).join(', ')
      : 'Nenhum elemento disponível neste capítulo.';

    const fasesHtml = hunts.map((h) => {
      const desbl = huntDesbloqueada(save, h);
      const prog = progressoHuntIdle(save, h.id);
      const mobsTxt = h.especies.map((e) => `${esc(e.especie)} F${e.forma}`).join(' · ');
      const tipoLabel = h.tipo === 'chefe' ? '👑 Chefe' : h.tipo === 'elite' ? '⭐ Elite' : 'Fase';
      return `<div class="ih-fase ${desbl ? '' : 'bloq'}" data-ih-hunt="${esc(h.id)}">
        <div class="ih-fase-topo">
          <b>${esc(h.faseId)} · ${esc(h.nomeElemento)}</b>
          <span class="ih-pill">Nv.${h.nivel} · ${tipoLabel}</span>
        </div>
        <div class="ih-mobs">${mobsTxt}</div>
        <div class="ih-meta">∞ Ondas fixas · ${h.ondasPorCiclo} ondas por ciclo · Recorde: Onda ${prog.recorde}</div>
        <div class="ih-acoes">
          ${desbl
            ? `<button type="button" class="btn-pri" data-ih-iniciar="${esc(h.id)}" data-ih-onda="1">▶ Iniciar (Onda 1)</button>
               ${prog.checkpoint > 0 ? `<button type="button" class="btn-sec" data-ih-iniciar="${esc(h.id)}" data-ih-onda="${prog.inicio}">⏩ Onda ${prog.inicio}</button>` : ''}`
            : `<button type="button" class="btn-sec" disabled>🔒 Desbloqueie a fase na Campanha Mini</button>`}
        </div>
      </div>`;
    }).join('');

    const trilha = corpo.querySelector('.ih-els');
    const mudouCapitulo = Number(corpo.dataset.cap) !== capAtual;
    const mudouLista = mudouCapitulo || corpo.dataset.elemento !== elAtual;
    if (mudouCapitulo) corpo.dataset.cap = String(capAtual);
    if (mudouLista) corpo.dataset.elemento = elAtual;
    const scrollTrilha = mudouCapitulo ? 0 : trilha.scrollLeft;
    atualizarTrecho(trilha, elsHtml);
    for (const botao of trilha.querySelectorAll('[data-ih-el]')) {
      const ativo = String(botao.dataset.ihEl === elAtual);
      if (botao.getAttribute('aria-pressed') !== ativo) {
        botao.setAttribute('aria-pressed', ativo);
        botao.classList.toggle('ativo', ativo === 'true');
      }
    }
    if (trilha.scrollLeft !== scrollTrilha) trilha.scrollLeft = scrollTrilha;
    atualizarTrecho(corpo.querySelector('.ih-info'), `
        <b>Somente ${esc(elInfo?.nome || '')} (Cap. ${capAtual}):</b> ${elencoResumo}
      `);
    const listaFases = corpo.querySelector('.ih-fases');
    atualizarTrecho(listaFases, fasesHtml);
    // A posição da lista pertence ao capítulo e elemento vistos, não ao próximo filtro.
    if (mudouLista && listaFases.scrollTop) listaFases.scrollTop = 0;
  }

  async function iniciarHunt(huntId, ondaInicio = null) {
    const hunt = obterHuntIdle(huntId);
    if (!hunt || abrindo) return false;
    if (temSessao() || tela.ativa?.() || batalhaBloqueando?.()) {
      mostrarToast?.('Já existe uma batalha em andamento.');
      if (sessaoAberta) tela.restaurar?.();
      else if (temSessao()) retomar();
      return false;
    }
    const save = getSave();
    if (!huntDesbloqueada(save, hunt)) {
      mostrarToast?.('Desbloqueie esta fase na Campanha Mini primeiro.');
      return false;
    }
    const idle = garantirEstadoIdle(save);
    const aliados = membrosFormacao(idle).map(({ m, vaga }) => ({
      ...prepararEquipeDaMini(m),
      vaga,
      arte: arteDoIndividuo(m),
      // Visual do inicial (grátis/shiny própria) p/ campo e resultado, como
      // na Campanha Mini; sem isso a Hunt volta à arte normal + filtro.
      arteVisual: arteVisualInicial(m), artePropriaShiny: shinyInicialComArtePropria(m),
      brilhante: m.brilhante === true || m.shiny === true, visualInicial: m.visualInicial,
    }));
    if (!aliados.length) {
      mostrarToast?.('Monte ao menos 1 Onírico na sua formação antes de iniciar a Hunt.');
      return false;
    }
    abrindo = true;
    try {
      if (!await travarHunt(save.conta?.uid)) {
        mostrarToast?.('A Hunt está em outra aba deste jogo.');
        return false;
      }
      if (getSave() !== save || tela.ativa?.()) { liberar(); return false; }
      const prog = progressoHuntIdle(save, hunt.id);
      const pedido = Math.max(1, Math.floor(Number(ondaInicio) || prog.inicio || 1));
      const inicio = pedido === prog.inicio ? pedido : 1;
      const sessao = {
        versao: VERSAO_SESSAO_HUNT, huntId, contaUid: save.conta?.uid ?? null,
        id: globalThis.crypto?.randomUUID?.() || `${Date.now()}_${Math.random()}`,
        semente: Math.floor(Math.random() * 4294967295) + 1,
        aliados, inicio, marca: Date.now(), velocidade: 1, auto: true,
        ondasVencidas: 0, ciclosConcluidos: 0, ultimaOndaPaga: inicio - 1,
        premios: criarPremiosHuntVazio(), antesXp: capturarXpDaBatalha(save, aliados), combate: null,
      };
      idle.huntSessao = sessao;
      return abrirSessao(save, hunt, sessao, false);
    } finally { abrindo = false; }
  }

  function abrirSessao(save, hunt, s, retomada) {
    const aliados = s.aliados;
    s.premios = compactarPremiosHunt(s.premios || criarPremiosHuntVazio());
    if (s.premios.materiais != null) {
      s.premios.materiais = resumirMateriaisHunt(s.premios.materiais);
    }
    reterShiniesNaoPagosHunt(s.combate, s);
    sessaoAberta = s;
    let sujo = false, ultimoSave = 0;
    const valido = () => getSave() === save && save.idle?.huntSessao === s && (save.conta?.uid ?? null) === s.contaUid;
    const rng = criarRngHunt(s, 'rngDrop', s.semente + 17321);
    const continuacaoHunt = {
      sessao: s, valida: valido,
      nivelDoAliado: uid => save.idle.equipe?.find(m => m.uid === uid)?.nivel,
      persistir: ({ forcar = false } = {}) => {
        if (!valido()) return;
        const agora = Date.now();
        // O AFK antigo não recebe o intervalo que pertence a esta Hunt.
        save.idle.ultimoTickMs = agora;
        if (forcar || sujo || agora - ultimoSave >= 5000) {
          salvar?.();
          if (sujo && !document.hidden) atualizarHud?.();
          sujo = false; ultimoSave = agora;
        }
      },
    };
    const cfg = montarConfigBatalhaHuntIdle(hunt, {
      aliados, save, inicio: s.inicio, continuacaoHunt,
      aoAbater: ({ emFundo = false, momento = Date.now() } = {}) => {
        if (!valido()) return;
        const missao = registrarAbateParaDiariaHunt(save, momento);
        const ganhos = emFundo ? {} : creditarMateriaisPatrulha(save);
        const recebeuMateriais = Object.keys(ganhos).length > 0;
        if (recebeuMateriais) {
          // Os itens já entraram no estoque. Guardar apenas o recibo da sessão.
          s.premios.materiais = resumirMateriaisHunt(s.premios.materiais, ganhos);
        }
        sujo ||= missao || recebeuMateriais;
      },
      autoContinuar: (b) => Boolean(b.fim) && !tela.minimizada(),
      aoVencer: (numero, resumo) => {
        if (!valido()) return;
        s.ondasVencidas = numero - s.inicio + 1;
        sujo = registrarOndaHuntIdle(save, hunt.id, numero) || sujo;
        if (s.ondasVencidas % hunt.ondasPorCiclo !== 0) return;
        if (numero <= s.ultimaOndaPaga) return true;
        const novosShinies = (resumo.shiniesDerrotados || [])
          .filter(u => ondaDoInimigoHunt(u.id, s.inicio) > s.ultimaOndaPaga);
        const r = concluirCicloHuntIdle(save, hunt, {
          ...resumo, venceu: true, todosVivos: resumo.vivosNoFim === resumo.tamanhoTime, shiniesDerrotados: novosShinies,
        }, { batalhaId: `${hunt.id}:${s.id}:${numero}`, agoraMs: Math.floor(s.marca), rng, uidsFormacao: aliados.map(a => a.uid) });
        if (!r.ok) return;
        s.ultimaOndaPaga = numero;
        reterShiniesNaoPagosHunt(tela.batalha(), s);
        if (!r.jaPago && r.premios) {
          s.ciclosConcluidos += 1;
          acumularPremiosHunt(s.premios, r.premios);
        }
        sujo = true; // salvar só após o motor concluir a troca de onda
        return true;
      },
      onFim: (_venceu, _frac, _eraMin, resumo) => {
        const valida = valido();
        sessaoAberta = null; liberar();
        if (!valida) return;
        if (s.ondasVencidas > 0) registrarOndaHuntIdle(save, hunt.id, s.inicio + s.ondasVencidas - 1, { fim: true });
        delete save.idle.huntSessao;
        save.idle.ultimoTickMs = Date.now();
        salvar?.();
        const xpParticipantes = medirXpResultadoHunt(save, s.antesXp);
        const estatisticas = estatisticasComArteHunt(resumo?.estatisticas, aliados);
        const estatisticasInimigos = resumo?.estatisticasInimigos;
        atualizarHud?.();
        render();
        const xpFuga = resumo?.xpFuga?.xpPorOnirico || 0;
        const xpTotal = (s.premios.xpFormacao || 0) + xpFuga;
        const { estado, motivo } = classificarEncerramentoHunt(resumo);
        // Se a caçada partiu de um checkpoint, continue do checkpoint que
        // ainda está disponível. Uma partida iniciada da onda 1 repete da 1.
        const ondaRepetir = s.inicio === 1 ? 1 : progressoHuntIdle(save, hunt.id).inicio;
        mostrarResultadoBatalha({
          origem: 'idle-hunt',
          motivo,
          venceu: s.ondasVencidas > 0,
          titulo: `Idle AFK · ${hunt.nome}`,
          subtitulo: `${estado} · ${s.ondasVencidas} onda(s) vencida(s) · ${s.ciclosConcluidos} ciclo(s) de recompensas`,
          save,
          xpPorOnirico: xpTotal,
          premios: premiosVisiveisCampanhaMini({ ...s.premios, xpFormacao: xpTotal }),
          xpParticipantes,
          estatisticas,
          estatisticasInimigos,
          podeRepetir: true,
          onRepetir: () => iniciarHunt(hunt.id, ondaRepetir),
          rotuloVoltar: '← Hunts',
          onVoltar: () => {
            abrir(hunt.capitulo, hunt.elemento);
            focarRetornoResultadoHunt(modal, hunt.id, ondaRepetir);
          },
        });
      },
    });
    const aberta = tela.abrir({ ...cfg, semente: s.semente, iniciarMinimizada: retomada });
    if (aberta === false) { sessaoAberta = null; liberar(); return false; }
    fecharModal('modal-idle-hunts');
    return true;
  }

  function retomar() {
    const save = getSave();
    if (!temSessaoHuntSalva(save)) return false;
    if (sessaoAberta || abrindo) return true;
    const s = save.idle.huntSessao, hunt = obterHuntIdle(s.huntId);
    // A corrupção/versão antiga não pode abrir uma nova luta nem repetir um recibo.
    // N191: descartar a sessão NÃO pode zerar a janela offline nem pular o modal —
    // a Hunt nunca rodou, então nada dela foi pago e o ganho offline é devido.
    const equipeValida = Array.isArray(s.aliados) && s.aliados.length >= 1 && s.aliados.length <= 4
      && s.aliados.every(a => typeof a?.especie === 'string' && a.especie.trim());
    let combateValido = false;
    if (hunt && equipeValida && Number.isFinite(s.marca)) {
      try { combateValido = Boolean(restaurarCombateHunt(s.combate, null)); } catch {}
    }
    if (!combateValido) {
      delete save.idle.huntSessao;
      mostrarToast?.('Sessão de Hunt inválida descartada — o ganho offline foi preservado.', 4200);
      salvar?.();
      return false;
    }
    abrindo = true;
    void travarHunt(s.contaUid).then(ok => {
      if (!ok) {
        if (getSave() === save && save.idle.huntSessao === s) {
          mostrarToast?.('Não foi possível retomar a caçada nesta aba. Se ela estiver em outra aba, volte por lá.', 4200);
        }
        return;
      }
      if (getSave() !== save || save.idle.huntSessao !== s || tela.ativa?.()) { liberar(); return; }
      try {
        abrirSessao(save, hunt, s, true);
      } catch {
        sessaoAberta = null;
        liberar();
        mostrarToast?.('Não foi possível reabrir a caçada. O progresso foi preservado.');
      }
    }).finally(() => { abrindo = false; });
    return true;
  }

  modal.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.fechar === 'modal-idle-hunts') {
      fecharModal('modal-idle-hunts');
      return;
    }
    if (btn.dataset.ihCap || btn.dataset.ihEl) {
      const chave = btn.dataset.ihCap ? 'ihCap' : 'ihEl';
      const opcao = btn.dataset[chave];
      const focado = document.activeElement === btn;
      if (chave === 'ihCap') capAtual = Number(opcao) || 1;
      else elAtual = opcao;
      render();
      if (focado && document.activeElement !== btn) {
        const seletor = chave === 'ihCap' ? '[data-ih-cap]' : '[data-ih-el]';
        [...modal.querySelectorAll(seletor)].find(b => b.dataset[chave] === opcao)?.focus({ preventScroll: true });
      }
      return;
    }
    if (btn.dataset.ihIniciar) {
      iniciarHunt(btn.dataset.ihIniciar, Number(btn.dataset.ihOnda) || 1);
    }
  });

  function abrir(capitulo = null, elemento = null) {
    if (capitulo) capAtual = Number(capitulo) || 1;
    if (elemento) elAtual = elemento;
    if (sessaoAberta && tela.minimizada?.()) { tela.restaurar(); return; }
    if (temSessao() && !sessaoAberta) retomar();
    render();
    abrirModal('modal-idle-hunts');
  }

  return { abrir, render, iniciarHunt, retomar, temSessao, emAndamento: () => Boolean(sessaoAberta) && tela.ativa?.() };
}
