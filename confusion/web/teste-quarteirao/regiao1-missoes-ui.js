import { CAMPANHA_PRINCIPAL_ATIVA } from './regiao1-acesso-campanha.js';
import { ESSENCIAS_PARES } from './regiao1-regras-sonho.js';
import { CSS_BAU_MINI, itensDoBau, mostrarBauMini, somarItensDoBau } from './regiao1-bau-mini-ui.js';
import { capturarXpDaBatalha, medirXpDaBatalha } from './regiao1-resultado-xp.js';
import { setaTutorial } from './regiao1-tutoriais-modos.js';
import { fecharResultadoBatalha, mostrarResultadoBatalha } from './regiao1-resultado-ui.js';
// Interface de Missões (Marcos por categoria + Paralelas dos 12 capítulos + atalhos para Diárias/Temporada e Diário R1)
import {
  listarMarcos,
  coletarMarco,
  temPremioMissaoPendente,
  listarParalelasCapitulo,
  registrarAvisosParalelas,
  resgatarPremioParalela,
  concluirBatalhaParalela,
  inimigosBatalhaParalela,
  resgatarReliquiaMareNasRedes,
  MISSOES_CAMPANHA_NPC_CATALOGO,
  MISSOES_PARALELAS_CATALOGO,
} from './regiao1-missoes-regras.js';
import { CAPITULOS_CAMPANHA_MINI } from './regiao1-campanha-mini-regras.js';
import { ARTE_DA_ESPECIE } from '../species.js';
import { retratoDomadorResultado } from './regiao1-domadores-regras.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const ID_AVISO_PARALELAS = 'cw-aviso-secundarias';
const DURACAO_AVISO_PARALELAS = 4600;
const CSS_AVISO_PARALELAS = `
#${ID_AVISO_PARALELAS} {
  position:fixed;z-index:12000;inset-block-start:var(--aviso-abaixo-da-arena,calc(env(safe-area-inset-top,0px) + 10px));
  inset-inline-start:50%;transform:translateX(-50%);box-sizing:border-box;
  width:max-content;max-width:min(430px,calc(100vw - 24px));padding:8px 12px;
  border:1px solid #e1bc85;border-radius:8px;background:#231b34;color:#fff6de;
  box-shadow:0 4px 20px #0008;text-align:center;font:600 clamp(12px,2.7vw,15px)/1.35 system-ui;
  overflow-wrap:anywhere;pointer-events:none;
}
#${ID_AVISO_PARALELAS}:empty{opacity:0;padding:0;border:0;box-shadow:none}
`;

// Usa a altura real da fila (que passa para a segunda linha no retrato)
// enquanto o aviso está visível. Fora da arena volta ao topo normal.
export function acompanharTopoAvisoParalelas(aviso, arena) {
  if (!arena) return () => {};
  let topo = null;
  const atualizar = () => {
    const atual = arena.querySelector('.tb-topo');
    if (atual !== topo) {
      redimensionar?.disconnect();
      topo = atual;
      if (topo) redimensionar?.observe(topo);
    }
    const caixa = topo?.getBoundingClientRect();
    if (caixa?.height > 0 && caixa.bottom > 0) {
      aviso.style.setProperty('--aviso-abaixo-da-arena', `${Math.ceil(caixa.bottom) + 8}px`);
    } else {
      aviso.style.removeProperty('--aviso-abaixo-da-arena');
    }
  };
  const redimensionar = typeof ResizeObserver === 'function' ? new ResizeObserver(atualizar) : null;
  const remontar = typeof MutationObserver === 'function' ? new MutationObserver(atualizar) : null;
  remontar?.observe(arena, { childList: true, attributes: true, attributeFilter: ['style', 'hidden', 'class'] });
  window.addEventListener('resize', atualizar);
  atualizar();
  return () => {
    remontar?.disconnect();
    redimensionar?.disconnect();
    window.removeEventListener('resize', atualizar);
    aviso.style.removeProperty('--aviso-abaixo-da-arena');
  };
}

