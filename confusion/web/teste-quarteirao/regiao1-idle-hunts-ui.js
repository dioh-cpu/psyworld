// Tela do novo Idle AFK por Hunts (baseada na Campanha Mini + Endless existente).
// Substitui o antigo Idle em tempo real (estilo Poketibia) por hunts divididas em
// capítulos/fases/elementos, com ondas infinitas da Endless e enquadramento idêntico ao da Campanha 1.

import { ARTE_DA_ESPECIE } from '../species.js';
import { arteDoIndividuo } from './regiao1-halloween-dados.js';
import { membrosFormacao } from './regiao1-exp-regras.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import {
  CAPITULOS_IDLE_HUNTS,
  acumularPremiosHunt,
  capituloHuntDesbloqueado,
  concluirCicloHuntIdle,
  criarPremiosHuntVazio,
  huntDesbloqueada,
  listarElementosCapituloHunt,
  listarHuntsDoCapitulo,
  montarConfigBatalhaHuntIdle,
  obterHuntIdle,
  progressoHuntIdle,
  registrarOndaHuntIdle,
} from './regiao1-idle-hunts-regras.js';
import { prepararEquipeDaMini } from './regiao1-campanha-mini-equipe.js';
import { capturarXpDaBatalha, medirXpDaBatalha } from './regiao1-resultado-xp.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const CSS_IDLE_HUNTS = `
#modal-idle-hunts .ih-card { display:flex; flex-direction:column; gap:8px; height:100%; box-sizing:border-box; }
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
            <p class="ih-sub">Hunts por capítulo, elemento e fase da Campanha Mini · Ondas infinitas (Endless) · Mesmo drop e chances da Campanha Mini.</p>
          </div>
          <button class="btn-fechar" data-fechar="modal-idle-hunts" aria-label="Fechar">✕</button>
        </div>
        <div id="ih-corpo" style="display:flex;flex-direction:column;gap:8px;flex:1 1 auto;min-height:0"></div>
      </div>`;
    document.body.appendChild(modal);
  }

  let capAtual = 1;
  let elAtual = listarElementosCapituloHunt(1)[0]?.elemento || 'terra';
  let seqSessao = 0;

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
        <div class="ih-meta">∞ Endless · ${h.ondasPorCiclo} ondas/ciclo de drop · Recorde: Onda ${prog.recorde}</div>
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

  function iniciarHunt(huntId, ondaInicio = null) {
    const hunt = obterHuntIdle(huntId);
    if (!hunt) return false;
    if (batalhaBloqueando?.()) {
      mostrarToast?.('Já existe uma batalha em andamento.');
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

    const prog = progressoHuntIdle(save, hunt.id);
    const inicio = Math.max(1, Number(ondaInicio) || prog.inicio || 1);
    const contaUid = save.conta?.uid;
    const sessaoId = `${Date.now()}_${++seqSessao}`;
    let ondasVencidas = 0;
    let ciclosConcluidos = 0;
    const premiosAcumulados = criarPremiosHuntVazio();
    const antesXp = capturarXpDaBatalha(save, aliados);

    const cfg = montarConfigBatalhaHuntIdle(hunt, {
      aliados,
      save,
      inicio,
      autoContinuar: (b) => Boolean(b.fim) && !tela.minimizada(),
      aoVencer: (numero, resumo) => {
        if (getSave() !== save || save.conta?.uid !== contaUid) return;
        ondasVencidas += 1;
        const marcou = registrarOndaHuntIdle(save, hunt.id, numero);
        if (ondasVencidas % hunt.ondasPorCiclo === 0) {
          const r = concluirCicloHuntIdle(
            save,
            hunt,
            { ...resumo, venceu: true, todosVivos: resumo.vivosNoFim === resumo.tamanhoTime },
            { batalhaId: `${hunt.id}:${sessaoId}:${numero}` },
          );
          if (r.ok && !r.jaPago && r.premios) {
            ciclosConcluidos += 1;
            acumularPremiosHunt(premiosAcumulados, r.premios);
          }
          atualizarHud?.();
          salvar?.();
          if (marcou) mostrarToast?.(`Checkpoint salvo na Hunt: onda ${numero} vencida.`);
          return r.ok === true;
        } else if (marcou) {
          salvar?.();
        }
        if (marcou) mostrarToast?.(`Checkpoint salvo na Hunt: onda ${numero} vencida.`);
      },
      onFim: (_venceu, _frac, _eraMin, resumo) => {
        if (getSave() !== save || save.conta?.uid !== contaUid) return;
        const ate = inicio + ondasVencidas - 1;
        if (ondasVencidas > 0 && registrarOndaHuntIdle(save, hunt.id, ate, { fim: true })) {
          salvar?.();
        }
        const xpParticipantes = medirXpDaBatalha(save, antesXp);
        const estatisticas = resumo?.estatisticas?.map((stat) => {
          const entrada = aliados[Number(/^a(\d+)$/.exec(stat.id)?.[1])];
          const arte = entrada?.arte || ARTE_DA_ESPECIE[stat.nome] || (stat.nome ? `assets/monsters/${stat.nome.toLowerCase()}/sprite-front.png` : '');
          return { ...stat, arte: arte ? `../../../${arte}` : '' };
        });
        atualizarHud?.();
        render();
        mostrarResultadoBatalha({
          origem: 'idle-hunt',
          venceu: ondasVencidas > 0,
          titulo: `Idle AFK · ${hunt.nome}`,
          subtitulo: `${ondasVencidas} onda(s) vencida(s) · ${ciclosConcluidos} ciclo(s) de drop da Campanha Mini`,
          save,
          xpPorOnirico: premiosAcumulados.xpFormacao || 0,
          premios: premiosAcumulados,
          xpParticipantes,
          estatisticas,
          podeRepetir: true,
          onRepetir: () => iniciarHunt(hunt.id, inicio),
          rotuloVoltar: '← Hunts',
          onVoltar: () => render(),
        });
      },
    });

    tela.abrir(cfg);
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
    render();
    abrirModal('modal-idle-hunts');
  }

  return { abrir, render, iniciarHunt };
}
