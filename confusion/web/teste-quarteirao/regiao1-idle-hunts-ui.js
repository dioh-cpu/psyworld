import { criarRngHunt, restaurarCombateHunt, temSessaoHuntSalva, VERSAO_SESSAO_HUNT } from './regiao1-idle-hunts-continuacao.js';
// Tela do novo Idle AFK por Hunts (baseada na Campanha Mini + Endless existente).
// Substitui o antigo Idle em tempo real (estilo Poketibia) por hunts divididas em
// capítulos/fases/elementos, com ondas infinitas da Endless e enquadramento idêntico ao da Campanha 1.

import { ARTE_DA_ESPECIE } from '../species.js';
import { arteDoIndividuo } from './regiao1-halloween-dados.js';
import { creditarMateriaisPatrulha, membrosFormacao } from './regiao1-exp-regras.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { TEXTO_MATERIAIS_PATRULHA } from './regiao1-exp-dados.js';
import {
  CAPITULOS_IDLE_HUNTS,
  acumularPremiosHunt,
  capituloHuntDesbloqueado,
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
import { prepararEquipeDaMini } from './regiao1-campanha-mini-equipe.js';
import { capturarXpDaBatalha, medirXpDaBatalha } from './regiao1-resultado-xp.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const CSS_IDLE_HUNTS = `
#modal-idle-hunts .ih-card { display:flex; flex-direction:column; gap:8px; height:100%; box-sizing:border-box; }
/* O cabeçalho (título, moedas, Refúgio) não encolhe: em celular deitado ele cobria as abas de capítulo. */
#modal-idle-hunts .ih-card > .modal-head { flex:none; }
#modal-idle-hunts .ih-sub { font-size:12px; color:#d6dbe4; margin:0; line-height:1.35; }
#modal-idle-hunts .ih-caps { display:flex; gap:6px; overflow-x:auto; padding-bottom:4px; flex:none; }
#modal-idle-hunts .ih-cap { flex:0 0 auto; padding:6px 10px; border-radius:10px; border:1px solid rgba(243,194,122,.35); background:#161d34; color:#fff3e7; font:700 11.5px system-ui; cursor:pointer; text-align:left; }
#modal-idle-hunts .ih-cap.ativo { background:#2a1840; border:2px solid #fde68a; color:#fde68a; }
#modal-idle-hunts .ih-cap.bloq { opacity:.65; }
#modal-idle-hunts .ih-els { display:flex; flex-wrap:wrap; gap:6px; flex:none; }
#modal-idle-hunts .ih-el { padding:6px 10px; border-radius:999px; border:1px solid rgba(148,163,184,.45); background:#13203a; color:#fff3e7; font:700 11.5px system-ui; cursor:pointer; }
#modal-idle-hunts .ih-el.ativo { background:#1e3a5f; border:2px solid #7dd3fc; color:#e0f2fe; }
#modal-idle-hunts .ih-info { background:#12182b; border:1px solid rgba(243,194,122,.28); border-radius:10px; padding:8px 10px; font-size:12px; color:#e2e8f0; flex:none; }
#modal-idle-hunts .ih-fases { display:grid; grid-template-columns:repeat(auto-fill, minmax(230px, 1fr)); gap:8px; overflow-y:auto; min-height:0; flex:1 1 auto; padding-right:2px; }
#modal-idle-hunts .ih-fase { background:#141b30; border:1px solid rgba(148,163,184,.32); border-radius:12px; padding:10px; display:flex; flex-direction:column; gap:6px; color:#fff3e7; }
#modal-idle-hunts .ih-fase.bloq { opacity:.62; }
#modal-idle-hunts .ih-fase-topo { display:flex; justify-content:space-between; align-items:center; gap:6px; }
#modal-idle-hunts .ih-pill { background:#160c24; color:#fde68a; border:1px solid rgba(253,230,138,.45); border-radius:999px; padding:1px 7px; font:700 10.5px system-ui; }
#modal-idle-hunts .ih-mobs { font-size:11.5px; color:#cbd5e1; line-height:1.35; }
#modal-idle-hunts .ih-meta { font-size:11px; color:#93c5fd; }
#modal-idle-hunts .ih-acoes { display:flex; gap:6px; flex-wrap:wrap; margin-top:auto; padding-top:4px; }
#modal-idle-hunts .ih-acoes button { flex:1 1 auto; min-height:34px; font-size:12px; }
`;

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
        <div class="modal-head">
          <div>
            <h3 id="ih-titulo" style="margin:0">⚔️ Idle AFK · Hunts</h3>
            <p class="ih-sub">Hunts por capítulo, elemento e fase da Campanha Mini · Ondas contínuas com níveis fixos da fase · XP reduzido em 30%, mesmas chances de saque. Guilda: com a arena da Hunt aberta, ${TEXTO_MATERIAIS_PATRULHA}.</p>
          </div>
          <button class="btn-fechar" data-fechar="modal-idle-hunts" aria-label="Fechar">✕</button>
        </div>
        <div id="ih-corpo" style="display:flex;flex-direction:column;gap:8px;flex:1 1 auto;min-height:0"></div>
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

  function render() {
    const corpo = modal.querySelector('#ih-corpo');
    if (!corpo) return;
    const save = getSave();
    const els = garantirElementoDoCap();
    const elInfo = els.find((e) => e.elemento === elAtual) || els[0];
    const hunts = elInfo ? listarHuntsDoCapitulo(capAtual, elInfo.elemento) : [];

    const capsHtml = CAPITULOS_IDLE_HUNTS.map((c) => {
      const aberto = capituloHuntDesbloqueado(save, c.capitulo);
      const ativo = c.capitulo === capAtual;
      return `<button type="button" class="ih-cap ${ativo ? 'ativo' : ''} ${aberto ? '' : 'bloq'}" data-ih-cap="${c.capitulo}">
        <div>${aberto ? '' : '🔒 '}Cap. ${c.capitulo} · ${esc(c.nome)}</div>
        <div style="font-size:10px;opacity:.9">Nv.${c.faixaNivel[0]}–${c.faixaNivel[1]} · ${c.elementos.length} elem.</div>
      </button>`;
    }).join('');

    const elsHtml = els.map((e) => {
      const ativo = e.elemento === elAtual;
      const formasTxt = e.formas.map((f) => `F${f}`).join('/');
      return `<button type="button" class="ih-el ${ativo ? 'ativo' : ''}" data-ih-el="${esc(e.elemento)}">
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
            : `<button type="button" class="btn-sec" disabled>🔒 Vença na Campanha Mini</button>`}
        </div>
      </div>`;
    }).join('');

    corpo.innerHTML = `
      <div class="ih-caps">${capsHtml}</div>
      <div class="ih-els">${elsHtml}</div>
      <div class="ih-info">
        <b>Somente ${esc(elInfo?.nome || '')} (Cap. ${capAtual}):</b> ${elencoResumo}
      </div>
      <div class="ih-fases">${fasesHtml}</div>
    `;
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
      mostrarToast?.('Vença esta fase na Campanha Mini primeiro.');
      return false;
    }
    const idle = garantirEstadoIdle(save);
    const aliados = membrosFormacao(idle).map(({ m, vaga }) => ({
      ...prepararEquipeDaMini(m),
      vaga,
      arte: arteDoIndividuo(m),
      brilhante: m.brilhante === true || m.shiny === true,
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
      aoAbater: () => {
        if (!valido()) return;
        const ganhos = creditarMateriaisPatrulha(save);
        sujo ||= Object.keys(ganhos).length > 0;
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
        const xpParticipantes = medirXpDaBatalha(save, s.antesXp);
        const estatisticas = resumo?.estatisticas?.map((stat) => {
          const entrada = aliados[Number(/^a(\d+)$/.exec(stat.id)?.[1])];
          const arte = entrada?.arte || ARTE_DA_ESPECIE[stat.nome] || (stat.nome ? `assets/monsters/${stat.nome.toLowerCase()}/sprite-front.png` : '');
          return { ...stat, arte: arte ? `../../../${arte}` : '' };
        });
        atualizarHud?.();
        render();
        const xpFuga = resumo?.xpFuga?.xpPorOnirico || 0;
        const xpTotal = (s.premios.xpFormacao || 0) + xpFuga;
        const estado = resumo?.motivoFim === 'fuga' ? 'Encerrada' : resumo?.derrota ? 'Equipe derrotada' : 'Concluída';
        mostrarResultadoBatalha({
          origem: 'idle-hunt',
          venceu: s.ondasVencidas > 0,
          titulo: `Idle AFK · ${hunt.nome}`,
          subtitulo: `${estado} · ${s.ondasVencidas} onda(s) vencida(s) · ${s.ciclosConcluidos} ciclo(s) de recompensas`,
          save,
          xpPorOnirico: xpTotal,
          premios: { ...s.premios, xpFormacao: xpTotal },
          xpParticipantes,
          estatisticas,
          podeRepetir: true,
          onRepetir: () => iniciarHunt(hunt.id, s.inicio),
          rotuloVoltar: '← Hunts',
          onVoltar: () => abrir(hunt.capitulo, hunt.elemento),
        });
      },
    });
    const aberta = tela.abrir({ ...cfg, semente: s.semente, iniciarMinimizada: retomada });
    if (aberta === false) { sessaoAberta = null; liberar(); return false; }
    fecharModal('modal-idle-hunts');
    return true;
  }

  function retomar() {
    if (!temSessao()) return false;
    if (sessaoAberta || abrindo) return true;
    const save = getSave(), s = save.idle.huntSessao, hunt = obterHuntIdle(s.huntId);
    // A corrupção/versão antiga não pode abrir uma nova luta nem repetir um recibo.
    if (!Number.isFinite(s.marca) || !Array.isArray(s.aliados) || !restaurarCombateHunt(s.combate, null)) {
      delete save.idle.huntSessao;
      save.idle.ultimoTickMs = Date.now();
      salvar?.();
      return true;
    }
    abrindo = true;
    void travarHunt(s.contaUid).then(ok => {
      if (!ok) return;
      if (getSave() !== save || save.idle.huntSessao !== s || tela.ativa?.()) { liberar(); return; }
      abrirSessao(save, hunt, s, true);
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
    if (btn.dataset.ihCap) {
      capAtual = Number(btn.dataset.ihCap) || 1;
      render();
      return;
    }
    if (btn.dataset.ihEl) {
      elAtual = btn.dataset.ihEl;
      render();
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