export function conectarAvisosParalelas(getSave) {
  if (!globalThis.document?.body) return;
  let aviso = document.getElementById(ID_AVISO_PARALELAS);
  if (!aviso) {
    const css = document.createElement('style');
    css.textContent = CSS_AVISO_PARALELAS;
    document.head.append(css);
    aviso = document.createElement('div');
    aviso.id = ID_AVISO_PARALELAS;
    aviso.setAttribute('role', 'status');
    aviso.setAttribute('aria-live', 'polite');
    aviso.setAttribute('aria-atomic', 'true');
    document.body.append(aviso);
  }
  let cancelarAviso;
  registrarAvisosParalelas((dono, eventos) => {
    if (getSave() !== dono || !eventos.length) return;
    let mensagem;
    if (eventos.length === 1) {
      const e = eventos[0];
      mensagem = e.tipo === 'premio' ? `🎁 Prêmio pronto: ${e.titulo} · Missões Secundárias`
        : `⚔️ Batalha disponível: ${e.titulo} · Missões Secundárias`;
    } else {
      const batalhas = eventos.filter(e => e.tipo === 'batalha').length;
      const premios = eventos.length - batalhas;
      const resumo = [batalhas ? `${batalhas} batalha(s) disponível(is)` : '', premios ? `${premios} prêmio(s) pronto(s)` : ''].filter(Boolean);
      mensagem = `Missões Secundárias: ${resumo.join(' · ')}`;
    }
    cancelarAviso?.();
    // O resultado pode abrir logo depois da recompensa. Aguarde o fechamento
    // para dar ao jogador o tempo inteiro de leitura, sem cobrir o diálogo.
    let limpar, pararAcompanhamento;
    const atualizar = () => {
      if (getSave() !== dono) return cancelarAviso();
      if (document.getElementById('res-batalha-overlay')) {
        pausar();
      } else if (!pararAcompanhamento) {
        pararAcompanhamento = acompanharTopoAvisoParalelas(aviso, document.getElementById('tela-batalha'));
        aviso.textContent = mensagem;
        limpar = setTimeout(cancelarAviso, DURACAO_AVISO_PARALELAS);
      }
    };
    const pausar = () => {
      clearTimeout(limpar);
      pararAcompanhamento?.();
      pararAcompanhamento = null;
      aviso.textContent = '';
    };
    const observar = new MutationObserver(atualizar);
    cancelarAviso = () => {
      observar.disconnect();
      pausar();
      cancelarAviso = null;
    };
    observar.observe(document.body, { childList: true });
    atualizar();
  });
}

const ROTULO_CAT = {
  Campanha: '🗺️ Campanha',
  Torres: '🗼 Torres',
  Calabouços: '🏰 Calabouços',
  Oníricos: '✨ Oníricos',
  Relíquias: '💎 Relíquias',
  'Armas Únicas': '⚔️ Armas Únicas',
  Coleção: '📚 Coleção',
  Social: '🤝 Social',
  Invocações: '🎟️ Invocações',
};

function textoPremioMarco(pr) {
  if (!pr) return '';
  const p = [];
  if (pr.ouro) p.push(`🪙 ${pr.ouro}`);
  if (pr.diamantes) p.push(`💎 ${pr.diamantes}`);
  if (pr.ticketsPermanentes) p.push(`🎟️ +${pr.ticketsPermanentes} ${pr.ticketsPermanentes === 1 ? "Ticket Permanente" : "Tickets Permanentes"}`);
  if (pr.ticketsSemanais) p.push(`🎫 +${pr.ticketsSemanais} Semanais`);
  if (pr.pocao_xp_p) p.push(`🧪 XP P ×${pr.pocao_xp_p}`);
  if (pr.pocao_xp_m) p.push(`🧪 XP M ×${pr.pocao_xp_m}`);
  if (pr.pocao_xp_g) p.push(`🧪 XP G ×${pr.pocao_xp_g}`);
  if (pr.essencia) {
    const { par, tamanho, qtd } = pr.essencia;
    const nome = ESSENCIAS_PARES[par]?.nome || 'Essência';
    const rotuloTamanho = { menor: 'menor', media: 'média', maior: 'maior' }[tamanho];
    p.push(`💠 ${nome}${rotuloTamanho ? ` ${rotuloTamanho}` : ''} ×${qtd}`);
  }
  if (pr.moedasCalabouco) p.push(`Moedas de Calabouço ×${pr.moedasCalabouco}`);
  if (pr.reliquia) p.push(`🏺 Relíquia ${pr.reliquia.raridade || ''}`);
  if (pr.fragmentoEscolha) p.push(`⚔️ Escolha Arma Única ×${pr.fragmentoEscolha}`);
  return p.join(' · ');
}

const ITENS_EXTRAS_MARCOS = [
  ['ouro', 'ouro', 'Ouro'], ['ticketsPermanentes', 'tickets', 'Tickets Permanentes'],
  ['ticketsSemanais', 'tickets', 'Tickets Semanais'], ['moedasCalabouco', 'calabouco', 'Moedas de Calabouço'],
  ['fragmentoEscolha', 'arma', 'Escolha de Arma Única'],
];

export function itensDoReciboMarcos(resultados) {
  return somarItensDoBau(resultados.filter(r => r.ok).map(({ premio }) => [
    ...itensDoBau(premio),
    ...ITENS_EXTRAS_MARCOS.flatMap(([chave, tipo, nome]) => Number(premio?.[chave]) > 0
      ? [{ tipo, nome, qtd: Number(premio[chave]), detalhe: '' }] : []),
  ]));
}

