import { capturarXpDaBatalha, medirXpDaBatalha } from './regiao1-resultado-xp.js';
import { setaTutorial } from './regiao1-tutoriais-modos.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';
import { CAMPANHA_PRINCIPAL_ATIVA } from './regiao1-acesso-campanha.js';
// Interface de Missões (Marcos por categoria + Paralelas dos 12 capítulos + atalhos para Diárias/Temporada e Diário R1)
import {
  listarMarcos,
  coletarMarco,
  temPremioMissaoPendente,
  listarParalelasCapitulo,
  iniciarParalela,
  avancarEtapaParalela,
  resgatarReliquiaMareNasRedes,
  MISSOES_CAMPANHA_NPC_CATALOGO,
} from './regiao1-missoes-regras.js';
import { validarContatoInteracao } from './regiao1-estado.js';
import { CAPITULOS_CAMPANHA_MINI } from './regiao1-campanha-mini-regras.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const ROTULO_CAT = {
  campanha: '🗺️ Campanha',
  torres: '🗼 Torres',
  calaboucos: '🏰 Calabouços',
  colecao: '✨ Coleção & Evolução',
  reliquias: '💎 Relíquias',
  geral: '🏆 Geral',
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
  if (pr.essencia) p.push(`💠 Essência ×${pr.essencia.qtd}`);
  if (pr.moedasCalabouco) p.push(`Moedas de Calabouço ×${pr.moedasCalabouco}`);
  if (pr.reliquia) p.push(`🏺 Relíquia ${pr.reliquia.raridade || ''}`);
  if (pr.fragmentoEscolha) p.push(`⚔️ Escolha Arma Única ×${pr.fragmentoEscolha}`);
  return p.join(' · ');
}