function mostrarReciboMarcos(op) {
  if (!document.getElementById('cw-css-recibo-marcos')) {
    const css = document.createElement('style');
    css.id = 'cw-css-recibo-marcos';
    css.textContent = CSS_BAU_MINI;
    document.head.append(css);
  }
  mostrarBauMini({ ...op, novo: true, emLote: true, origem: 'marcos', aoFechar: () => {
    const alvo = document.querySelector('#modal-exp [data-mis-coletar-tudo]:not([disabled])') ||
      document.getElementById('exp-fechar');
    alvo?.focus({ preventScroll: true });
  }});
}

function renderMarcos(save) {
  const todos = listarMarcos(save);
  const prontos = todos.filter((m) => m.pronto);
  // N369 — o marco de invocações é recorrente (nunca fica 'coletado'): fora
  // do contador, senão o cabeçalho nunca fecha (49 de 50 para sempre).
  const finitos = todos.filter((m) => !m.recorrente);
  const feitos = finitos.filter((m) => m.coletado).length;
  const rank = (m) => m.pronto ? 0 : m.coletado ? 3 : m.atual > 0 ? 1 : 2;
  const ordenados = [...todos].sort((a, b) => rank(a) - rank(b));
  const proximo = prontos[0] || ordenados.find((m) => !m.coletado);
  const grupos = new Map();
  for (const m of todos) {
    if (!grupos.has(m.categoria)) grupos.set(m.categoria, []);
    grupos.get(m.categoria).push(m);
  }
  return `<section class="mis-trilha mis-marcos">
    <header class="mis-cabecalho"><div><small>RECOMPENSAS DE PROGRESSÃO</small><h3>Marcos de Progressão</h3>
      <div>${feitos} de ${finitos.length} resgatados · ${prontos.length} disponíveis</div>
      <progress max="${finitos.length || 1}" value="${feitos}" aria-label="Marcos resgatados"></progress>
      </div><div class="mis-acoes"><button type="button" class="btn-sec" data-mis-abrir="diarias">Missões Diárias</button>
      <button type="button" class="btn-sec" data-mis-abrir="diario">Diário Região 1</button>
      <button type="button" class="btn-pri" data-mis-coletar-tudo="1" ${prontos.length ? '' : 'disabled'}>Coletar tudo (${prontos.length})</button></div></header>
    <div class="mis-proximo"><small>${prontos.length ? 'PRONTO PARA RESGATAR' : 'PRÓXIMO OBJETIVO'}</small>
      <strong>${proximo ? esc(proximo.titulo) : 'Todos os marcos foram resgatados'}</strong>
      ${proximo ? `<span>${proximo.atual}/${proximo.meta} · ${esc(textoPremioMarco(proximo.premio))}</span>` : ''}</div>
    ${[...grupos].map(([cat, itens]) => `<section class="mis-categoria"><h4>${esc(ROTULO_CAT[cat] || cat)}</h4><div class="mis-grade-marcos">
      ${[...itens].sort((a, b) => rank(a) - rank(b)).map((m) => {
        const estado = m.coletado ? 'coletado' : m.pronto ? 'pronto' : m.atual > 0 ? 'andamento' : 'novo';
        const rotulo = { coletado: 'Resgatado', pronto: 'Disponível', andamento: 'Em andamento', novo: 'Não iniciado' }[estado];
        const chaveFoco = m.categoria === 'Invocações' ? 'invocacoes-permanentes' : m.id;
        return `<article class="mis-marco" data-estado="${estado}" data-mis-marco-chave="${esc(chaveFoco)}"
          aria-label="${esc(`${m.titulo}: ${rotulo}`)}" tabindex="-1">
          <div class="mis-titulo-card"><strong>${esc(m.titulo)}</strong><span class="mis-selo">${rotulo}</span></div>
          <progress max="${m.meta}" value="${Math.min(m.atual, m.meta)}" aria-label="${esc(m.titulo)}"></progress>
          <div class="mis-rodape-card"><span>${m.atual}/${m.meta} · ${esc(textoPremioMarco(m.premio))}</span>
          ${m.pronto ? `<button type="button" class="btn-pri" data-mis-coletar="${esc(m.id)}" aria-label="Coletar: ${esc(m.titulo)}">Coletar</button>` : ''}</div>
        </article>`;
      }).join('')}</div></section>`).join('')}
  </section>`;
}

export function temAvisoMissoes(save) {
  return temPremioMissaoPendente(save);
}

export function renderizarPainelMissoes(save, aba, { capParalela = 1, st = {} } = {}) {
  if (aba === 0) return renderMarcos(save);

  // Aba 1: Paralelas por Capítulo com filtros de status, lista rolável e detalhe da missão selecionada
  const filtro = st.filtro || 'todas';
  const seletores = CAPITULOS_CAMPANHA_MINI.map((c) => `<button class="${c.capitulo === capParalela ? 'btn-pri' : 'btn-sec'}" data-mis-cap="${c.capitulo}" aria-pressed="${c.capitulo === capParalela}">Cap. ${c.capitulo}</button>`).join('');
  const listaTotal = listarParalelasCapitulo(save, capParalela);
  const concluidasCap = listaTotal.filter((p) => p.concluida).length;
  const statusDe = (p) => (p.concluida ? 'concluidas' : !p.desbloqueada ? 'bloqueadas' : p.premioPronto || p.etapaAtual?.tipo === 'batalha' ? 'disponiveis' : 'andamento');
  const disponiveis = listaTotal.filter((p) => p.reliquiaPendente || statusDe(p) === 'disponiveis');
  const guiaSecundarias = save.idle?.campanhaMini?.tutorialSecundariasPendente === true;
  const lista = filtro === 'todas' ? listaTotal : filtro === 'disponiveis' ? disponiveis : listaTotal.filter((p) => statusDe(p) === filtro);
  const sel = lista.find((p) => p.id === st.selId) || lista[0] || null;

  const filtrosHtml = [
    ['todas', `Todas (${listaTotal.length})`],
    ['disponiveis', `Disponíveis (${disponiveis.length})`],
    ['andamento', `Em andamento (${listaTotal.filter((p) => statusDe(p) === 'andamento').length})`],
    ['concluidas', `Concluídas (${concluidasCap})`],
    ['bloqueadas', `Bloqueadas (${listaTotal.filter((p) => statusDe(p) === 'bloqueadas').length})`],
  ].map(([k, rot]) => `<button class="${filtro === k ? 'btn-pri' : 'btn-sec'}" data-mis-filtro="${k}" aria-pressed="${filtro === k}" ${guiaSecundarias && filtro !== 'disponiveis' && k === 'disponiveis' ? setaTutorial() : ''}>${esc(rot)}</button>`).join('');

  const statusRotulo = { concluidas: 'Concluída', bloqueadas: 'Bloqueada', disponiveis: 'Disponível', andamento: 'Em andamento' };
  const rotuloDe = (p) => p.reliquiaPendente ? 'Relíquia a resgatar' : p.premioPronto ? 'Prêmio pronto'
    : p.desbloqueada && !p.concluida && p.etapaAtual?.tipo === 'batalha' ? 'Batalha disponível' : statusRotulo[statusDe(p)];
  const acaoDe = (p) => (p.concluida
    ? (p.reliquiaPendente
      ? '<button class="btn-pri" type="button" data-mis-resgatar-reliquia-mare="1">Resgatar relíquia</button>'
      : '<span class="tag" style="color:#86efac">✓ Concluída</span>')
    : !p.desbloqueada
      ? `<span class="mut" style="font-size:11px">🔒 Vença a fase ${esc(p.faseRequisitoId)}</span>`
      : p.premioPronto
        ? `<button type="button" class="btn-pri" data-mis-par-resgatar="${esc(p.id)}">🎁 Resgatar prêmio</button>`
        : p.etapaAtual?.tipo === 'batalha'
          ? `<button class="btn-pri" data-mis-par-lutar="${esc(p.id)}">⚔️ Lutar etapa</button>`
          : '<span class="mut">O objetivo avança automaticamente ao realizar a ação.</span>');

  const itensLista = lista.map((p) => {
    const ativo = sel?.id === p.id;
    return `<button type="button" class="mis-par-item" data-mis-par-sel="${esc(p.id)}" aria-pressed="${ativo}">
      <strong>${esc(p.titulo)}</strong>
      <small data-estado="${statusDe(p)}">${rotuloDe(p)}${!p.concluida && !p.premioPronto && p.desbloqueada ? ` · Etapa ${(p.etapaIdx || 0) + 1}/${p.etapas?.length || 1}` : ''}</small>
    </button>`;
  }).join('');

  const detalheHtml = sel ? `<article class="mis-par-detalhe" aria-labelledby="mis-par-titulo">
    <div class="mis-selo" data-estado="${statusDe(sel)}">${rotuloDe(sel)}</div>
    <h4 id="mis-par-titulo" data-mis-par-titulo="${esc(sel.id)}" tabindex="-1">${esc(sel.titulo)}</h4>
    <progress aria-label="Etapas concluídas" value="${sel.concluida || sel.premioPronto ? (sel.etapas?.length || 1) : sel.etapaIdx || 0}" max="${sel.etapas?.length || 1}"></progress>
    ${sel.npc ? `<div class="sub" style="margin-bottom:4px">NPC: <b>${esc(sel.npc)}</b></div>` : ''}
    <div style="font-size:12px;margin-bottom:6px">${sel.concluida
      ? '<span class="ok">✓ Missão concluída neste capítulo.</span>'
      : sel.premioPronto
        ? '<span class="ok">✓ Objetivos concluídos. Resgate o prêmio quando quiser.</span>'
        : sel.etapaAtual
        ? `<b>Etapa ${sel.etapaIdx + 1}/${sel.etapas.length}:</b> ${esc(sel.etapaAtual.texto || sel.objetivo || 'Conclua o objetivo desta etapa.')}`
        : esc(sel.descricao || 'Conclua as etapas para receber as recompensas.')}</div>
    ${sel.etapaAtual?.tipo === 'acao' && !sel.concluida && sel.desbloqueada ? `
      <div class="mis-objetivo" role="status"><b>Progresso do objetivo: ${sel.progressoAcao ?? 0}/${sel.metaAcao ?? sel.etapaAtual?.qtd ?? 1}</b>
      <progress aria-label="Progresso do objetivo" value="${sel.progressoAcao ?? 0}" max="${sel.metaAcao ?? 1}"></progress>
      <small>O progresso é registrado automaticamente ao fazer a ação.${sel.acaoHistoricoLegado ? ' Esta missão em andamento mantém seu progresso anterior.' : ''}</small></div>` : ''}
    ${!sel.desbloqueada ? `<div class="ruim" style="font-size:11.5px;margin-bottom:6px">🔒 Requisito: vença a fase ${esc(sel.faseRequisitoId)} na Campanha Mini.</div>` : ''}
    <div style="font-size:11.5px;color:#fde68a;margin-bottom:8px">Recompensa ao concluir: 💎 ${sel.recompensa?.diamantes || 0}${sel.recompensa?.ouro ? ` · 🪙 ${sel.recompensa.ouro}` : ''}${sel.recompensa?.reliquiaRaridade ? ` · 🏺 Relíquia ${esc(sel.recompensa.reliquiaRaridade)}` : ''}${sel.recompensa?.tituloPerfil ? ` · 🏷️ ${esc(sel.recompensa.tituloPerfil)}` : ''}</div>
    ${sel.reliquiaPendente ? '<p role="status">Relíquia guardada. Libere uma vaga na bolsa de relíquias e resgate aqui. Não é preciso lutar de novo.</p>' : ''}
    <div class="ln">${acaoDe(sel)}${sel.estado === 'ativa' && sel.etapaAtual?.tipoAcao === 'fortalecer_reliquia' && !sel.acaoPronta
      ? '<button type="button" class="btn-sec" data-desc-ir="reliquias">Abrir Relíquias para fortalecer</button>' : ''}</div>
  </article>` : '<article class="mis-par-detalhe"><p>Nenhuma missão secundária corresponde ao filtro selecionado.</p></article>';

  const cosmeticos = save.idle?.missoes;
  const titulos = new Set(), enfeites = new Map();
  for (const missao of MISSOES_PARALELAS_CATALOGO) {
    const titulo = missao.recompensa?.tituloPerfil;
    const enfeite = missao.enfeiteCapitulo;
    if (titulo && cosmeticos?.titulos?.[titulo] === true) titulos.add(titulo);
    if (enfeite?.nome && cosmeticos?.enfeitesRefugio?.[enfeite.id] === true) enfeites.set(enfeite.id, enfeite.nome);
  }
  const listaConquistas = itens => itens.length
    ? `<ul>${itens.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : '<p>Nenhum ainda.</p>';
  const cosmeticosHtml = `<details class="mis-par-cosmeticos" data-mis-cosmeticos>
    <summary>Títulos e enfeites obtidos (${titulos.size + enfeites.size})</summary>
    <h4>Títulos de perfil</h4>${listaConquistas([...titulos])}
    <h4>Enfeites do Refúgio</h4>${listaConquistas([...enfeites.values()])}
  </details>`;
  const npcsHtml = CAMPANHA_PRINCIPAL_ATIVA ? `<details class="mis-par-npcs">
    <summary>Missões de NPC da Campanha (${MISSOES_CAMPANHA_NPC_CATALOGO.length})</summary>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${MISSOES_CAMPANHA_NPC_CATALOGO.slice(0, 6).map((n) => `<span class="tag">${esc(n.npc || n.titulo)} · ${esc(n.tipoAcao || n.acao || 'contato')}</span>`).join('')}</div>
  </details>` : '';

  return `<section class="mis-trilha mis-paralelas">
    <header class="mis-cabecalho"><div><small>ATIVIDADES DO CAPÍTULO</small><h3>Missões Secundárias · Capítulo ${capParalela}</h3>
      <span>${concluidasCap} de ${listaTotal.length} concluídas</span>
      <progress aria-label="Missões do capítulo concluídas" value="${concluidasCap}" max="${listaTotal.length || 1}"></progress></div>
      <div class="mis-par-navegacao">
        <div class="mis-acoes" role="group" aria-label="Capítulos">${seletores}</div>
        <div class="mis-acoes" role="group" aria-label="Estado da missão">${filtrosHtml}</div>
        ${guiaSecundarias ? '<p role="note">Ao vencer fases da Mini, as missões se abrem sozinhas. Veja as batalhas e os prêmios na aba Disponíveis. <button type="button" class="btn-sec" data-mis-guia-secundarias-ok="1">Entendi</button></p>' : ''}
      </div></header>
    ${cosmeticosHtml}
    <div class="mis-par-grid"><div class="mis-par-lista" aria-label="Missões do capítulo">${itensLista || '<p>Sem missões neste filtro.</p>'}</div>
      ${detalheHtml}</div>${npcsHtml}</section>`;
}

const batalhaParalelaDisponivel = (p) => p?.estado === 'ativa' && p.desbloqueada && p.etapaAtual?.tipo === 'batalha';

function proximaBatalhaParalela(save, anterior, etapaAnterior) {
  const capitulos = [anterior.capitulo, ...CAPITULOS_CAMPANHA_MINI.map(c => c.capitulo).filter(n => n !== anterior.capitulo)];
  for (const cap of capitulos) {
    const candidatas = listarParalelasCapitulo(save, cap).filter(p =>
      batalhaParalelaDisponivel(p) && (p.id !== anterior.id || p.etapaAtual.id !== etapaAnterior.id));
    const proxima = candidatas.find(p => p.id === anterior.id) || candidatas[0];
    if (proxima) return proxima;
  }
  return null;
}

// O resumo do motor não carrega arte; sem enriquecer aqui (como Mini #853 e
// Calabouço #854), o participante da missão secundária fica sem imagem no
// resultado — e o visual do inicial (grátis/shiny própria) nunca aparece.
export function estatisticasComArteMissao(resumo, aliados) {
  return resumo?.estatisticas?.map((stat) => {
    // O id de arena a0..a3 segue a ordem do snapshot da formação inicial.
    const entrada = aliados[Number(/^a(\d+)$/.exec(stat.id || '')?.[1])];
    const arte = stat.domador ? retratoDomadorResultado(stat.id) : entrada?.arteVisual || entrada?.arte || ARTE_DA_ESPECIE[stat.nome] || (stat.nome ? `assets/monsters/${String(stat.nome).toLowerCase()}/sprite-front.png` : '');
    return { ...stat, arte: arte ? `../../../${arte}` : '', artePropriaShiny: entrada?.artePropriaShiny === true };
  });
}

function refocarSeletorMissoes(atributo, valor) {
  const botoes = globalThis.document?.querySelectorAll(`#modal-exp [${atributo}]`) || [];
  [...botoes].find(botao => botao.getAttribute(atributo) === String(valor))?.focus({ preventScroll: true });
}