function renderMarcos(save) {
  const todos = listarMarcos(save);
  const prontos = todos.filter((m) => m.pronto);
  const feitos = todos.filter((m) => m.coletado).length;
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
      <div>${feitos} de ${todos.length} resgatados · ${prontos.length} disponíveis</div>
      <progress max="${todos.length || 1}" value="${feitos}" aria-label="Marcos resgatados"></progress>
      </div><div class="mis-acoes"><button type="button" class="btn-sec" data-mis-abrir="diarias">Diárias &amp; Temporada</button>
      ${CAMPANHA_PRINCIPAL_ATIVA ? '<button type="button" class="btn-sec" data-mis-abrir="diario">Diário Região 1</button>' : ''}
      <button type="button" class="btn-pri" data-mis-coletar-tudo="1" ${prontos.length ? '' : 'disabled'}>Coletar tudo (${prontos.length})</button></div></header>
    <div class="mis-proximo"><small>${prontos.length ? 'PRONTO PARA RESGATAR' : 'PRÓXIMO OBJETIVO'}</small>
      <strong>${proximo ? esc(proximo.titulo) : 'Todos os marcos foram resgatados'}</strong>
      ${proximo ? `<span>${proximo.atual}/${proximo.meta} · ${esc(textoPremioMarco(proximo.premio))}</span>` : ''}</div>
    ${[...grupos].map(([cat, itens]) => `<section class="mis-categoria"><h4>${esc(ROTULO_CAT[cat] || cat)}</h4><div class="mis-grade-marcos">
      ${[...itens].sort((a, b) => rank(a) - rank(b)).map((m) => {
        const estado = m.coletado ? 'coletado' : m.pronto ? 'pronto' : m.atual > 0 ? 'andamento' : 'novo';
        const rotulo = { coletado: 'Resgatado', pronto: 'Disponível', andamento: 'Em andamento', novo: 'Não iniciado' }[estado];
        return `<article class="mis-marco" data-estado="${estado}">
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
  const statusDe = (p) => (p.concluida ? 'concluidas' : !p.desbloqueada ? 'bloqueadas' : p.estado === 'disponivel' ? 'disponiveis' : 'andamento');
  const disponiveis = listaTotal.filter((p) => statusDe(p) === 'disponiveis');
  const guiaSecundarias = save.idle?.campanhaMini?.tutorialSecundariasPendente === true;
  const lista = filtro === 'todas' ? listaTotal : listaTotal.filter((p) => statusDe(p) === filtro);
  const sel = lista.find((p) => p.id === st.selId) || lista[0] || null;

  const filtrosHtml = [
    ['todas', `Todas (${listaTotal.length})`],
    ['disponiveis', `Disponíveis (${disponiveis.length})`],
    ['andamento', `Em andamento (${listaTotal.filter((p) => statusDe(p) === 'andamento').length})`],
    ['concluidas', `Concluídas (${concluidasCap})`],
    ['bloqueadas', `Bloqueadas (${listaTotal.filter((p) => statusDe(p) === 'bloqueadas').length})`],
  ].map(([k, rot]) => `<button class="${filtro === k ? 'btn-pri' : 'btn-sec'}" data-mis-filtro="${k}" aria-pressed="${filtro === k}" ${guiaSecundarias && filtro !== 'disponiveis' && k === 'disponiveis' ? setaTutorial() : ''}>${esc(rot)}</button>`).join('');

  const statusRotulo = { concluidas: 'Concluída', bloqueadas: 'Bloqueada', disponiveis: 'Disponível', andamento: 'Em andamento' };
  const rotuloDe = (p) => p.reliquiaPendente ? 'Relíquia a resgatar' : statusRotulo[statusDe(p)];
  const acaoDe = (p) => (p.concluida
    ? (p.reliquiaPendente
      ? '<button class="btn-pri" type="button" data-mis-resgatar-reliquia-mare="1">Resgatar relíquia</button>'
      : '<span class="tag" style="color:#86efac">✓ Concluída</span>')
    : !p.desbloqueada
      ? `<span class="mut" style="font-size:11px">🔒 Vença a fase ${esc(p.faseRequisitoId)}</span>`
      : p.estado === 'disponivel'
        ? `<button class="btn-pri" data-mis-par-iniciar="${esc(p.id)}">▶ Iniciar</button>`
        : p.etapaAtual?.tipo === 'batalha'
          ? `<button class="btn-pri" data-mis-par-lutar="${esc(p.id)}">⚔️ Lutar etapa</button>`
          : p.etapaAtual?.tipo === 'acao'
            ? `<button type="button" class="btn-pri" data-mis-par-avancar="${esc(p.id)}" ${p.acaoPronta === true ? '' : 'disabled'}>Validar objetivo</button>`
            : `<button type="button" class="btn-pri" data-mis-par-avancar="${esc(p.id)}">Conversar</button>`);

  const itensLista = lista.map((p) => {
    const ativo = sel?.id === p.id;
    return `<button type="button" class="mis-par-item" data-mis-par-sel="${esc(p.id)}" aria-pressed="${ativo}">
      <strong>${esc(p.titulo)}</strong>
      <small data-estado="${statusDe(p)}">${rotuloDe(p)}${!p.concluida && p.desbloqueada ? ` · Etapa ${(p.etapaIdx || 0) + 1}/${p.etapas?.length || 1}` : ''}</small>
    </button>`;
  }).join('');

  const detalheHtml = sel ? `<article class="mis-par-detalhe" aria-labelledby="mis-par-titulo">
    <div class="mis-selo" data-estado="${statusDe(sel)}">${rotuloDe(sel)}</div>
    <h4 id="mis-par-titulo">${esc(sel.titulo)}</h4>
    <progress aria-label="Etapas concluídas" value="${sel.concluida ? (sel.etapas?.length || 1) : sel.etapaIdx || 0}" max="${sel.etapas?.length || 1}"></progress>
    ${sel.npc ? `<div class="sub" style="margin-bottom:4px">NPC: <b>${esc(sel.npc)}</b></div>` : ''}
    <div style="font-size:12px;margin-bottom:6px">${sel.concluida
      ? '<span class="ok">✓ Missão concluída neste capítulo.</span>'
      : sel.etapaAtual
        ? `<b>Etapa ${sel.etapaIdx + 1}/${sel.etapas.length}:</b> ${esc(sel.etapaAtual.texto || sel.descricao || 'Conclua o objetivo desta etapa.')}`
        : esc(sel.descricao || 'Conclua as etapas para receber as recompensas.')}</div>
    ${sel.etapaAtual?.tipo === 'acao' && !sel.concluida && sel.desbloqueada ? `
      <div class="mis-objetivo" role="status"><b>Progresso do objetivo: ${sel.progressoAcao ?? 0}/${sel.metaAcao ?? sel.etapaAtual?.qtd ?? 1}</b>
      <progress aria-label="Progresso do objetivo" value="${sel.progressoAcao ?? 0}" max="${sel.metaAcao ?? 1}"></progress>
      <small>${sel.acaoPronta ? 'Objetivo atingido.' : 'Faça a ação indicada para avançar.'}${sel.acaoHistoricoLegado ? ' Esta missão em andamento mantém seu progresso anterior.' : ''}</small></div>` : ''}
    ${!sel.desbloqueada ? `<div class="ruim" style="font-size:11.5px;margin-bottom:6px">🔒 Requisito: vença a fase ${esc(sel.faseRequisitoId)} na Campanha Mini.</div>` : ''}
    <div style="font-size:11.5px;color:#fde68a;margin-bottom:8px">Recompensa ao concluir: 💎 ${sel.recompensa?.diamantes || 0}${sel.recompensa?.ouro ? ` · 🪙 ${sel.recompensa.ouro}` : ''}${sel.recompensa?.reliquiaRaridade ? ` · 🏺 Relíquia ${esc(sel.recompensa.reliquiaRaridade)}` : ''}${sel.recompensa?.tituloPerfil ? ` · 🏷️ ${esc(sel.recompensa.tituloPerfil)}` : ''}</div>
    ${sel.reliquiaPendente ? '<p role="status">Relíquia guardada. Libere uma vaga na bolsa de relíquias e resgate aqui. Não é preciso lutar de novo.</p>' : ''}
    <div class="ln">${acaoDe(sel)}${sel.estado === 'ativa' && sel.etapaAtual?.tipoAcao === 'fortalecer_reliquia' && !sel.acaoPronta
      ? '<button type="button" class="btn-sec" data-desc-ir="reliquias">Abrir Relíquias para fortalecer</button>' : ''}</div>
  </article>` : '<article class="mis-par-detalhe"><p>Nenhuma missão secundária corresponde ao filtro selecionado.</p></article>';

  const npcsHtml = `<details class="mis-par-npcs">
    <summary>Missões de NPC da Campanha (${MISSOES_CAMPANHA_NPC_CATALOGO.length})</summary>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${MISSOES_CAMPANHA_NPC_CATALOGO.slice(0, 6).map((n) => `<span class="tag">${esc(n.npc || n.titulo)} · ${esc(n.tipoAcao || n.acao || 'contato')}</span>`).join('')}</div>
  </details>`;

  return `<section class="mis-trilha mis-paralelas">
    <header class="mis-cabecalho"><div><small>ATIVIDADES DO CAPÍTULO</small><h3>Missões Secundárias · Capítulo ${capParalela}</h3>
      <span>${concluidasCap} de ${listaTotal.length} concluídas</span>
      <progress aria-label="Missões do capítulo concluídas" value="${concluidasCap}" max="${listaTotal.length || 1}"></progress></div>
      <div class="mis-par-navegacao">
        <div class="mis-acoes" role="group" aria-label="Capítulos">${seletores}</div>
        <div class="mis-acoes" role="group" aria-label="Estado da missão">${filtrosHtml}</div>
        ${guiaSecundarias ? '<p role="note">Vencer fases da Campanha Mini libera novas missões secundárias. Abra Disponíveis e toque em Aceitar todas.</p>' : ''}
        ${filtro === 'disponiveis' ? `<div class="mis-acoes" role="group" aria-label="Aceitar missões"><button type="button" class="btn-pri" data-mis-par-aceitar-todas="1" ${disponiveis.length ? (guiaSecundarias ? setaTutorial() : '') : 'disabled'}>Aceitar todas</button><small>${disponiveis.length} disponíveis neste capítulo</small>${guiaSecundarias && !disponiveis.length ? '<button type="button" class="btn-sec" data-mis-guia-secundarias-ok="1">Entendi</button>' : ''}</div>` : ''}
      </div></header>
    <div class="mis-par-grid"><div class="mis-par-lista" aria-label="Missões do capítulo">${itensLista || '<p>Sem missões neste filtro.</p>'}</div>
      ${detalheHtml}</div>${npcsHtml}</section>`;
}

export function tratarCliqueMissoes(d, { save, salvar, mostrarToast, render, tela, batalhaBloqueando, aliadosDoSave, setCapParalela, capParalela, st = {} }) {
  if (d.misAbrir === 'diarias') {
    window.regiao1?.idleUI?.abrirTemporada?.();
    return true;
  }
  if (d.misAbrir === 'diario') {
    window.regiao1?.idleUI?.abrirDiario?.();
    return true;
  }
  if (d.misCap) {
    setCapParalela(Number(d.misCap));
    render(true);
    return true;
  }
  if (d.misFiltro) {
    st.filtro = d.misFiltro;
    st.selId = null;
    render();
    return true;
  }
  if (d.misParSel) {
    const lista = document.querySelector('#modal-exp .mis-par-lista');
    const topo = lista?.scrollTop;
    st.selId = d.misParSel;
    render(true);
    const nova = document.querySelector('#modal-exp .mis-par-lista');
    if (nova && topo != null) nova.scrollTop = topo;
    [...(nova?.querySelectorAll('[data-mis-par-sel]') || [])]
      .find((botao) => botao.dataset.misParSel === d.misParSel)?.focus({ preventScroll: true });
    return true;
  }
  if (d.misColetar) {
    const r = coletarMarco(save, d.misColetar);
    if (r.ok) { salvar(); mostrarToast(`🎁 Marco coletado: ${r.marco.titulo}`); render(); }
    else mostrarToast(r.motivo || 'Não disponível.');
    return true;
  }
  if (d.misColetarTudo) {
    const prontos = listarMarcos(save).filter((x) => x.pronto);
    let qtd = 0;
    for (const m of prontos) {
      if (coletarMarco(save, m.id).ok) qtd++;
    }
    if (qtd > 0) { salvar(); mostrarToast(`🎁 ${qtd} marco(s) coletado(s)!`); render(); }
    else mostrarToast('Nenhum prêmio pronto para coletar.');
    return true;
  }
  if (d.misResgatarReliquiaMare) {
    const r = resgatarReliquiaMareNasRedes(save);
    if (r.ok) { salvar(); mostrarToast('Relíquia de Maré nas Redes recebida.'); render(); }
    else mostrarToast(r.motivo);
    return true;
  }
  if (d.misParAceitarTodas) {
    if (st.filtro !== 'disponiveis') return true;
    const topo = document.querySelector('#modal-exp .mis-par-lista')?.scrollTop ?? 0;
    let qtd = 0;
    for (const p of listarParalelasCapitulo(save, capParalela)) {
      if (p.desbloqueada && !p.concluida && p.estado === 'disponivel' && iniciarParalela(save, p.id).ok) qtd++;
    }
    if (!qtd) { mostrarToast('Nenhuma missão disponível neste capítulo.'); return true; }
    if (save.idle?.campanhaMini?.tutorialSecundariasPendente) save.idle.campanhaMini.tutorialSecundariasPendente = false;
    salvar();
    render(true);
    const nova = document.querySelector('#modal-exp .mis-par-lista');
    if (nova) nova.scrollTop = topo;
    document.querySelector('#modal-exp [data-mis-filtro="disponiveis"]')?.focus({ preventScroll: true });
    mostrarToast(qtd === 1 ? 'Missão secundária aceita.' : `${qtd} missões secundárias aceitas.`);
    return true;
  }
  if (d.misGuiaSecundariasOk) {
    if (save.idle?.campanhaMini?.tutorialSecundariasPendente) {
      save.idle.campanhaMini.tutorialSecundariasPendente = false;
      salvar(); render(true);
    }
    return true;
  }
  if (d.misParIniciar) {
    const r = iniciarParalela(save, d.misParIniciar);
    if (r.ok) { salvar(); mostrarToast(`Missão iniciada: ${r.missao.titulo}`); render(); }
    else mostrarToast(r.motivo || 'Bloqueada.');
    return true;
  }
  if (d.misParAvancar) {
    if (d.distanciaPx != null && !validarContatoInteracao({ distanciaPx: Number(d.distanciaPx) })) {
      mostrarToast('Aproxime-se do NPC/objeto para interagir.');
      return true;
    }
    const r = avancarEtapaParalela(save, d.misParAvancar);
    if (r.ok) {
      salvar();
      mostrarToast(r.concluida ? '🏆 Missão secundária concluída!' : '✓ Etapa concluída!');
      render();
    } else mostrarToast(r.motivo || 'Não foi possível avançar.');
    return true;
  }
  if (d.misParLutar) {
    if (batalhaBloqueando?.()) { mostrarToast('Já existe uma batalha em andamento.'); return true; }
    const lista = listarParalelasCapitulo(save, capParalela);
    const p = lista.find((x) => x.id === d.misParLutar);
    const etapa = p?.etapaAtual;
    if (p?.estado !== 'ativa' || !p.desbloqueada || etapa?.tipo !== 'batalha') return true;
    let liquidada = false;
    const aliados = aliadosDoSave();
    const capPad = String(p.capitulo).padStart(2, '0');
    tela.abrir({
      titulo: `Missão · ${p.titulo}`,
      sub: etapa.texto || 'Batalha de missão secundária',
      arena: p.capitulo === 1 ? 'assets/confusion/interface/feedback-rodada/cenario-missao-capitulo1.png' : `assets/confusion/interface/estrategia/reinos/${capPad}/arena-chefe.webp`,
      aliados,
      inimigos: etapa.inimigos || [['Brumacervo', Math.max(5, p.capitulo * 12), p.recompensa?.reliquiaElemento || 'planta', {}]],
      ritmo: 420,
      regiao: p.capitulo,
      save,
      resultadoDireto: true,
      autoContinuar: (b) => Boolean(b.fim) && !globalThis.document?.hidden && !tela.minimizada?.(),
      onFim: (venceu, _f, _m, resumo) => {
        if (liquidada) return;
        liquidada = true;
        const antesXp = capturarXpDaBatalha(save, aliados);
        const r = venceu ? avancarEtapaParalela(save, p.id, resumo || { venceu: true }, { etapaEsperada: etapa.id }) : null;
        const xpParticipantes = medirXpDaBatalha(save, antesXp);
        if (r?.ok) salvar();
        render();
        if (venceu && !r?.ok) { mostrarToast(r?.motivo || 'Não foi possível registrar esta etapa.'); return; }
        const pr = r?.premios;
        const premios = pr ? {
          ouro: pr.ouro, diamantes: pr.diamantes,
          reliquias: pr.reliquia ? [pr.reliquia] : [],
          extras: [
            pr.tituloPerfil ? `Título: ${pr.tituloPerfil}` : '',
            pr.enfeiteLiberado?.nome ? `Enfeite: ${pr.enfeiteLiberado.nome}` : '',
          ].filter(Boolean),
        } : {};
        mostrarResultadoBatalha({
          origem: 'missao-secundaria',
          titulo: venceu ? `🏆 ${p.titulo}` : 'Derrota na missão secundária',
          subtitulo: venceu
            ? `${p.titulo} · ${r.concluida ? 'Missão concluída' : 'Batalha vencida. Prêmios ao concluir todas as etapas.'}`
            : `${p.titulo} · Esta etapa continua disponível.`,
          destaqueBanner: pr?.reliquiaPendente
            ? 'Bolsa cheia. Resgate a relíquia em Missões Secundárias após liberar espaço.'
            : null,
          venceu, save, premios, estatisticas: resumo?.estatisticas, xpParticipantes,
          ocultarRecompensas: !pr,
          rotuloVoltar: 'Voltar às Missões Secundárias',
        });
      },
    });
    return true;
  }
  return false;
}