function refocarMissaoSecundaria(id, filtro) {
  const painel = globalThis.document?.querySelector('#modal-exp');
  const titulo = painel?.querySelector('#mis-par-titulo');
  const destino = titulo?.dataset.misParTitulo === id ? titulo
    : [...(painel?.querySelectorAll('[data-mis-filtro]') || [])].find(botao => botao.dataset.misFiltro === filtro);
  destino?.scrollIntoView({ block: 'nearest' });
  destino?.focus({ preventScroll: true });
}

export function tratarCliqueMissoes(d, contexto) {
  const { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, setCapParalela, capParalela, getSave, st = {} } = contexto;
  if (d.misAbrir === 'diarias') {
    window.regiao1?.idleUI?.abrirDiarias?.();
    return true;
  }
  if (d.misAbrir === 'diario') {
    window.regiao1?.idleUI?.abrirDiario?.();
    return true;
  }
  if (d.misCap) {
    setCapParalela(Number(d.misCap));
    render(true);
    refocarSeletorMissoes('data-mis-cap', d.misCap);
    return true;
  }
  if (d.misFiltro) {
    st.filtro = d.misFiltro;
    st.selId = null;
    render();
    refocarSeletorMissoes('data-mis-filtro', d.misFiltro);
    return true;
  }
  if (d.misParSel) {
    const corpo = document.querySelector('#modal-exp #exp-corpo');
    const lista = document.querySelector('#modal-exp .mis-par-lista');
    const topoCorpo = corpo?.scrollTop;
    const topoLista = lista?.scrollTop;
    st.selId = d.misParSel;
    render();
    const novoCorpo = document.querySelector('#modal-exp #exp-corpo');
    const nova = document.querySelector('#modal-exp .mis-par-lista');
    if (novoCorpo && topoCorpo != null) novoCorpo.scrollTop = topoCorpo;
    if (nova && topoLista != null) nova.scrollTop = topoLista;
    [...(nova?.querySelectorAll('[data-mis-par-sel]') || [])]
      .find((botao) => botao.dataset.misParSel === d.misParSel)?.focus({ preventScroll: true });
    return true;
  }
  if (d.misColetar) {
    const r = coletarMarco(save, d.misColetar);
    if (r.ok) {
      salvar();
      const detalhes = textoPremioMarco(r.premio);
      mostrarToast(`🎁 Marco coletado: ${r.marco.titulo}${detalhes ? ` · ${detalhes}` : ''}`);
      const documento = globalThis.document;
      const focado = documento?.activeElement;
      const cartao = focado?.dataset?.misColetar === d.misColetar ? focado.closest('[data-mis-marco-chave]') : null;
      const chave = cartao?.dataset.misMarcoChave;
      const posicao = cartao?.getBoundingClientRect().top;
      render();
      if (chave) {
        const atual = [...documento.querySelectorAll('#modal-exp [data-mis-marco-chave]')]
          .find(el => el.dataset.misMarcoChave === chave);
        if (atual) {
          // O card pode mudar de ordem após a coleta, e o marco de invocações
          // já mostra a próxima meta. Mantém a referência na mesma posição visível.
          const corpo = atual.closest('#exp-corpo');
          if (corpo) corpo.scrollTop += atual.getBoundingClientRect().top - posicao;
          atual.focus({ preventScroll: true });
          atual.addEventListener('keydown', (evento) => {
            if (evento.key !== 'Tab' || evento.shiftKey || evento.altKey || evento.ctrlKey || evento.metaKey) return;
            const acoes = [...(atual.closest('.mis-marcos')?.querySelectorAll('button:not([disabled])') || [])];
            if (acoes.some(acao => atual.compareDocumentPosition(acao) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
            // Sem outra ação abaixo, Tab volta ao cabeçalho do painel,
            // em vez de perder o foco no documento por trás do modal.
            if (acoes.length) {
              evento.preventDefault();
              acoes[0].focus();
            }
          });
        }
      }
    }
    else mostrarToast(r.motivo || 'Não disponível.');
    return true;
  }
  if (d.misColetarTudo) {
    const prontos = listarMarcos(save).filter((x) => x.pronto);
    if (globalThis.document?.querySelector('#cm-bau-recibo[open]')) return true;
    const resultados = prontos.map(m => ({ ...coletarMarco(save, m.id), titulo: m.titulo }));
    const coletados = resultados.filter(r => r.ok);
    if (!coletados.length) { mostrarToast('Nenhum prêmio pronto para coletar.'); return true; }
    salvar();
    render();
    const falhas = resultados.flatMap(r => !r.ok ? [{ titulo: r.titulo, motivo: r.motivo || 'Não coletado.' }]
      : r.marco.premio?.reliquia && !r.premio.reliquia ? [{ titulo: r.titulo, motivo: 'Relíquia não entregue.' }] : []);
    (contexto.mostrarReciboMarcos || mostrarReciboMarcos)({
      titulo: coletados.length === 1 ? '1 marco coletado' : `${coletados.length} marcos coletados`,
      itens: itensDoReciboMarcos(coletados),
      falhas,
    });
    return true;
  }
  if (d.misResgatarReliquiaMare) {
    const r = resgatarReliquiaMareNasRedes(save);
    if (r.ok) { salvar(); mostrarToast('Relíquia de Maré nas Redes recebida.'); render(); }
    else mostrarToast(r.motivo);
    return true;
  }
  if (d.misGuiaSecundariasOk) {
    if (save.idle?.campanhaMini?.tutorialSecundariasPendente) {
      save.idle.campanhaMini.tutorialSecundariasPendente = false;
      salvar(); render(true);
      refocarSeletorMissoes('data-mis-filtro', 'disponiveis');
    }
    return true;
  }
  if (d.misParResgatar) {
    const r = resgatarPremioParalela(save, d.misParResgatar);
    if (!r.ok) { mostrarToast(r.motivo || 'Prêmio indisponível.'); return true; }
    salvar();
    const recebido = r.premios.reliquiaPendente
      ? 'Prêmio recebido. Libere espaço na bolsa e resgate a relíquia guardada aqui.'
      : '🎁 Prêmio da missão secundária recebido!';
    const extras = [
      r.premios.tituloPerfil && `Título: ${r.premios.tituloPerfil}`,
      r.premios.enfeiteLiberado?.nome && `Enfeite do Refúgio: ${r.premios.enfeiteLiberado.nome}`,
    ].filter(Boolean);
    mostrarToast([recebido, ...extras].join(' · '), extras.length ? 5000 : undefined);
    render();
    refocarMissaoSecundaria(d.misParResgatar, st.filtro || 'todas');
    return true;
  }
  if (d.misParLutar) {
    if (batalhaBloqueando?.()) { mostrarToast('Já existe uma batalha em andamento.'); return true; }
    const lista = listarParalelasCapitulo(save, capParalela);
    const p = lista.find((x) => x.id === d.misParLutar);
    const etapa = p?.etapaAtual;
    if (!batalhaParalelaDisponivel(p)) return true;
    let liquidada = false;
    const aliados = aliadosDoSave();
    const capPad = String(p.capitulo).padStart(2, '0');
    tela.abrir({
      titulo: `Missão · ${p.titulo}`,
      sub: etapa.texto || 'Batalha de missão secundária',
      arena: p.capitulo === 1 ? 'assets/confusion/interface/feedback-rodada/cenario-missao-capitulo1.png' : `assets/confusion/interface/estrategia/reinos/${capPad}/arena-chefe.webp`,
      missaoSecundaria: true,
      previaHudMini302: true,
      aliados,
      inimigos: inimigosBatalhaParalela(p, etapa),
      ritmo: 420,
      regiao: p.capitulo,
      save,
      resultadoDireto: true,
      autoContinuar: (b) => Boolean(b.fim) && !globalThis.document?.hidden && !tela.minimizada?.(),
      onFim: (vitoria, _f, _m, resumo) => {
        if (liquidada || (getSave && getSave() !== save)) return;
        liquidada = true;
        const antesXp = capturarXpDaBatalha(save, aliados);
        const fuga = resumo?.motivoFim === 'fuga';
        const venceu = vitoria === true && !fuga;
        const r = venceu ? concluirBatalhaParalela(save, p.id, etapa.id, resumo || { venceu: true }) : null;
        const xpParticipantes = medirXpDaBatalha(save, antesXp);
        if (r?.ok) salvar();
        render();
        if (venceu && !r?.ok) { mostrarToast(r?.motivo || 'Não foi possível registrar esta etapa.'); return; }
        const proxima = proximaBatalhaParalela(save, p, etapa);
        const resultado = mostrarResultadoBatalha({
          origem: 'missao-secundaria',
          titulo: venceu ? `🏆 ${p.titulo}` : fuga ? 'Batalha abandonada' : 'Derrota na missão secundária',
          subtitulo: venceu
            ? `${p.titulo} · ${r.premioPronto ? 'Prêmio pronto para resgatar em Missões Secundárias.' : 'Etapa concluída.'}`
            : `${p.titulo} · Esta etapa continua disponível.`,
          venceu, motivo: resumo?.motivoFim, save, premios: r?.premios, estatisticas: estatisticasComArteMissao(resumo, aliados), estatisticasInimigos: resumo?.estatisticasInimigos, xpParticipantes,
          ocultarRecompensas: !venceu,
          rotuloVoltar: 'Voltar às Missões Secundárias',
          onVoltar: () => refocarMissaoSecundaria(p.id, st.filtro || 'todas'),
        });
        const rodape = resultado.querySelector('.rb-bts');
        if (!proxima || !rodape) return;
        // O botão comum de Próxima é vinculado à batalha automática da Mini.
        // Aqui a próxima luta exige sempre um clique explícito.
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.className = 'rb-btn pri';
        botao.dataset.misParProxima = '1';
        botao.textContent = 'Próxima missão secundária de batalha';
        botao.addEventListener('click', () => {
          if (getSave && getSave() !== save) return;
          if (batalhaBloqueando?.()) { mostrarToast('Já existe uma batalha em andamento.'); return; }
          const destino = proximaBatalhaParalela(save, p, etapa);
          if (!destino) {
            botao.disabled = true;
            mostrarToast('Nenhuma outra batalha secundária disponível no momento.');
            return;
          }
          botao.disabled = true;
          fecharResultadoBatalha();
          if (destino.capitulo !== capParalela) setCapParalela?.(destino.capitulo);
          st.selId = destino.id;
          tratarCliqueMissoes({ misParLutar: destino.id }, { ...contexto, capParalela: destino.capitulo });
        });
        rodape.prepend(botao);
      },
    });
    return true;
  }
  return false;
}
