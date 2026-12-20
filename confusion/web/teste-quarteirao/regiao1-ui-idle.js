import { destinoTabMochila, instalarFocoMochila } from './regiao1-mochila-foco.js';
import { AVATAR_PADRAO, animacaoAtivaPerfil, montarAnimacaoPerfil, retratoTemAlfa, observarIconesPerfil, imagemAtivaPerfil, srcIconePerfil, temFotoAprovada, usaFotoAprovada } from './regiao1-perfil-retrato.js';
import { itensExclusivosChefeMochila } from './regiao1-mochila-chefes.js';
import { acaoOvoSelecionadoMochila, contextoRevelacaoOvoMochila, indiceOvoSelecionadoMochila } from './regiao1-mochila-ovo-fila.js';
import { itensFazendaOficinaMochila } from './regiao1-mochila-estoque-fab.js';
import { pref as preferenciasFx } from './regiao1-sfx.js';
import { abrirVisitaFazenda } from './regiao1-fazenda-visita.js';
import { temSessaoHuntSalva } from './regiao1-idle-hunts-continuacao.js';
import { garantirEstiloOvos, renderIconeOvo, visualOvo } from './regiao1-ovo-ui.js';
import { ehOvoBrilhanteCombate, tierDoOvo } from './regiao1-ovos-regras.js';
import { incubarOvo, incubarOvosComuns, chocarTodos, chocarProntos as chocarProntosIncubadora, estadoIncubadora, comprarVagaIncubadora, ovoChocaNaHora } from './regiao1-incubadora-regras.js';
import { criarTravaAcaoRepetida } from './regiao1-criacao-regras.js';
import { apresentacaoElemento } from './regiao1-icone-elemento.js';
import { montarCodex } from './regiao1-codex-ui.js';
import { setaTutorial } from './regiao1-tutoriais-modos.js';
import { CAMPANHA_PRINCIPAL_ATIVA } from './regiao1-acesso-campanha.js';
import { TEXTO_MATERIAIS_PATRULHA } from './regiao1-exp-dados.js';
// Controlador de UI Idle para Confusion Waves: Double Perspective (Região 1).
// Gerencia: HUD compacto, Minimapa circular, Menu único, Atlas de Caça, Config Auto-Caça,
// Codex Onírico, Mochila & Status Explicáveis, Temporada/Passe/Login/Diárias, Vote & Ganhe,
// Economia de Energia, Recompensa Offline, Dano Flutuante, Buffs, Mini-Log, PWA e Tutorial guiado.

import { MAPAS, ORDEM_MAPAS } from './regiao1-mapas.js';
import { MONSTROS_SELVAGENS, MONSTROS_SELVAGENS_R2, ENTIDADES_BOSS } from './regiao1-entidades.js';
import { QUESTS_DEFINICOES } from './regiao1-estado.js';
import { regiaoDesbloqueada } from './regiao1-regioes-regras.js';
import { confirmarGastoDiamantes } from './regiao1-confirmar-diamantes.js';
import { comprarPassePremium, edicaoDe, PASSE_CFG, premioNivel } from './regiao1-passe-regras.js';
import {
  listarMoldurasPerfil,
  listarIconesPerfil,
  equiparMolduraPerfil,
  equiparIconePerfil,
  sincronizarDesbloqueiosPerfil,
  perfilDomadorDe,
} from './regiao1-perfil-regras.js';
import { aplicarFundoTelaSobDemanda } from './regiao1-perf-mobile.js?v=auditoria-20261206';
import { sincronizarSaldosENiveisHud } from './regiao1-recursos-hud.js';
import { criarTelaIdleTempoReal } from './regiao1-idle-tempo-real-tela.mjs';
import { PASSO_MS, COOLDOWNS } from './regiao1-tempo-real-ia.mjs';
import { obterAreaFarm } from './regiao1-tempo-real-areas.mjs';
import {
  I18N,
  ATRIBUTOS_DOMADOR,
  PASS_LEVELS,
  garantirEstadoIdle,
  criarLoopIdleTempoReal,
  avancarLoopIdleTempoReal,
  bonusCodex,
  calcularStatusDetalhado,
  distribuirAtributoDomador,
  resetarAtributosDomador,
  avaliarRiscoArea,
  calcularGanhoOffline,
  aplicarGanhoOffline,
  liquidarPeriodoIdle,
  ouroTotalGanhoOffline,
  resgatarDiaria,
  infoReputacaoDiaria, resgatarMarcoDiario,
  resgatarLoginDiario,
  resgatarTudoPasse,
  comprarNivelPasse,
  infoPasse,
  trilhaPasse,
  infoLogin7Dias,
  registrarVotoPortal,
  PRECOS_LOJA_VOTO,
  tempoRestanteVoto,
  resgatarLojaVoto,
  registrarLogIdle,
  resolverAbateAuto,
} from './regiao1-idle.js';
import {
  CAPITULOS_CAMPANHA_MINI,
  gerarOndaEndlessMini,
  poolOniricosCapituloMini,
  elementosDoCapituloMini,
  formasDoCapituloMini,
  caminhoPanoramaCapitulo,
  saldoTicketsRapidaMini,
} from './regiao1-campanha-mini-regras.js';
import { estoqueDaFab, membrosFormacao, saldoTicketsBanner } from './regiao1-exp-regras.js';
import { arteDoIndividuo } from './regiao1-halloween-dados.js';
import { eventoAtivo } from './regiao1-halloween-regras.js';
import { prepararEquipeDaMini } from './regiao1-campanha-mini-equipe.js';
import { mostrarResultadoBatalha } from './regiao1-resultado-ui.js';
import { capturarXpDaBatalha, medirXpDaBatalha } from './regiao1-resultado-xp.js';
import { fragmentosSonhoDe } from './regiao1-regras-sonho.js';
import { guiaFragmentoMochila } from './regiao1-mochila-fragmentos-guia.js';
import { renderFusao, tratarCliqueFusao } from './regiao1-torre-estrelas-ui.js';
import { NOME_ELEMENTO } from '../core.js';
import { CHEFES_REVANCHE_CATALOGO, saldoFragmentosChefe } from './regiao1-revanche-regras.js';
import { revelarOvo, mostrarRecompensas } from './regiao1-revelacao.js';
import { ARTE_DA_ESPECIE } from '../species.js';
import { POCOES, rotuloXpPocaoOnirico } from './regiao1-progressao.js';

// O acumulador é só apresentação: os prêmios continuam sendo liquidados pelas regras de Idle.
export function acumularAvisoAfk(anterior, res) {
  if (!res || res.jaPago) return anterior;
  const aviso = anterior || { ouro: 0, abates: 0, brilhantes: 0, niveis: new Map() };
  aviso.ouro += res.gold + 4 * (res.colheitaFazenda || 0);
  aviso.abates += res.abates;
  aviso.brilhantes += res.shinies || 0;
  aviso.xpDomador = (aviso.xpDomador || 0) + Math.max(0, Number(res.xp) || 0);
  aviso.xpOniricosTotal = (aviso.xpOniricosTotal || 0) +
    Math.max(0, Number(res.xpOniricos) || 0) * (res.oniricosXp?.length || 0);
  for (const [tipo, total] of [
    ['ovos', res.ovos], ['doces', res.doces], ['fragmentos', res.fragmentosSonho?.totalDropado],
    ['xpPasse', res.xpPasseGanho],
  ]) aviso[tipo] = (aviso[tipo] || 0) + Math.max(0, Number(total) || 0);
  for (const up of res.oniricosXp || []) {
    if (!up.uid || up.subiu <= 0) continue;
    const primeiro = aviso.niveis.get(up.uid);
    aviso.niveis.set(up.uid, { ...up, antes: primeiro?.antes ?? up.antes });
  }
  return aviso;
}
function textoPremiosAfk(aviso) {
  return [
    [aviso?.ovos, 'ovos'], [aviso?.doces, 'doces'],
    [aviso?.fragmentos, 'Fragmentos de Sonho'], [aviso?.xpPasse, 'XP Passe'],
  ].filter(([qtd]) => qtd > 0).map(([qtd, nome]) => ` · +${qtd.toLocaleString('pt-BR')} ${nome}`).join('');
}
export function textoAvisoAfk(aviso, origem = 'Segundo plano') {
  const ups = [...aviso.niveis.values()];
  const niveis = ups.slice(0, 2).map(up => `${up.especie} Nv.${up.antes}→${up.depois}`);
  if (ups.length > 2) niveis.push(`+${ups.length - 2} na equipe`);
  const xp = [
    [aviso.xpDomador, 'XP Domador'], [aviso.xpOniricosTotal, 'XP dos Oníricos (total)'],
  ].filter(([qtd]) => qtd > 0).map(([qtd, nome]) => ` · +${qtd.toLocaleString('pt-BR')} ${nome}`).join('');
  return `⏱️ ${origem}: +${aviso.ouro.toLocaleString('pt-BR')} ouro · ${aviso.abates} ${aviso.abates === 1 ? 'abate' : 'abates'}${niveis.length ? ` · ${niveis.join(' · ')}` : ''}${aviso.brilhantes ? ` · ✨ ${aviso.brilhantes}` : ''}${xp}${textoPremiosAfk(aviso)}`;
}

// Lote ganho offline (N47/N248/N290): fonte única de verdade dos guardas do
// ganho offline — antes cada função tinha o seu `if (temSessaoHuntSalva(...))`.
// Regras: (a) Endless aberta é dona do tempo (N248); (b) modal com ganho
// pendente é dono da janela (N290); (c) Hunt salva SÓ bloqueia se a batalha
// estiver de fato em andamento — salva-e-parada não apaga a janela (N47).
export function devePularGanhoOffline({ temSessaoHunt = false, huntEmAndamento = false, endlessAtivo = false, ganhoPendente = false } = {}) {
  if (endlessAtivo) return true;
  if (ganhoPendente) return true;
  if (temSessaoHunt && huntEmAndamento) return true;
  return false;
}

export function podeAbrirPilotoIdleAgua(urlIdle) {
  const emLabIdle = urlIdle.origin === 'https://dioh-cpu.github.io'
    && urlIdle.pathname === '/psyworld/confusion/web/teste-quarteirao/regiao1.html';
  const localIdle = ['localhost', '127.0.0.1', '[::1]'].includes(urlIdle.hostname)
    && ['http:', 'https:'].includes(urlIdle.protocol)
    && urlIdle.pathname === '/confusion/web/teste-quarteirao/regiao1.html';
  return (emLabIdle || localIdle)
    && new URLSearchParams(urlIdle.search).get('idleAguaPiloto') === '1';
}

const CAMINHOS_POCAO_XP = '../../../assets/confusion/interface/eventos/halloween/itens';
const escMochila = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Duplo clique em "+1 vaga" caía no botão recriado na mesma posição e
// comprava 2 vagas cobrando 2× (50 mil + 150 mil de ouro) num gesto só.
const travaVagaIncubadora = criarTravaAcaoRepetida();
// Duplo clique na Loja de Voto comprava 2× (o botão só desabilita se o
// saldo não cobre outra compra): 6 Vote Cash viravam 2 ovos num gesto só.
const travaLojaVoto = criarTravaAcaoRepetida();
const ICONE_ALVO_POCAO_XP = {
  onirico: '../../../assets/confusion/interface/descanso-v1/icones/equipe.png',
};

// Exibe o estoque legado de poções de Onírico sem criar um estoque de Domador.
export function itensPocoesXpParaMochila(pocoes = {}) {
  return Object.entries(POCOES).flatMap(([id, def]) => {
    const qtd = Math.max(0, Math.floor(Number(pocoes?.[id]) || 0));
    if (!qtd) return [];
    const porte = id.slice('pocao_xp_'.length);
    const ic = `${CAMINHOS_POCAO_XP}/pocao_xp_${porte}.webp`;
    return [
      {
        id,
        nome: `${def.nome} · Onírico`,
        cat: 'XP Onírico',
        qtd,
        alvo: 'onirico',
        ic,
        icAlvo: ICONE_ALVO_POCAO_XP.onirico,
        desc: `${def.nome} (${rotuloXpPocaoOnirico(def)}) para um Onírico. Não é uma poção do Domador principal.`,
      },
    ];
  });
}

// O recibo rápido mantém no máximo seis chips, inclusive o contador.
export function limitarChipsPremiosPasse(itens) {
  const limite = 6;
  if (itens.length <= limite) return itens;
  const visiveis = itens.slice(0, limite - 1);
  return [...visiveis, { nome: `+${itens.length - visiveis.length} recompensas` }];
}

export function rotuloPassePremium(agora = Date.now()) {
  return `Passe Premium ${edicaoDe(agora).tema.nome}`;
}

// infoPasse normaliza o passe recebido; passe uma cópia para cotar sem tocar no save.
export function cotacaoGastoPasse(save, tipo, agora = Date.now()) {
  if (!save?.idle || (tipo !== 'premium' && tipo !== 'nivel')) return null;
  const info = infoPasse({ idle: { passe: { ...save.idle.passe } } }, agora);
  const saldo = Number(save.recompensas?.diamantes ?? 0);
  if (!Number.isSafeInteger(saldo) || saldo < 0) return null;
  if (tipo === 'premium') {
    if (info.premium) return null;
    return { edicao: info.edicao, nivel: null, custo: info.precoPremium, saldo, item: rotuloPassePremium(agora) };
  }
  if (!info.proximo?.liberado) return null;
  return { edicao: info.edicao, nivel: info.proximo.nivel, custo: info.proximo.preco, saldo,
    item: `Nível ${info.proximo.nivel} do Passe ${info.tema}` };
}

export function conferirCotacaoPasse(inicial, atual) {
  return Boolean(inicial && atual && Number.isSafeInteger(inicial.custo) && inicial.custo > 0 &&
    atual.edicao === inicial.edicao && atual.nivel === inicial.nivel &&
    atual.custo === inicial.custo && atual.item === inicial.item && atual.saldo === inicial.saldo && atual.saldo >= atual.custo);
}

export function criarControladorIdleUI(ctx) {
  let promptPwa = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    promptPwa = e;
  });

  const $ = (id) => document.getElementById(id);
  const abrir = (id) => (ctx.abrirModal ? ctx.abrirModal(id) : $(id)?.classList.add('aberto'));
  const fechar = (id) => (ctx.fecharModal ? ctx.fecharModal(id) : $(id)?.classList.remove('aberto'));

  // ---- Dano & Drops flutuantes sobre o canvas ----
  const camadaFlut = $('camada-flutuantes');
  function spawnFlutuante(screenX, screenY, texto, cor = '#fde047', grande = false) {
    const idle = garantirEstadoIdle(ctx.getSave());
    if (!idle.config.mostrarDano || !camadaFlut) return;
    const el = document.createElement('div');
    el.className = 'flut-num' + (grande ? ' grande' : '');
    el.textContent = texto;
    el.style.left = `${screenX}px`;
    el.style.top = `${screenY}px`;
    el.style.color = cor;
    camadaFlut.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  // ---- Minimapa circular ----
  const miniCanvas = $('minimapa-canvas');
  const miniCtx = miniCanvas ? miniCanvas.getContext('2d') : null;
  function atualizarMinimapa(mapa, px, py, monstrosAtivos) {
    if (!miniCtx || !mapa) return;
    const w = miniCanvas.width, h = miniCanvas.height;
    miniCtx.clearRect(0, 0, w, h);
    miniCtx.fillStyle = '#0c1a30';
    miniCtx.fillRect(0, 0, w, h);

    // Saídas (amarelo)
    miniCtx.fillStyle = '#facc15';
    for (const sa of mapa.saidas) {
      const mx = ((sa.rect[0] + sa.rect[2]) / 2 / 1024) * w;
      const my = ((sa.rect[1] + sa.rect[3]) / 2 / 571) * h;
      miniCtx.beginPath();
      miniCtx.arc(mx, my, 3.2, 0, Math.PI * 2);
      miniCtx.fill();
    }
    // Marco de teleporte (azul/cinza)
    if (mapa.marco) {
      const ativo = Boolean(ctx.getSave().teleportes?.[mapa.marco.id]?.ativo);
      miniCtx.fillStyle = ativo ? '#38bdf8' : '#94a3b8';
      const mx = (mapa.marco.pos[0] / 1024) * w;
      const my = (mapa.marco.pos[1] / 571) * h;
      miniCtx.fillRect(mx - 3, my - 3, 6, 6);
    }
    // Monstros selvagens (vermelho suave)
    miniCtx.fillStyle = '#fb7185';
    for (const m of monstrosAtivos) {
      const mx = (m.px / 1024) * w;
      const my = (m.py / 571) * h;
      miniCtx.fillRect(mx - 1.5, my - 1.5, 3, 3);
    }
    // Jogador (branco + aura ciano)
    const jx = (px / 1024) * w;
    const jy = (py / 571) * h;
    miniCtx.fillStyle = '#38bdf8';
    miniCtx.beginPath();
    miniCtx.arc(jx, jy, 4.5, 0, Math.PI * 2);
    miniCtx.fill();
    miniCtx.fillStyle = '#fff';
    miniCtx.beginPath();
    miniCtx.arc(jx, jy, 2.3, 0, Math.PI * 2);
    miniCtx.fill();

    const coordEl = $('minimapa-coord');
    if (coordEl) coordEl.textContent = `${mapa.id} (${px}, ${py})`;
  }

  // ---- HUD Compacto, Idioma, Buffs e Mini-Log ----
  function atualizarHudIdle() {
    const save = ctx.getSave();
    const idle = garantirEstadoIdle(save);
    const t = I18N[idle.config.idioma] || I18N.pt;
    const st = calcularStatusDetalhado(save);

    // Escala HUD & HUD Clean
    document.documentElement.style.setProperty('--hud-scale', String((idle.config.hudEscala || 100) / 100));
    document.body.classList.toggle('hud-clean', Boolean(idle.config.hudClean));

    const elNome = $('jog-nome');
    if (elNome) {
      const tit = idle.perspectiva === 'heroi' ? 'Herói' : 'Azazel';
      elNome.textContent = `${tit} · Nv.${st.nivel}`;
    }
    const elHp = $('bar-hp-fill');
    const elHpTxt = $('bar-hp-txt');
    const hpAtual = st.hpAtual ?? Math.max(0, Math.min(st.hpMax, Number(idle.jogador.hp) || 0));
    const hpPct = st.hpMax > 0 ? hpAtual * 100 / st.hpMax : 0;
    if (elHp) elHp.style.width = `${hpPct}%`;
    if (elHpTxt) elHpTxt.textContent = `HP ${hpAtual}/${st.hpMax}`;

    const elSan = $('bar-san-fill');
    const elSanTxt = $('bar-san-txt');
    if (elSan) elSan.style.width = `${idle.jogador.sanidade}%`;
    if (elSanTxt) elSanTxt.textContent = `SAN ${idle.jogador.sanidade}`;

    const elXp = $('bar-xp-fill');
    if (elXp) elXp.style.width = `${st.xpPct}%`;

    const elBadgePts = $('badge-pts');
    if (elBadgePts) {
      elBadgePts.textContent = `+${st.pontosDisponiveis} pts`;
      elBadgePts.classList.toggle('visivel', st.pontosDisponiveis > 0);
    }

    const elRec = $('hud-recursos');
    if (elRec) { const vip = save.conta?.vipAte > Date.now() ? Math.ceil((save.conta.vipAte - Date.now()) / 86400000) : 0; elRec.textContent = `${save.recompensas.gold}g · ${save.recompensas.diamantes.toLocaleString('pt-BR')}💎${vip ? ` · 👑 VIP ${vip}d` : ''}`; }

    const btnAuto = $('btn-autocaca');
    if (btnAuto) {
      btnAuto.classList.toggle('ativo', Boolean(idle.autoCaca.ativo));
      btnAuto.textContent = idle.autoCaca.ativo ? `⚔️ ${t.autoOn}` : `⚔️ ${t.autoOff}`;
    }
    const btnMenu = $('btn-menu-geral');
    if (btnMenu) {
      const selo = btnMenu.querySelector('#menu-selo-mundo');
      btnMenu.textContent = st.pontosDisponiveis > 0 ? `☰ ${t.menu} •` : `☰ ${t.menu}`;
      if (selo) btnMenu.appendChild(selo);
    }
    const btnAtlas = $('btn-atlas-rapido');
    if (btnAtlas) btnAtlas.textContent = `🗺️ ${t.atlas}`;

    // A barra não deve anunciar bônus e raids do protótipo legado.
    const buffsEl = $('barra-buffs');
    if (buffsEl) buffsEl.replaceChildren();

    // Mini-log de Farm
    renderizarMiniLog();

    // Economia de Energia overlay
    const eco = $('overlay-economia');
    if (eco) {
      eco.classList.toggle('ativo', Boolean(idle.config.economiaEnergia));
      if (idle.config.economiaEnergia) {
        $('eco-mapa').textContent = `${ctx.getMapaAtual()?.id || 'C0'} · ${ctx.getMapaAtual()?.nome || ''}`;
        $('eco-status').textContent = `Nv.${st.nivel} · HP ${hpAtual}/${st.hpMax} · SAN ${idle.jogador.sanidade} · ${save.recompensas.gold}g · Abates: ${idle.jogador.abatesTotais}`;
      }
    }
  }

  let abaLogAtiva = 'farm';
  const logSessao = [];
  const logVistos = new Set();
  function sincronizarLogSessao(logs) {
    for (const l of (logs || [])) {
      const k = `${l.ts || ''}|${l.tipo || ''}|${l.texto || ''}`;
      if (!logVistos.has(k)) { logVistos.add(k); logSessao.push(l); }
    }
  }
  function renderizarMiniLog(seguir = false) {
    // O registro no save continua; o HUD legado não monta uma lista oculta.
    if (!CAMPANHA_PRINCIPAL_ATIVA) return;
    const corpo = $('minilog-corpo');
    if (!corpo) return;
    const scroll = corpo.scrollTop;
    const noFim = corpo.scrollHeight - corpo.clientHeight - scroll <= 8;
    const idle = garantirEstadoIdle(ctx.getSave());
    sincronizarLogSessao(idle.logs);
    const filtrados = logSessao.filter((l) => abaLogAtiva === 'todos' || l.tipo === abaLogAtiva);
    corpo.innerHTML = filtrados.length
      ? filtrados.map((l) => `<div class="ml-ln">${l.texto}</div>`).join('')
      : '<div class="ml-ln" style="color:#cbd5e1">Ligue Auto · ON ou cace monstros para ver o registro.</div>';
    corpo.scrollTop = seguir || noFim ? corpo.scrollHeight : scroll;
  }

  document.querySelectorAll('[data-log-aba]').forEach((btn) => {
    btn.addEventListener('click', () => {
      abaLogAtiva = btn.dataset.logAba;
      document.querySelectorAll('[data-log-aba]').forEach((b) => b.classList.toggle('ativo', b === btn));
      renderizarMiniLog(true);
    });
  });
  $('btn-minilog-toggle')?.addEventListener('click', () => {
    $('minilog-box')?.classList.toggle('recolhido');
  });

  // ---- Menu Unificado (Drawer) ----
  const modalMenu = $('modal-menu');
  let retornoFocoMenu = null;
  const visivelMenu = el => el?.isConnected && el.getClientRects().length && getComputedStyle(el).visibility === 'visible';
  modalMenu?.addEventListener('keydown', (e) => {
    if (!retornoFocoMenu || !modalMenu.classList.contains('aberto') || e.key !== 'Tab'
        || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const controles = [...modalMenu.querySelectorAll('button,input,select,textarea,a[href],summary,[tabindex]')]
      .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && visivelMenu(el));
    const destino = destinoTabMochila(controles, document.activeElement, e.shiftKey);
    if (!destino) return;
    e.preventDefault();
    destino.focus();
  });
  if (modalMenu && typeof MutationObserver === 'function') new MutationObserver(() => {
    if (modalMenu.classList.contains('aberto') || !retornoFocoMenu) return;
    const destino = retornoFocoMenu();
    retornoFocoMenu = null;
    if ((document.activeElement === document.body || modalMenu.contains(document.activeElement))
        && visivelMenu(destino)) destino.focus({ preventScroll: true });
  }).observe(modalMenu, { attributes: true, attributeFilter: ['class'] });

  function renderizarMenu({ devolverFoco } = {}) {
    const primeiraAbertura = !modalMenu?.classList.contains('aberto');
    if (primeiraAbertura) retornoFocoMenu = typeof devolverFoco === 'function' ? devolverFoco : null;
    const idle = garantirEstadoIdle(ctx.getSave());
    $('chk-hud-clean').checked = Boolean(idle.config.hudClean);
    $('chk-economia').checked = Boolean(idle.config.economiaEnergia);
    abrir('modal-menu');
    if (primeiraAbertura && retornoFocoMenu) {
      const fecharMenu = modalMenu?.querySelector('[data-fechar="modal-menu"]');
      if (visivelMenu(fecharMenu)) fecharMenu.focus({ preventScroll: true });
    }
  }
  $('btn-menu-geral')?.addEventListener('click', renderizarMenu);
  $('chk-hud-clean')?.addEventListener('change', (e) => {
    garantirEstadoIdle(ctx.getSave()).config.hudClean = e.target.checked;
    ctx.salvar();
    atualizarHudIdle();
  });
  $('chk-economia')?.addEventListener('change', (e) => {
    garantirEstadoIdle(ctx.getSave()).config.economiaEnergia = e.target.checked;
    ctx.salvar();
    retornoFocoMenu = null;
    fechar('modal-menu');
    atualizarHudIdle();
  });
  $('btn-sair-economia')?.addEventListener('click', () => {
    garantirEstadoIdle(ctx.getSave()).config.economiaEnergia = false;
    ctx.salvar();
    atualizarHudIdle();
  });

  // Atalhos do Menu Unificado
  if (!CAMPANHA_PRINCIPAL_ATIVA) {
    const atlas = $('m-atlas');
    if (atlas) atlas.querySelector('strong').textContent = 'Caçadas AFK';
    for (const id of ['minimapa-wrap', 'hud-card-domador']) {
      $(id)?.setAttribute('title', 'Abrir Caçadas AFK');
      $(id)?.setAttribute('aria-label', 'Abrir Caçadas AFK');
    }
  }
  const abrirDoMenu = (fn) => { retornoFocoMenu = null; fechar('modal-menu'); fn(); };
  $('m-descanso')?.addEventListener('click', () => abrirDoMenu(() => window.regiaoExp?.abrir('descanso')));
  $('m-formacao')?.addEventListener('click', () => abrirDoMenu(() => window.regiaoExp?.abrir?.('formacao')));
  $('m-diario')?.addEventListener('click', () => abrirDoMenu(() => ctx.abrirDiario()));
  $('m-missoes')?.addEventListener('click', () => abrirDoMenu(() => window.regiaoExp?.abrir?.('missoes')));
  $('btn-missoes-campanha')?.addEventListener('click', () => window.regiaoExp?.abrir?.('missoes'));
  $('btn-sair-conta')?.addEventListener('click', async () => {
    fechar('modal-config');
    if (window.regiaoConta?.sair) {
      if (!await window.regiaoConta.sair()) return;
      ctx.mostrarToast('Sessão encerrada. Seu progresso local continua salvo neste navegador.', 3200);
    } else {
      ctx.mostrarToast('Modo convidado: seu progresso local continua salvo neste navegador.', 2800);
    }
  });
  $('m-atlas')?.addEventListener('click', () => abrirDoMenu(abrirAtlas));
  $('m-autocaca')?.addEventListener('click', () => abrirDoMenu(CAMPANHA_PRINCIPAL_ATIVA ? abrirConfigAutoCaca : escolherAreaTempoReal));
  $('m-mochila')?.addEventListener('click', () => abrirDoMenu(abrirMochila));
  $('m-codex')?.addEventListener('click', () => abrirDoMenu(abrirCodex));
  $('m-temporada')?.addEventListener('click', () => abrirDoMenu(abrirTemporada));
  $('m-mapa48')?.addEventListener('click', () => abrirDoMenu(() => ctx.abrirMapa48()));
  $('m-voto')?.addEventListener('click', () => abrirDoMenu(abrirVoto));
  $('m-config')?.addEventListener('click', () => abrirDoMenu(abrirConfig));

  // ---- Atlas de Caça ----
  const biomas = $('atlas-bioma');
  if (biomas) {
    biomas.replaceChildren(...['Todos', ...new Set(ORDEM_MAPAS.map(id => MAPAS[id].bioma))]
      .map(bioma => new Option(bioma)));
  }
  const selvagensDaArea = (mapa) => {
    const lista = mapa?.regiao === 'r2' ? MONSTROS_SELVAGENS_R2 : MONSTROS_SELVAGENS;
    return lista.filter(w => w.mapa === mapa?.id);
  };
  let filtroBioma = 'Todos';
  let buscaAtlas = '';
  function abrirAtlas() {
    if (!CAMPANHA_PRINCIPAL_ATIVA) { escolherAreaTempoReal(); return; }
    renderizarAtlas();
    abrir('modal-atlas');
  }
  $('btn-atlas-rapido')?.addEventListener('click', abrirAtlas);
  for (const id of ['minimapa-wrap', 'hud-card-domador']) {
    $(id)?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.currentTarget.click();
      }
    });
  }
  $('minimapa-wrap')?.addEventListener('click', abrirAtlas);
  $('atlas-busca')?.addEventListener('input', (e) => { buscaAtlas = e.target.value.trim().toLowerCase(); renderizarAtlas(); });
  $('atlas-bioma')?.addEventListener('change', (e) => { filtroBioma = e.target.value; renderizarAtlas(); });

  function renderizarAtlas() {
    const lista = $('atlas-lista');
    if (!lista) return;
    const save = ctx.getSave();
    const st = calcularStatusDetalhado(save);
    const wildsPorMapa = {};
    for (const w of [...MONSTROS_SELVAGENS, ...MONSTROS_SELVAGENS_R2]) {
      (wildsPorMapa[w.mapa] ||= []).push(w);
    }

    const r2Liberada = regiaoDesbloqueada(save, 'r2');
    const itens = ORDEM_MAPAS.map((id) => {
      const m = MAPAS[id];
      const ws = wildsPorMapa[id] || [];
      const especies = [...new Set(ws.map((w) => w.especie))];
      const nvMed = ws.length ? Math.round(ws.reduce((a, b) => a + b.nivel, 0) / ws.length) : 1;
      return { m, ws, especies, nvMed };
    }).filter(({ m, especies }) => {
      if (filtroBioma !== 'Todos' && m.bioma !== filtroBioma) return false;
      if (!buscaAtlas) return true;
      return m.id.toLowerCase().includes(buscaAtlas)
        || m.nome.toLowerCase().includes(buscaAtlas)
        || m.bioma.toLowerCase().includes(buscaAtlas)
        || especies.some((e) => e.toLowerCase().includes(buscaAtlas));
    });

    $('atlas-total').textContent = `${itens.length} de ${ORDEM_MAPAS.length} áreas`;
    if (!itens.length) {
      lista.innerHTML = '<p class="card-row">Nenhuma área encontrada. Ajuste a busca ou o bioma.</p>';
      return;
    }
    lista.innerHTML = itens.map(({ m, ws, especies, nvMed }) => {
      const risco = ws.length ? avaliarRiscoArea(st.nivel, nvMed) : { selo: 'Segura / Arena', cor: '#94a3b8', golpes: 0 };
      const visitada = Boolean(garantirEstadoIdle(save).codex.areasVisitadas[m.id]);
      const bloqueada = m.regiao === 'r2' && !r2Liberada;
      const boss = ENTIDADES_BOSS.find((b) => b.mapa === m.id);
      const sub = boss ? `⚔️ Chefe: ${boss.nome} (Nv.${boss.nivel})`
        : ws.length ? `${ws.length} monstros (Nv.${nvMed}) · ${especies.join(', ')} · Aguenta ~${risco.golpes} golpes`
        : `${m.bioma} · Área segura / transição`;
      return `
        <div class="card-row">
          <div>
            <b>${m.id} · ${m.nome}</b>
            <span class="tag" style="border-color:${risco.cor};color:${risco.cor}">${risco.selo}</span>
            ${visitada ? '<span class="tag" style="color:#4ade80;border-color:#4ade80">Visitada</span>' : ''}
            <div class="sub">${sub}</div>
          </div>
          <div style="display:flex;gap:5px">
            <button class="btn-sec" style="padding:5px 9px;font-size:11.5px" data-ir-mapa="${m.id}" ${bloqueada ? 'disabled' : ''}>${bloqueada ? 'Bloqueada' : 'Ir'}</button>
            ${ws.length && !bloqueada ? `<button class="btn-pri" style="padding:5px 9px;font-size:11.5px" data-cacar-mapa="${m.id}">Caçar</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    lista.querySelectorAll('[data-ir-mapa]').forEach((b) => {
      b.onclick = () => {
        fechar('modal-atlas');
        ctx.viajarParaMapa(b.dataset.irMapa, false);
      };
    });
    lista.querySelectorAll('[data-cacar-mapa]').forEach((b) => {
      b.onclick = () => {
        fechar('modal-atlas');
        ctx.viajarParaMapa(b.dataset.cacarMapa, true);
      };
    });
  }

  // ---- Configuração de Auto-Caça ----
  function abrirConfigAutoCaca() {
    const idle = garantirEstadoIdle(ctx.getSave());
    const mapa = ctx.getMapaAtual();
    const especiesMapa = [...new Set(selvagensDaArea(mapa).map((w) => w.especie))];
    $('ac-toggle').checked = Boolean(idle.autoCaca.ativo);
    $('ac-vantagem').checked = Boolean(idle.autoCaca.preferirVantagem);
    $('ac-ovos').checked = Boolean(idle.autoCaca.coletarOvos);
    $('ac-emergencia').checked = Boolean(idle.autoCaca.voltarMarcoEmergencia);
    $('ac-hp').value = idle.autoCaca.descansarHpPct;
    $('ac-hp-val').textContent = `${idle.autoCaca.descansarHpPct}%`;
    $('ac-san').value = idle.autoCaca.descansarSanidadePct;
    $('ac-san-val').textContent = `${idle.autoCaca.descansarSanidadePct}%`;

    const alvosEl = $('ac-alvos');
    alvosEl.innerHTML = especiesMapa.length
      ? especiesMapa.map((esp) => {
          const chk = !idle.autoCaca.alvosIgnorados.includes(esp);
          return `<label class="chk-pill"><input type="checkbox" data-ac-esp="${esp}" ${chk ? 'checked' : ''}> ${esp}</label>`;
        }).join('')
      : '<span class="sub">Esta área não tem monstros selvagens. Abra o Atlas de Caça para escolher uma rota!</span>';
    abrir('modal-autocaca');
  }
  $('btn-autocaca-cfg')?.addEventListener('click', abrirConfigAutoCaca);
  $('ac-hp')?.addEventListener('input', (e) => { $('ac-hp-val').textContent = `${e.target.value}%`; });
  $('ac-san')?.addEventListener('input', (e) => { $('ac-san-val').textContent = `${e.target.value}%`; });
  $('btn-ac-salvar')?.addEventListener('click', () => {
    const idle = garantirEstadoIdle(ctx.getSave());
    idle.autoCaca.ativo = $('ac-toggle').checked;
    idle.autoCaca.preferirVantagem = $('ac-vantagem').checked;
    idle.autoCaca.autoCapturar = false;
    idle.autoCaca.coletarOvos = $('ac-ovos').checked;
    idle.autoCaca.voltarMarcoEmergencia = $('ac-emergencia').checked;
    idle.autoCaca.descansarHpPct = Number($('ac-hp').value);
    idle.autoCaca.descansarSanidadePct = Number($('ac-san').value);
    const ignorados = new Set(idle.autoCaca.alvosIgnorados);
    document.querySelectorAll('[data-ac-esp]').forEach((chk) => {
      if (chk.checked) ignorados.delete(chk.dataset.acEsp);
      else ignorados.add(chk.dataset.acEsp);
    });
    idle.autoCaca.alvosIgnorados = [...ignorados];
    ctx.definirAutoCaca(idle.autoCaca.ativo);
    fechar('modal-autocaca');
  });

  // ---- Idle em tempo real (entrada no painel Idle existente + tick via ponte do loop) ----
  let rtOverlay = null;
  let rtTeclado = null;
  let rtTela = null;
  let rtEstado = null;
  let rtTimer = null;

  function garantirCssTempoReal() {
    if (document.getElementById('cw-rt-css')) return;
    const link = document.createElement('link');
    link.id = 'cw-rt-css';
    link.rel = 'stylesheet';
    link.href = './regiao1-idle-tempo-real-tela.css';
    document.head.appendChild(link);
  }

  let rtAguaManual = false;
  function fecharIdleTempoReal({ salvarEstado = true } = {}) {
    const podiaSalvar = !rtAguaManual;
    rtAguaManual = false;
    if (rtTimer) { clearInterval(rtTimer); rtTimer = null; }
    try { rtTela?.destruir?.(); } catch {}
    rtTela = null;
    rtEstado = null;
    if (rtOverlay) { rtOverlay.remove(); rtOverlay = null; }
    $('btn-voltar-idle-retrato')?.remove();
    rtTeclado?.abort();
    rtTeclado = null;
    if (salvarEstado && podiaSalvar) {
      const save = ctx.getSave();
      const idle = garantirEstadoIdle(save);
      idle.modoTempoReal = false;
      ctx.salvar?.();
    }
    $('btn-idle-tempo-real')?.classList.remove('ativo');
  }

  // Idle AFK baseado na Endless existente: ondas aleatórias infinitas somente com os
  // elementos e formas do capítulo, no mesmo enquadramento da Campanha 1.
  const pad2Cap = (n) => String(Math.max(1, Number(n) || 1)).padStart(2, '0');
  let capituloIdleEscolhido = 1;
  let idleEndlessAtivo = false;

  function capituloIdleLiberado(save, cap) {
    if (cap <= 1) return true;
    const cm = save?.idle?.campanhaMini;
    return Boolean(cm?.capitulosConcluidos?.[cap - 1]);
  }

  function abrirIdleEndless(capitulo = capituloIdleEscolhido) {
    fecharIdleTempoReal({ salvarEstado: false });
    if (ctx.batalhaBloqueando?.()) {
      ctx.mostrarToast?.('Já existe uma batalha em andamento.');
      return false;
    }
    if (!ctx.tela?.abrir) {
      ctx.mostrarToast?.('Arena de batalha indisponível no momento.');
      return false;
    }
    const save = ctx.getSave();
    const idle = garantirEstadoIdle(save);
    const capNum = Math.max(1, Math.min(CAPITULOS_CAMPANHA_MINI.length, Math.floor(Number(capitulo) || 1)));
    if (!capituloIdleLiberado(save, capNum)) {
      ctx.mostrarToast?.(`Conclua o Capítulo ${capNum - 1} na Campanha Mini para liberar este capítulo no Idle AFK.`);
      return false;
    }
    capituloIdleEscolhido = capNum;
    idle.capituloIdleAfk = capNum;
    idle.modoTempoReal = true;
    ctx.salvar?.();

    const capInfo = CAPITULOS_CAMPANHA_MINI[capNum - 1];
    const faseEndless = capInfo.faseEscondida;
    const contaUidDaLuta = save.conta?.uid;
    const aliados = membrosFormacao(idle).map(({ m, vaga }) => ({
      ...prepararEquipeDaMini(m),
      vaga,
      arte: arteDoIndividuo(m),
      brilhante: m.brilhante === true || m.shiny === true, visualInicial: m.visualInicial,
    }));
    const antesXp = capturarXpDaBatalha(save, aliados);
    const ondasGeradas = new Map();
    const gerarOnda = (numero) => {
      const onda = gerarOndaEndlessMini(faseEndless, numero);
      ondasGeradas.set(numero, onda);
      return onda;
    };

    let ondasVencidas = 0;
    const acumulado = { gold: 0, xp: 0, xpPasse: 0, abates: 0, ovos: 0, doces: 0, patrulha: {} };
    const arenaUrl = `assets/confusion/interface/estrategia/reinos/${pad2Cap(capNum)}/arena-chefe.webp`;
    const arenaPanorama = caminhoPanoramaCapitulo(capNum);

    idleEndlessAtivo = true;
    $('btn-idle-tempo-real')?.classList.add('ativo');

    ctx.tela.abrir({
      titulo: 'Idle AFK · Endless',
      sub: `Cap. ${capNum} · ${capInfo.nome}`,
      campanhaMini: true,
      previaHudMini302: true,
      arena: arenaUrl,
      arenaPanorama,
      aliados,
      inimigos: gerarOnda(1),
      endless: {
        inicio: 1,
        gerar: gerarOnda,
        aoVencer: (numero) => {
          if (ctx.getSave() !== save || save.conta?.uid !== contaUidDaLuta) return;
          ondasVencidas++;
          const inimigosOnda = ondasGeradas.get(numero) || [];
          ondasGeradas.delete(numero);
          for (const [especie, nivel, elemento] of inimigosOnda) {
            const r = resolverAbateAuto(save, { especie, nivel, elemento }, Math.random, Date.now());
            acumulado.gold += r.gold || 0;
            acumulado.xp += r.xp || 0;
            acumulado.xpPasse += r.xpPasse || 0;
            acumulado.doces += r.doces || 0;
            acumulado.abates += 1;
            if (r.ovoDrop) acumulado.ovos += 1;
            // N46: fibra/cristal da patrulha creditados no abate.
            for (const [k, v] of Object.entries(r.patrulha || {})) acumulado.patrulha[k] = (acumulado.patrulha[k] || 0) + v;
            if (r.brilhante) ctx.mostrarToast?.(`✨ Você derrotou um ${especie} brilhante!`, 4200);
          }
          // N248: o Endless é dono do tempo enquanto roda — carimba o relógio
          // do AFK por onda vencida (igual ao `persistir` das Hunts), para o
          // período nunca ser pago depois como ganho offline.
          idle.ultimoTickMs = Date.now();
          ctx.salvar?.();
          atualizarHudIdle?.();
          ctx.atualizarHud?.();
          return true; // Todos os abates desta onda já receberam XP no resolverAbateAuto.
        },
      },
      ritmo: 420,
      regiao: capNum,
      save,
      auto: true,
      resultadoDireto: true,
      autoContinuar: (b) => Boolean(b.fim) && !ctx.tela.minimizada(),
      onFim: (_venceu, _frac, _eraMin, resumo) => {
        idleEndlessAtivo = false;
        $('btn-idle-tempo-real')?.classList.remove('ativo');
        if (ctx.getSave() === save && save.conta?.uid === contaUidDaLuta) {
          const idleAtual = garantirEstadoIdle(save);
          idleAtual.modoTempoReal = false;
          // N248: ao encerrar, o período do Endless é consumido — sem o carimbo,
          // a próxima liquidação pagaria o mesmo período como ganho offline.
          idleAtual.ultimoTickMs = Date.now();
          ctx.salvar?.();
          atualizarHudIdle?.();
          ctx.atualizarHud?.();
          window.regiaoExp?.atualizarGuildaAberta?.();
          const xpParticipantes = medirXpDaBatalha(save, antesXp);
          mostrarResultadoBatalha({
            origem: 'idle-endless',
            venceu: ondasVencidas > 0,
            titulo: `Idle AFK · Cap. ${capNum} (${capInfo.nome})`,
            subtitulo: `${ondasVencidas} onda(s) vencida(s) · ${acumulado.abates} abate(s)`,
            save,
            premios: {
              ouro: acumulado.gold,
              xpDomador: acumulado.xp,
              xpPasse: acumulado.xpPasse,
              doces: acumulado.doces,
              ...(acumulado.ovos ? { ovos: acumulado.ovos } : {}),
              ...(Object.keys(acumulado.patrulha).length ? { materiais: acumulado.patrulha } : {}),
            },
            xpParticipantes,
            estatisticas: resumo?.estatisticas, estatisticasInimigos: resumo?.estatisticasInimigos,
            rotuloRepetir: '↻ Continuar Idle',
            onRepetir: () => abrirIdleEndless(capNum),
            rotuloVoltar: '🗺️ Capítulos',
            onVoltar: () => abrirMenuCacaTempoReal(),
          });
        }
      },
    });
    return true;
  }

  function abrirMenuCacaTempoReal() {
    document.getElementById('menu-caca-tempo-real')?.remove();
    const save = ctx.getSave();
    const focoAnterior = document.activeElement;
    const menu = document.createElement('div');
    menu.id = 'menu-caca-tempo-real';
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-modal', 'true');
    menu.setAttribute('aria-labelledby', 'menu-caca-tempo-real-titulo');
    menu.style.cssText = 'position:fixed;inset:0;z-index:125;background:rgba(5,10,20,.9);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;box-sizing:border-box;overflow:hidden;font:700 14px system-ui;color:#e0f2fe;';
    const titulo = document.createElement('h2');
    titulo.id = 'menu-caca-tempo-real-titulo';
    titulo.textContent = 'Idle AFK · Endless por Capítulo';
    titulo.style.cssText = 'font-size:18px;font-weight:800;margin:0;flex:none;';
    const materiais = document.createElement('p');
    materiais.textContent = `Ondas aleatórias e infinitas somente com os elementos e formas do capítulo. ${TEXTO_MATERIAIS_PATRULHA}.`;
    materiais.style.cssText = 'text-align:center;margin:0;font-size:12px;opacity:.9;flex:none;max-width:720px;';
    const linha = document.createElement('div');
    linha.className = 'cw-caca-areas';
    linha.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(min(220px,42vw),1fr));gap:10px;min-height:0;width:min(980px,100%);overflow-y:auto;overscroll-behavior:contain;padding:4px;box-sizing:border-box;';

    for (const cap of CAPITULOS_CAMPANHA_MINI) {
      const liberado = capituloIdleLiberado(save, cap.capitulo);
      const els = elementosDoCapituloMini(cap.capitulo).map((e) => NOME_ELEMENTO[e] || e).join(' · ');
      const formas = formasDoCapituloMini(cap.capitulo).map((f) => `F${f}`).join('/');
      const panoramaRel = caminhoPanoramaCapitulo(cap.capitulo);
      const fallbackArena = `../../../assets/confusion/interface/estrategia/reinos/${pad2Cap(cap.capitulo)}/arena-chefe.webp`;
      const panorama = panoramaRel ? `../../../${panoramaRel}` : fallbackArena;
      const card = document.createElement('button');
      card.type = 'button';
      card.dataset.area = `cap-${cap.capitulo}`;
      card.dataset.capitulo = String(cap.capitulo);
      card.disabled = !liberado;
      card.style.cssText = `text-align:left;border-radius:12px;border:2px solid ${liberado ? '#38bdf8' : '#334155'};background:${liberado ? '#0e1e3a' : '#0b1222'};opacity:${liberado ? '1' : '.52'};padding:6px;cursor:${liberado ? 'pointer' : 'not-allowed'};color:#e0f2fe;font:700 12px system-ui;`;
      card.innerHTML = `<img src="${panorama}" onerror="this.onerror=null;this.src='${fallbackArena}'" alt="" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px;display:block"><div style="margin-top:6px;font-size:13px">${liberado ? '' : '🔒 '}Cap. ${cap.capitulo} · ${escMochila(cap.nome)}</div><div style="margin-top:2px;font-size:11px;font-weight:600;color:#bae6fd">${escMochila(els)}</div><div style="margin-top:2px;font-size:11px;font-weight:600;color:#fde68a">Formas: ${escMochila(formas)} · Ondas ∞</div>`;
      if (liberado) {
        card.addEventListener('click', () => {
          menu.remove();
          abrirIdleEndless(cap.capitulo);
        });
      }
      linha.appendChild(card);
    }

    const voltar = document.createElement('button');
    voltar.type = 'button';
    voltar.textContent = 'Cancelar';
    voltar.style.cssText = 'flex:none;padding:8px 14px;border-radius:10px;border:1.5px solid #facc15;background:rgba(15,23,42,.92);color:#fde68a;font:800 12px system-ui;cursor:pointer;';
    const cancelar = () => {
      menu.remove();
      const retorno = focoAnterior?.isConnected && focoAnterior !== document.body
        ? focoAnterior
        : document.querySelector('#modal-exp.aberto [data-desc-ir="idle"]');
      retorno?.focus({ preventScroll: true });
    };
    voltar.addEventListener('click', cancelar);
    menu.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cancelar();
      } else if (e.key === 'Tab') {
        const primeiro = linha.querySelector('button:not(:disabled)');
        if ((!e.shiftKey && document.activeElement === voltar) || (e.shiftKey && document.activeElement === primeiro)) {
          e.preventDefault();
          (e.shiftKey ? voltar : primeiro)?.focus();
        }
      }
    });
    const css = document.createElement('style');
    css.textContent = `
      #menu-caca-tempo-real button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
      @media (orientation: landscape) and (max-width: 800px) {
        #menu-caca-tempo-real .cw-caca-areas { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
        #menu-caca-tempo-real > button { min-height: 44px; }
      }
    `;
    menu.append(css, titulo, materiais, linha, voltar);
    document.body.appendChild(menu);
    voltar.focus({ preventScroll: true });
  }

  function abrirIdleTempoReal(capitulo = capituloIdleEscolhido) {
    return abrirIdleEndless(typeof capitulo === 'number' ? capitulo : capituloIdleEscolhido);
  }

  const btnAutoBase = $('btn-autocaca');
  if (btnAutoBase && !$('btn-idle-tempo-real')) {
    const btnRt = document.createElement('button');
    btnRt.id = 'btn-idle-tempo-real';
    btnRt.type = 'button';
    btnRt.textContent = '⚔️ Idle AFK · Hunts';
    btnRt.style.cssText = 'padding:9px 12px;border-radius:10px;border:2px solid #38bdf8;background:rgba(14,30,58,.92);color:#e0f2fe;font:800 12px system-ui;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.5);';
    btnRt.addEventListener('click', () => {
      if (window.regiaoIdleHunts?.abrir) {
        window.regiaoIdleHunts.abrir();
        return;
      }
      if (rtOverlay) fecharIdleTempoReal({ salvarEstado: true });
      else abrirMenuCacaTempoReal();
    });
    btnAutoBase.insertAdjacentElement('afterend', btnRt);
  }
  function escolherAreaTempoReal() {
    if (window.regiaoIdleHunts?.abrir) {
      window.regiaoIdleHunts.abrir();
      return;
    }
    if (rtOverlay) fecharIdleTempoReal({ salvarEstado: true });
    abrirMenuCacaTempoReal();
  }
  window.regiaoIdleTempoReal = {
    escolherArea: escolherAreaTempoReal,
    abrir: abrirIdleTempoReal,
    abrirCapitulo: abrirIdleEndless,
    fechar: fecharIdleTempoReal,
    ativo: () => Boolean(idleEndlessAtivo || rtOverlay),
    estado: () => ({ capitulo: capituloIdleEscolhido, endless: true, ativo: idleEndlessAtivo }),
  };

  // ---- Codex Onírico ----
  const modalCodex = $('modal-codex');
  modalCodex?.addEventListener('keydown', evento => {
    if (evento.key !== 'Tab' || evento.defaultPrevented || evento.ctrlKey || evento.altKey || evento.metaKey ||
        !modalCodex.classList.contains('aberto') || document.querySelector('dialog[open], #res-batalha-overlay')) return;
    const camada = Number(modalCodex.style.zIndex);
    if ([...document.querySelectorAll('.modal-bg.aberto')].some(
      outro => outro !== modalCodex && Number(outro.style.zIndex) > camada
    )) return;
    const controles = [...modalCodex.querySelectorAll('button, a[href], input, select, textarea, summary, [tabindex]')]
      .filter(el => {
        if (el.tabIndex < 0 || el.matches(':disabled') || el.closest('[inert], [hidden], [aria-hidden="true"]') ||
            !el.getClientRects().length || getComputedStyle(el).visibility !== 'visible') return false;
        // Um select de Forma dentro de um details recolhido não recebe Tab.
        for (let fechado = el.closest('details:not([open])'); fechado; fechado = fechado.parentElement?.closest('details:not([open])')) {
          if (!fechado.querySelector(':scope > summary')?.contains(el)) return false;
        }
        return true;
      });
    if (!controles.length || document.activeElement !== (evento.shiftKey ? controles[0] : controles.at(-1))) return;
    evento.preventDefault();
    (evento.shiftKey ? controles.at(-1) : controles[0]).focus();
  });
  let devolverFocoCodex = null;
  if (modalCodex && typeof MutationObserver === 'function') new MutationObserver(() => {
    if (modalCodex.classList.contains('aberto') || !devolverFocoCodex) return;
    const origem = devolverFocoCodex();
    devolverFocoCodex = null;
    const visivel = origem?.isConnected && origem !== document.body && origem !== document.documentElement
      && origem.getClientRects().length && getComputedStyle(origem).visibility === 'visible';
    (visivel ? origem : document.querySelector('#modal-exp.aberto .ref-dock[data-desc-ir="codex"]'))
      ?.focus({ preventScroll: true });
  }).observe(modalCodex, { attributes: true, attributeFilter: ['class'] });

  function abrirCodex({ devolverFoco } = {}) {
    if (!modalCodex) return;
    const primeiraAbertura = !modalCodex.classList.contains('aberto');
    if (primeiraAbertura) {
      const origem = document.activeElement;
      devolverFocoCodex = typeof devolverFoco === 'function' ? devolverFoco : () => origem;
    }
    const idle = ctx.getSave()?.idle;
    montarCodex(modalCodex, idle, {
      bonus: bonusCodex({ codex: idle?.codex || {}, equipe: idle?.equipe || [] }),
      areas: ORDEM_MAPAS.length,
      chefes: ENTIDADES_BOSS.length,
    });
    abrir('modal-codex');
    // Não focar a busca, para não abrir o teclado virtual na entrada.
    if (primeiraAbertura) modalCodex.querySelector('[data-fechar="modal-codex"]')?.focus({ preventScroll: true });
  }

  // ---- Mochila, Atributos do Domador, Fragmentos, Chefes, Ovos & Itens por categoria ----
  const mochilaArte = (nome) => `../../../assets/confusion/interface/mochila-v2/${nome}.webp`;
  let mochilaCat = 'domador';
  const fusaoUi = {};
  const antesDeAbrirMochila = instalarFocoMochila($('modal-mochila'));
  let selecaoOvoMochila = null;
  const abasOvos = {
    ovos: ['btn-mochila-ovos', 'mochila-lista-ovos'],
    incubadora: ['btn-incubadora-ovos', 'mochila-incubadora'],
    fazenda: ['btn-mini-fazenda', 'mochila-mini-fazenda'],
  };
  function limparSelecaoOvoMochila() {
    selecaoOvoMochila = null;
    const ativo = $('mochila-ovos')?.querySelector('.mv1-slot.ativo');
    ativo?.classList.remove('ativo');
    ativo?.setAttribute('aria-pressed', 'false');
  }
  function selecionarAbaOvos(aba = 'ovos') {
    limparSelecaoOvoMochila();
    for (const [chave, [botao, painel]] of Object.entries(abasOvos)) {
      const selecionada = chave === aba;
      $(painel).hidden = !selecionada;
      $(botao).setAttribute('aria-pressed', String(selecionada));
    }
    const painel = $('mochila-mini-fazenda');
    if (aba === 'fazenda') painel.innerHTML = window.regiaoExp?.renderMiniFazenda?.() ?? '';
    else painel.replaceChildren();
    const det = $('mochila-detalhe');
    if (det) det.style.display = 'none';
    const corpo = $('mochila-corpo');
    if (corpo) corpo.scrollTop = 0;
  }
  $('btn-mochila-ovos')?.addEventListener('click', () => {
    abrirMochila('ovos');
    $('btn-mochila-ovos').focus();
  });
  $('btn-incubadora-ovos')?.addEventListener('click', () => {
    renderOvosMochila(ctx.getSave(), 'incubadora');
    selecionarAbaOvos('incubadora');
    $('btn-incubadora-ovos').focus();
  });
  $('btn-mini-fazenda')?.addEventListener('click', () => {
    selecionarAbaOvos('fazenda');
    $('btn-mini-fazenda').focus();
  });
  $('mochila-mini-fazenda')?.addEventListener('click', (event) => {
    const alvo = event.target.closest('button');
    const painel = $('mochila-mini-fazenda');
    if (!alvo || painel.hidden) return;
    if (alvo.hasAttribute('data-fazenda-visitar')) {
      const dados = window.regiaoExp?.dadosVisitaFazenda?.();
      if (dados) abrirVisitaFazenda(dados, alvo);
      return;
    }
    const dados = alvo.hasAttribute('data-fazenda-designar')
      ? { ...alvo.dataset, fazendaUid: alvo.closest('[data-fazenda-posto]')?.querySelector('[data-fazenda-trabalhador]')?.value }
      : alvo.dataset;
    const escolhas = new Map([...painel.querySelectorAll('[data-fazenda-trabalhador]')].map(select => [select.id, select.value]));
    window.regiaoExp?.acaoMiniFazenda?.(dados, ({ somenteColeta = false } = {}) => {
      // A coleta não muda os postos. Atualize só números e recibo, mantendo os controles.
      if (somenteColeta && window.regiaoExp.atualizarColetaMiniFazenda?.(painel)) return;
      painel.innerHTML = window.regiaoExp.renderMiniFazenda();
      for (const select of painel.querySelectorAll('[data-fazenda-trabalhador]')) {
        if (select.closest('[data-fazenda-local]')?.dataset.fazendaLocal === dados.fazendaDesignar) continue;
        const escolha = escolhas.get(select.id);
        if ([...select.options].some(o => !o.disabled && o.value === escolha)) select.value = escolha;
      }
      const atributo = alvo.hasAttribute('data-coletar') ? 'data-coletar' : alvo.hasAttribute('data-melhorar') ? 'data-melhorar' : alvo.hasAttribute('data-fazenda-designar') ? 'data-fazenda-designar' : null;
      const correspondente = atributo && [...painel.querySelectorAll(`button[${atributo}]`)]
        .find((b) => b.getAttribute(atributo) === alvo.getAttribute(atributo));
      if (correspondente) correspondente.focus({ preventScroll: true });
      else if (dados.melhorar) {
        // A obra substitui Melhorar e seu contador ao concluir. Use um alvo estável do mesmo posto.
        const posto = [...painel.querySelectorAll('[data-fazenda-local]')]
          .find(card => card.dataset.fazendaLocal === dados.melhorar);
        const titulo = posto?.querySelector('h5');
        if (titulo) titulo.tabIndex = -1;
        const destino = posto?.querySelector('button[data-fazenda-designar]') || titulo || $('btn-mini-fazenda');
        destino?.scrollIntoView({ block: 'nearest' });
        destino?.focus({ preventScroll: true });
      } else $('btn-mini-fazenda')?.focus({ preventScroll: true });
    });
  });

  function selecionarCatMochila(cat, abaOvos = 'ovos') {
    mochilaCat = cat || 'domador';
    if (mochilaCat !== 'ovos') limparSelecaoOvoMochila();
    if (mochilaCat === 'ovos') {
      selecionarAbaOvos(abaOvos);
      atualizarIncubadora({ redesenharOvos: false });
      if (abaOvos === 'ovos') renderOvosMochila(ctx.getSave());
      else if (abaOvos === 'incubadora') renderOvosMochila(ctx.getSave(), 'incubadora');
    }
    if (mochilaCat === 'domador') renderDomadorMochila(ctx.getSave());
    if (mochilaCat === 'fragmentos') renderFragmentosMochila(ctx.getSave());
    if (mochilaCat === 'chefes') renderChefesMochila(ctx.getSave());
    if (mochilaCat === 'itens') renderItensMochila(ctx.getSave());
    if (mochilaCat === 'fusao') renderFusaoMochila();
    $('modal-mochila')?.querySelectorAll('[data-mochila-cat]').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.mochilaCat === mochilaCat));
    });
    $('modal-mochila')?.querySelectorAll('[data-cat-pane]').forEach((p) => {
      p.hidden = p.dataset.catPane !== mochilaCat;
    });
    // Ao sair de Fragmentos, a ficha compartilhada fecha e o cartão perde o destaque.
    $('mochila-fragmentos')?.querySelector('.mv1-slot.ativo')?.classList.remove('ativo');
    const det = $('mochila-detalhe');
    if (det) det.style.display = 'none';
    const corpo = $('mochila-corpo');
    if (corpo) corpo.scrollTop = 0;
  }
  function renderFusaoMochila() {
    const el = $('mochila-fusao');
    if (el) el.innerHTML = renderFusao(ctx.getSave(), fusaoUi);
  }
  function acaoFusaoMochila(d) {
    return tratarCliqueFusao(d, { save: ctx.getSave(), salvar: ctx.salvar, mostrarToast: ctx.mostrarToast, render: renderFusaoMochila, st: fusaoUi });
  }
  $('mochila-fusao')?.addEventListener('click', (event) => {
    const alvo = event.target.closest('button');
    if (!alvo || alvo.disabled) return;
    acaoFusaoMochila({ ...alvo.dataset });
  });
  const mudarFiltroFusaoMochila = (campo) => {
    if (!campo.matches?.('.fus-painel [data-fus-filtro]')) return;
    const filtro = campo.dataset.fusFiltro;
    const pos = campo.tagName === 'INPUT' ? [campo.selectionStart, campo.selectionEnd] : null;
    acaoFusaoMochila({ fusFiltro: filtro, fusValor: campo.value });
    const novo = [...($('mochila-fusao')?.querySelectorAll('.fus-painel [data-fus-filtro]') || [])].find((el) => el.dataset.fusFiltro === filtro);
    novo?.focus({ preventScroll: true });
    if (pos && novo?.setSelectionRange) novo.setSelectionRange(...pos);
  };
  $('mochila-fusao')?.addEventListener('input', (e) => { if (!e.isComposing) mudarFiltroFusaoMochila(e.target); });
  $('mochila-fusao')?.addEventListener('compositionend', (e) => mudarFiltroFusaoMochila(e.target));
  function mostrarDetalheMochila({ nome, categoria, qtd, desc, icone, iconeAlvo, ovo, chocarAgora }) {
    const det = $('mochila-detalhe');
    if (!det) return;
    det.style.display = 'flex';
    det.innerHTML = `<div style="display:flex;align-items:center;gap:10px">
      ${ovo ? renderIconeOvo(ovo, { tamanho: 38, decorativo: true }) : icone ? (iconeAlvo
        ? `<span class="mv1-item-icone detalhe"><img src="${icone}" alt=""><img class="mv1-item-alvo" src="${iconeAlvo}" alt=""></span>`
        : `<img src="${icone}" alt="" style="width:36px;height:36px;object-fit:contain">`) : ''}
      <div><b>${escMochila(nome)}</b> <span class="tag">${escMochila(categoria)}</span> <b style="color:#facc15">×${escMochila(qtd)}</b><div class="sub">${escMochila(desc)}</div></div>
    </div>${chocarAgora ? '<button type="button" class="btn-pri" data-chocar-agora>Chocar agora</button>' : ''}`;
    if (chocarAgora) det.querySelector('[data-chocar-agora]').addEventListener('click', chocarAgora);
  }
  function manterItemMochilaVisivel(botao) {
    const corpo = $('mochila-corpo');
    const ficha = $('mochila-detalhe');
    if (!corpo || !ficha?.getClientRects().length) return;
    const moldura = corpo.getBoundingClientRect();
    const topoUtil = Math.max(moldura.top, ficha.getBoundingClientRect().bottom);
    const fimUtil = Math.min(moldura.bottom, moldura.top + corpo.clientHeight);
    const item = botao.getBoundingClientRect();
    // A ficha sticky permanece acima do cartão. O scroll nativo não
    // considera esse recorte ao manter um botão focado visível.
    if (item.top < topoUtil || item.height > fimUtil - topoUtil) corpo.scrollTop += item.top - topoUtil;
    else if (item.bottom > fimUtil) corpo.scrollTop += item.bottom - fimUtil;
  }
  $('hud-card-domador')?.addEventListener('click', () => abrirMochila('domador'));
  $('modal-mochila')?.querySelectorAll('[data-mochila-cat]').forEach((botao) => {
    botao.addEventListener('click', () => selecionarCatMochila(botao.dataset.mochilaCat));
  });

  const srcMolduraPerfil = (m) => (m.arq ? `../../../${m.arq}` : '../../../assets/confusion/interface/kit-v2/perfil/farol.png');
  let persAberto = false, limparIconesAnimados = () => {};
  let previaFotoLocal = null, saveDaPreviaFoto = null, versaoPreviaFoto = 0;

  function renderizarCardDomador(save, st) {
    sincronizarDesbloqueiosPerfil(save);
    const pf = perfilDomadorDe(save);
    const molduras = listarMoldurasPerfil(save);
    const icones = listarIconesPerfil(save);
    const moldDef = molduras.find((m) => m.equipada) || molduras[0];
    const nome = save.conta?.nome || 'Azazel';
    if (saveDaPreviaFoto !== save) {
      saveDaPreviaFoto = save;
      previaFotoLocal = null;
      versaoPreviaFoto++;
    }
    const fotoAtiva = imagemAtivaPerfil(save);
    const retratoRefugio = document.querySelector('#modal-exp .ref-perfil img');
    if (retratoRefugio && retratoRefugio.getAttribute('src') !== fotoAtiva) retratoRefugio.setAttribute('src', fotoAtiva);
    const stFoto = pf.foto?.status || 'nenhuma';
    const badgeFoto = stFoto === 'pendente'
      ? '<div class="tag" style="color:#fde68a;border-color:#f59e0b;margin:4px 0 0">⏳ Foto em moderação</div>'
      : stFoto === 'reprovada'
        ? '<div class="tag" style="color:#fca5a5;border-color:#ef4444;margin:4px 0 0">✕ Foto reprovada</div>'
        : stFoto === 'aprovada'
          ? '<div class="tag" style="color:#86efac;border-color:#22c55e;margin:4px 0 0">✓ Foto aprovada</div>'
          : '';

    const cardEl = $('domador-card-perfil');
    if (cardEl) {
      cardEl.innerHTML = `
        <div class="dom-retrato-wrap dom-retrato-simples">
          <div class="dom-retrato-foto"${retratoTemAlfa(save) ? ' data-alfa' : ''}><img src="${escMochila(fotoAtiva)}" alt="" onerror="this.onerror=null;this.src='${AVATAR_PADRAO}'"></div>
          <img class="dom-retrato-moldura" src="${escMochila(srcMolduraPerfil(moldDef))}" alt="Moldura ${escMochila(moldDef.nome)}">
        </div>
        <div class="dom-perfil-info">
          <b>${escMochila(nome)}</b>
          <div class="sub">Domador · Nv.${st.nivel}</div>
          ${badgeFoto}
        </div>
        <button type="button" class="btn-sec" id="btn-dom-personalizar" aria-controls="domador-personalizar" aria-expanded="${persAberto}">${persAberto ? 'Fechar personalização' : '🎨 Personalizar'}</button>
      `;
      montarAnimacaoPerfil(cardEl.querySelector('.dom-retrato-foto img'), animacaoAtivaPerfil(save));
      $('btn-dom-personalizar')?.addEventListener('click', () => {
        persAberto = !persAberto;
        renderizarCardDomador(save, st);
        if (persAberto) $('btn-dom-pers-fechar')?.focus();
        else $('btn-dom-personalizar')?.focus();
      });
    }

    const persEl = $('domador-personalizar');
    if (!persEl) return;
    limparIconesAnimados();
    limparIconesAnimados = () => {};
    persEl.hidden = !persAberto;
    if (!persAberto) { persEl.innerHTML = ''; return; }

    const previaSrc = previaFotoLocal || fotoAtiva;
    const iconeEquipado = (ic) => Boolean(ic.equipado && !usaFotoAprovada(pf));
    const renderOpcao = ({ id, nome, req, livre, ativa, src }, tipo) => `
      <button type="button" class="dom-pers-item ${ativa ? 'ativo' : ''} ${livre ? '' : 'bloqueado'}" data-${tipo}-id="${escMochila(id)}" aria-pressed="${ativa}" title="${escMochila(livre ? nome : `Bloqueada: ${req}`)}">
        <span class="dom-pers-quadro"><img src="${escMochila(src)}" alt="" ${tipo === 'icone' ? `onerror="this.onerror=null;this.src='${AVATAR_PADRAO}'"` : ''}></span>
        <span class="dom-pers-nome">${livre ? '' : '<span aria-label="Bloqueado">🔒 </span>'}${escMochila(nome)}</span>
      </button>`;
    persEl.innerHTML = `
      <section class="dom-pers-painel" aria-labelledby="dom-pers-titulo">
        <header class="dom-pers-cabecalho">
          <h4 id="dom-pers-titulo">Personalizar perfil do Domador</h4>
          <button type="button" class="btn-sec" id="btn-dom-pers-fechar">Fechar</button>
        </header>
        <div class="dom-pers-colunas">
          <section aria-labelledby="dom-pers-molduras">
            <h5 id="dom-pers-molduras">Molduras <span>${molduras.filter((m) => m.desbloqueada).length}/${molduras.length}</span></h5>
            <div class="dom-pers-grade">
              ${molduras.map((m) => renderOpcao({ ...m, livre: m.desbloqueada, ativa: Boolean(m.equipada), src: srcMolduraPerfil(m) }, 'moldura')).join('')}
            </div>
          </section>
          <section aria-labelledby="dom-pers-icones">
            <h5 id="dom-pers-icones">Ícones equipáveis <span>${icones.filter((ic) => ic.desbloqueado).length}/${icones.length}</span></h5>
            <div class="dom-pers-grade">
              ${icones.map((ic) => renderOpcao({ ...ic, livre: ic.desbloqueado, ativa: iconeEquipado(ic), src: srcIconePerfil(ic) }, 'icone')).join('')}
            </div>
          </section>
        </div>
        <section class="dom-pers-galeria" aria-labelledby="dom-pers-foto">
          <h5 id="dom-pers-foto">Foto da galeria <span>Moderação obrigatória</span></h5>
          <div class="dom-pers-foto-linha">
            <div class="dom-retrato-wrap">
              <div class="dom-retrato-foto"${!previaFotoLocal && retratoTemAlfa(save) ? ' data-alfa' : ''}><img id="dom-previa-foto" src="${escMochila(previaSrc)}" alt="Prévia do retrato" onerror="this.onerror=null;this.src='${AVATAR_PADRAO}'"></div>
              <img class="dom-retrato-moldura" src="${escMochila(srcMolduraPerfil(moldDef))}" alt="Moldura ${escMochila(moldDef.nome)}">
            </div>
            <div>
              <p class="sub">Centralize o rosto no recorte quadrado (JPG, PNG ou WEBP até 2 MB). Fotos passam por moderação antes de aparecer no perfil.</p>
              <div class="dom-pers-acoes">
                <label class="btn-sec dom-pers-acao-foto">📷 Escolher foto<input type="file" id="dom-input-foto" accept="image/jpeg,image/png,image/webp"></label>
                <button type="button" class="btn-pri" id="btn-dom-enviar-foto" ${previaFotoLocal ? '' : 'disabled'}>Enviar para moderação</button>
                ${temFotoAprovada(pf) && !usaFotoAprovada(pf) ? '<button type="button" class="btn-sec" id="btn-dom-usar-foto">Usar foto aprovada</button>' : ''}
                ${pf.foto?.status && pf.foto.status !== 'nenhuma' ? '<button type="button" class="btn-danger" id="btn-dom-remover-foto">Remover foto</button>' : ''}
              </div>
              <div id="dom-foto-msg" class="sub" role="status" style="margin-top:5px;color:${stFoto === 'reprovada' ? '#fca5a5' : stFoto === 'aprovada' ? '#86efac' : '#fde68a'}">${escMochila(pf.foto?.motivo || '')}</div>
            </div>
          </div>
        </section>
      </section>
    `;

    limparIconesAnimados = observarIconesPerfil(persEl);

    const fecharPersonalizacao = () => {
      persAberto = false;
      renderizarCardDomador(save, st);
      $('btn-dom-personalizar')?.focus();
    };
    $('btn-dom-pers-fechar')?.addEventListener('click', fecharPersonalizacao);
    persEl.querySelector('.dom-pers-painel')?.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      e.stopPropagation();
      fecharPersonalizacao();
    });
    persEl.querySelectorAll('[data-moldura-id]').forEach((b) => {
      b.onclick = () => {
        const r = equiparMolduraPerfil(save, b.dataset.molduraId);
        if (!r.ok) { ctx.mostrarToast(`🔒 ${r.motivo}`, 2600); return; }
        ctx.salvar();
        ctx.mostrarToast(`Moldura "${r.moldura.nome}" equipada!`, 2000);
        renderizarCardDomador(save, st);
        [...persEl.querySelectorAll('[data-moldura-id]')].find(el => el.dataset.molduraId === b.dataset.molduraId)?.focus({ preventScroll: true });
      };
    });
    persEl.querySelectorAll('[data-icone-id]').forEach((b) => {
      b.onclick = () => {
        const r = equiparIconePerfil(save, b.dataset.iconeId);
        if (!r.ok) { ctx.mostrarToast(`🔒 ${r.motivo}`, 2600); return; }
        pf.retrato = 'icone';
        ctx.salvar();
        ctx.mostrarToast(`Ícone "${r.icone.nome}" equipado!`, 2000);
        renderizarCardDomador(save, st);
        [...persEl.querySelectorAll('[data-icone-id]')].find(el => el.dataset.iconeId === b.dataset.iconeId)?.focus({ preventScroll: true });
      };
    });
    $('btn-dom-usar-foto')?.addEventListener('click', () => {
      if (!temFotoAprovada(pf)) return;
      pf.retrato = 'foto';
      ctx.salvar();
      renderizarCardDomador(save, st);
      $('btn-dom-pers-fechar')?.focus({ preventScroll: true });
    });
    $('dom-input-foto')?.addEventListener('change', (ev) => {
      const file = ev.target.files?.[0];
      if (!file) return;
      const versao = ++versaoPreviaFoto;
      const atualizar = (url, texto, erro = false) => {
        if (versao !== versaoPreviaFoto || ctx.getSave() !== save) return;
        previaFotoLocal = url || null;
        const imagem = $('dom-previa-foto');
        const enviar = $('btn-dom-enviar-foto');
        const mensagem = $('dom-foto-msg');
        if (imagem) imagem.src = previaFotoLocal || imagemAtivaPerfil(save);
        imagem?.parentElement?.toggleAttribute('data-alfa', !previaFotoLocal && retratoTemAlfa(save));
        if (enviar) enviar.disabled = !previaFotoLocal;
        if (mensagem) {
          mensagem.style.color = erro ? '#fca5a5' : '#fde68a';
          mensagem.textContent = texto;
        }
        if (erro) ctx.mostrarToast(texto, 2600);
      };
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        atualizar(null, 'Formato inválido. Use JPG, PNG ou WEBP.', true);
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        atualizar(null, 'Arquivo muito grande (máximo 2 MB).', true);
        return;
      }
      atualizar(null, 'Preparando prévia…');
      const reader = new FileReader();
      const erroLeitura = () => atualizar(null, 'Não foi possível ler a imagem. Escolha outra foto.', true);
      reader.onerror = erroLeitura;
      reader.onload = () => reader.result ? atualizar(String(reader.result), 'Prévia pronta. Clique em “Enviar para moderação”.') : erroLeitura();
      reader.readAsDataURL(file);
    });
    $('btn-dom-enviar-foto')?.addEventListener('click', async (ev) => {
      if (!previaFotoLocal) return;
      const botao = ev.currentTarget;
      botao.disabled = true;
      const msgEl = $('dom-foto-msg');
      if (msgEl) { msgEl.style.color = '#fde68a'; msgEl.textContent = 'Enviando para moderação...'; }
      try {
        const token = window.confusionConta?.getToken?.() || localStorage.getItem('confusion_access_token') || '';
        if (!token) {
          if (msgEl) { msgEl.style.color = '#fca5a5'; msgEl.textContent = 'Foto não enviada. Entre em uma conta para enviar à moderação.'; }
          ctx.mostrarToast('Foto não enviada. Entre em uma conta para continuar.', 2800);
          return;
        }
        const resp = await fetch('/api/perfil-foto', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ dataUrl: previaFotoLocal }),
        });
        const data = await resp.json().catch(() => ({}));
        if (ctx.getSave() !== save) return;
        if (resp.status === 422 || data.status === 'reprovada') {
          if (temFotoAprovada(pf)) {
            if (msgEl) { msgEl.style.color = '#fca5a5'; msgEl.textContent = 'A nova foto foi reprovada. A foto aprovada anterior foi preservada.'; }
            return;
          }
          pf.foto = { status: 'reprovada', url: null, motivo: data.motivo || 'Foto reprovada pela moderação.' };
          previaFotoLocal = null;
          ctx.salvar();
          ctx.mostrarToast('✕ Foto reprovada pela moderação. Retrato padrão mantido.', 3200);
          renderizarCardDomador(save, st);
          return;
        }
        if (!resp.ok || !['aprovada', 'pendente'].includes(data.status)) {
          if (msgEl) { msgEl.style.color = '#fca5a5'; msgEl.textContent = data.motivo || 'Falha no envio da foto.'; }
          return;
        }
        pf.foto = {
          status: data.status === 'aprovada' ? 'aprovada' : 'pendente',
          url: data.status === 'aprovada' ? (data.url || null) : null,
          motivo: data.motivo || '',
        };
        if (pf.foto.status === 'aprovada') pf.retrato = 'foto';
        previaFotoLocal = null;
        ctx.salvar();
        ctx.mostrarToast(pf.foto.status === 'aprovada' ? '✓ Foto aprovada e aplicada!' : '⏳ Foto em moderação (retrato padrão mantido).', 2800);
        renderizarCardDomador(save, st);
      } catch {
        if (ctx.getSave() !== save) return;
        if (msgEl) { msgEl.style.color = '#fca5a5'; msgEl.textContent = 'Não foi possível enviar a foto. Confira a conexão e tente novamente.'; }
        ctx.mostrarToast('Foto não enviada. Você pode tentar novamente.', 2800);
      } finally {
        if (botao.isConnected) botao.disabled = !previaFotoLocal;
      }
    });
    $('btn-dom-remover-foto')?.addEventListener('click', async () => {
      const token = window.confusionConta?.getToken?.() || localStorage.getItem('confusion_access_token') || '';
      if (token) {
        fetch('/api/perfil-foto', { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
      }
      pf.foto = { status: 'nenhuma', url: null, motivo: '' };
      versaoPreviaFoto++;
      previaFotoLocal = null;
      ctx.salvar();
      ctx.mostrarToast('Foto removida. Retrato padrão restaurado.', 2200);
      renderizarCardDomador(save, st);
    });
  }

  const minutosIncubacao = (ms) => ms >= 60_000 ? `${Math.ceil(ms / 60_000)} min` : `${Math.ceil(ms / 1000)} s`;

  function opcoesAmpliarIncubadora(save, inc) {
    if (!inc.custoProximaVaga) return {};
    const ouro = Number(save.recompensas?.gold) || 0;
    const mat = estoqueDaFab(save).mat;
    const faltaOuro = Math.max(0, inc.custoProximaVaga - ouro);
    const faltas = Object.entries(inc.custoProximaVagaMateriais).flatMap(([id, qtd]) => {
      const falta = qtd - (Number(mat[id]) || 0);
      return falta > 0 ? [`${falta} ${id}`] : [];
    });
    return {
      ouro: faltaOuro ? `Faltam ${faltaOuro.toLocaleString('pt-BR')} de ouro.` : '',
      materiais: faltas.length ? `Faltam materiais: ${faltas.join(', ')}.` : '',
    };
  }

  function atualizarAmpliacaoIncubadora(save, incEl) {
    const botoes = incEl.querySelectorAll('button[data-moeda]');
    if (!botoes.length) return;
    const opcoes = opcoesAmpliarIncubadora(save, estadoIncubadora(save));
    for (const b of botoes) {
      const moeda = b.dataset.moeda;
      const aviso = opcoes[moeda] ?? 'Capacidade máxima atingida.';
      b.disabled = Boolean(aviso);
      const detalhe = incEl.querySelector(`[data-inc-aviso="${moeda}"]`);
      if (detalhe && detalhe.textContent !== aviso) detalhe.textContent = aviso;
    }
  }

  let avisoNascimentoTimer;
  function atualizarIncubadora({ redesenharOvos = true } = {}) {
    const contaGate = $('conta-gate');
    if (document.hidden || document.body.classList.contains('bloqueio-paisagem') ||
        contaGate?.getClientRects().length) return;
    const save = ctx.getSave();
    const agora = Date.now();
    const emAndamento = save?.idle?.incubadora?.chocando;
    const incEl = $('mochila-incubadora');
    const incubadoraVisivel = mochilaCat === 'ovos' && incEl && !incEl.hidden && $('modal-mochila')?.classList.contains('aberto');
    if (incubadoraVisivel) atualizarAmpliacaoIncubadora(save, incEl);
    if (!emAndamento?.length) return;
    if (!emAndamento.some((x) => x?.ovo && agora >= x.fim)) {
      if (incubadoraVisivel) {
        for (const contador of incEl.querySelectorAll('[data-incubacao-fim]')) {
          const texto = minutosIncubacao(Math.max(0, Number(contador.dataset.incubacaoFim) - agora));
          if (contador.textContent !== texto) contador.textContent = texto;
        }
      }
      return;
    }
    const nascimentos = chocarProntosIncubadora(save, agora);
    const nomes = nascimentos.filter(r => r.ok).map(r => r.onirico?.especie).filter(Boolean);
    if (!nomes.length) return;
    registrarLogIdle(save.idle, `🥚 Incubadora: ${nomes.join(', ')}.`, 'farm');
    ctx.salvar();
    atualizarHudIdle();
    window.regiaoExp?.atualizarColecaoAposNascimento?.();
    let aviso = $('nascimento-incubadora');
    if (!aviso) {
      aviso = document.createElement('div');
      aviso.id = 'nascimento-incubadora';
      aviso.setAttribute('role', 'status');
    }
    const revelacaoOvo = document.querySelector('dialog.rv:modal');
    const destinoAviso = revelacaoOvo || document.querySelector('#cw-fazenda-visita[open]') || document.body;
    if (aviso.parentNode !== destinoAviso) {
      destinoAviso.append(aviso);
      // O diálogo nativo fica acima do BODY; preserve o aviso também na volta à Mochila.
      revelacaoOvo?.addEventListener('close', () => {
        if (aviso.parentNode === revelacaoOvo) document.body.append(aviso);
      }, { once: true });
    }
    aviso.textContent = nomes.length === 1 ? `🥚 Nasceu ${nomes[0]}! Veja em Ovos → Incubadora.`
      : `🥚 Nasceram: ${nomes.join(', ')}! Veja em Ovos → Incubadora.`;
    clearTimeout(avisoNascimentoTimer);
    avisoNascimentoTimer = setTimeout(() => { aviso.textContent = ''; }, 8000);
    const ovosListaEl = $('mochila-lista-ovos');
    if (redesenharOvos && mochilaCat === 'ovos' && $('modal-mochila')?.classList.contains('aberto')
        && ((incEl && !incEl.hidden) || (ovosListaEl && !ovosListaEl.hidden))) {
      renderOvosMochila(save, incEl && !incEl.hidden ? 'incubadora' : 'ovos');
    }
  }

  // Um listener permanente para a grade, independentemente da quantidade de ovos.
  let saveOvosMochilaRenderizados;
  $('mochila-ovos')?.addEventListener('click', (evento) => {
    const ovosEl = evento.currentTarget;
    const btn = evento.target?.closest?.('button.mv1-slot[data-ovo-idx]');
    const save = saveOvosMochilaRenderizados;
    if (!btn || !ovosEl.contains(btn) || save !== ctx.getSave()) return;
    const ovos = save?.idle?.mochila?.ovos;
    const ovo = ovos?.[Number(btn.dataset.ovoIdx)];
    if (!ovo) return;
    const ativo = ovosEl.querySelector('.mv1-slot.ativo');
    if (ativo !== btn) {
      ativo?.classList.remove('ativo');
      ativo?.setAttribute('aria-pressed', 'false');
      btn.classList.add('ativo');
      btn.setAttribute('aria-pressed', 'true');
    }
    selecaoOvoMochila = { save, ovo };
    atualizarAcaoOvoSelecionado(save);
    mostrarDetalheMochila({
      nome: btn.dataset.itemNome, categoria: btn.dataset.itemCat, qtd: btn.dataset.itemQtd, desc: btn.dataset.itemDesc, ovo,
      chocarAgora: ovoChocaNaHora(ovo) ? () => {
        if (ctx.getSave() !== save) return;
        const idx = save.idle.mochila.ovos.indexOf(ovo);
        if (idx >= 0) incubarOvoSelecionadoMochila(save, idx);
      } : null,
    });
  });

  function atualizarAcaoOvoSelecionado(save) {
    const botao = $('btn-chocar-ovo'), info = $('mochila-proximo-ovo-info');
    if (!botao || !info) return;
    const ovos = save.idle.mochila.ovos;
    const selecao = selecaoOvoMochila;
    const idx = indiceOvoSelecionadoMochila(ovos, selecao?.save === save ? selecao.ovo : null);
    const acao = acaoOvoSelecionadoMochila(ovos[idx], estadoIncubadora(save).livres);
    botao.textContent = `🥚 ${acao.rotulo}`;
    botao.disabled = !acao.habilitado;
    info.textContent = acao.descricao;
  }

  function incubarOvoSelecionadoMochila(save, idx) {
    if (ctx.getSave() !== save) return;
    const focoNoDetalhe = document.activeElement?.matches('[data-chocar-agora]');
    const idle = garantirEstadoIdle(save);
    const r = incubarOvo(save, idx, Date.now());
    if (!r.ok) { ctx.mostrarToast(r.motivo, 2600); return; }
    if (!r.naHora) {
      const x = r.incubado;
      ctx.mostrarToast(`🥚 ${x.ovo.especie || 'Ovo'} na Incubadora: choca em ${minutosIncubacao(x.fim - x.inicio)}.`, 3000);
      ctx.salvar();
      renderOvosMochila(save, 'incubadora');
      selecionarAbaOvos('incubadora');
      $('btn-incubadora-ovos').focus();
      return;
    }
    {
      const on = r.onirico || { especie: r.ovo.especie, tier: r.ovo.tier || 2, nivel: 1, estrelas: 1 };
      ctx.mostrarToast(`🥚 Nasceu ${on.especie} (T${on.tier || on.raridade || 2} · Nv.${on.nivel || 1})!`, 3200);
      registrarLogIdle(idle, `🥚 Ovo chocado: ${on.especie} (T${on.tier || 2} · Nv.${on.nivel || 1})!`, 'farm');
      ctx.salvar();
      atualizarHudIdle();
      function voltarAosOvos() {
        abrirMochila('ovos');
        const vizinho = Math.min(idx, idle.mochila.ovos.length - 1);
        const card = focoNoDetalhe && vizinho >= 0
          ? $('mochila-ovos')?.querySelector(`button[data-ovo-idx="${vizinho}"]`) : null;
        (card || $('mochila-lista-ovos')?.querySelector('#btn-chocar-ovo:not(:disabled)')
          || $('btn-mochila-ovos'))?.focus({ preventScroll: !card });
      }
      if (r.ovo.tipo === 'ovoT5' || r.ovo.temporada) {
        const contexto = contextoRevelacaoOvoMochila(r.ovo);
        revelarOvo({
          ...contexto,
          modal: true,
          ovo: { ...contexto.ovo, shiny: visualOvo(r.ovo).shiny },
          recompensa: { especie: on.especie, tier: on.tier || 5, nivel: on.nivel || 1, estrelas: on.estrelas || 1, arte: ARTE_DA_ESPECIE[on.especie] || '', shiny: on.shiny === true || on.brilhante === true },
        }).then(voltarAosOvos);
      } else {
        voltarAosOvos();
      }
    }
  }

  function chocarTodosMochila(save, aba) {
    if (ctx.getSave() !== save) return;
    const r = chocarTodos(save, Date.now());
    if (!r.ok) { ctx.mostrarToast(r.motivo, 3000); return; }
    const nomes = r.chocados.map((x) => x.onirico?.especie).filter(Boolean);
    if (nomes.length) registrarLogIdle(garantirEstadoIdle(save), `🥚 Chocar todos: ${nomes.join(', ')}.`, 'farm');
    ctx.salvar();
    atualizarHudIdle();
    window.regiaoExp?.atualizarColecaoAposNascimento?.();
    const partes = [];
    if (nomes.length) partes.push(nomes.length === 1 ? `Nasceu ${nomes[0]}!` : `Nasceram: ${nomes.join(', ')}!`);
    if (r.incubados) partes.push(r.incubados === 1 ? '1 ovo na Incubadora.' : `${r.incubados} ovos na Incubadora.`);
    if (r.restantes) partes.push(`${r.restantes} ovo(s) ficaram na mochila${r.pendentesRevelacao ? ' (revelação individual ou sem vaga)' : ' (sem vaga)'}.`);
    ctx.mostrarToast(`🥚 ${partes.join(' ')}`, 4200);
    selecaoOvoMochila = null;
    renderOvosMochila(save, aba);
    $(aba === 'incubadora' ? 'btn-chocar-todos-inc' : 'btn-chocar-todos')?.focus({ preventScroll: true });
  }

  function renderOvosMochila(save, aba = 'ovos') {
    const idle = garantirEstadoIdle(save);
    const incEl = $('mochila-incubadora');
    const ovosEl = $('mochila-ovos');
    if (aba === 'incubadora' ? !incEl : !ovosEl) return;
    garantirEstiloOvos();
    const inc = estadoIncubadora(save);
    if (aba === 'incubadora') {
      const avisoLote = !inc.livres ? 'Incubadora cheia.'
        : !idle.mochila.ovos.some(ovo => ovo && !ovoChocaNaHora(ovo)) ? 'Nenhum ovo comum na mochila.'
          : 'Preenche as vagas livres com ovos comuns.';
      const vagasHtml = Array.from({ length: inc.vagas }, (_, i) => {
        const x = inc.chocando[i];
        if (!x) return `<div class="cw-ovo-vaga livre"><span class="cw-vaga-num">Vaga ${i + 1}</span><i aria-hidden="true"></i><b>Disponível</b></div>`;
        const t = tierDoOvo(x.ovo);
        const v = visualOvo(x.ovo);
        return `<div class="cw-ovo-vaga ocupada"><span class="cw-vaga-num">Vaga ${i + 1}</span>${renderIconeOvo(x.ovo, { decorativo: true })}<b>${escMochila(x.ovo.especie || 'Ovo')}</b><span class="cw-vaga-tier">T${t} · <time data-incubacao-fim="${Number(x.fim)}">${x.pronto ? 'Pronto' : minutosIncubacao(x.restanteMs)}</time></span><span class="cw-vaga-elemento" style="color:${v.cor}">${escMochila(v.nomeElemento)}${v.shiny ? ' · Brilhante' : ''}</span></div>`;
      }).join('');
      const incHtml = `<header class="cw-ovos-hero cw-inc-cena"><div>
            <img src="../../../assets/confusion/interface/mochila-v2/incubadora.webp" alt="">
            <div><h4>Incubadora</h4><p>Ovos de banner e evento chocam na hora.</p></div>
          </div><div class="cw-inc-acoes">
            <span class="cw-ovos-badge">${inc.chocando.length}/${inc.vagas} vagas ocupadas</span>
            <button type="button" class="btn-pri" id="btn-chocar-todos-inc">🥚 Chocar todos</button>
            <button type="button" class="btn-pri" id="btn-incubar-todos" aria-describedby="inc-aviso-lote">Incubar todos</button>
            <small id="inc-aviso-lote">${avisoLote}</small>
          </div></header>
          <div class="cw-ovos-painel"><div class="cw-inc-vagas">${vagasHtml}</div>
            <div class="cw-inc-rodape"><p class="sub">T1 · 5 min &nbsp; T2 · 10 min &nbsp; T3 · 20 min &nbsp; T4 · 25 min &nbsp; T5 · 50 min</p>
            ${inc.custoProximaVaga ? `<div class="cw-inc-ampliar">
              <button class="btn-sec" id="btn-vaga-incubadora" data-moeda="ouro" aria-describedby="inc-aviso-ouro">+1 vaga · ${inc.custoProximaVaga.toLocaleString('pt-BR')} ouro</button>
              <button class="btn-sec" id="btn-vaga-incubadora-mat" data-moeda="materiais" aria-describedby="inc-aviso-materiais">+1 vaga · ${Object.entries(inc.custoProximaVagaMateriais).map(([k, q]) => `${q} ${k}`).join(' · ')}</button>
              <small id="inc-aviso-ouro" data-inc-aviso="ouro"></small><small id="inc-aviso-materiais" data-inc-aviso="materiais"></small>
            </div>` : ''}</div>
          </div>`;
      const ativoInc = document.activeElement;
      const focoMoeda = ativoInc?.dataset?.moeda && incEl.contains(ativoInc) ? ativoInc.dataset.moeda : null;
      incEl.innerHTML = incHtml + `<section class="cw-ovos-painel cw-inc-historico" aria-label="Histórico de nascimentos"><h5>Histórico de nascimentos</h5>${inc.historico.length
        ? `<ul class="cw-nascimentos">${inc.historico.map((o) => `<li><b>${escMochila(o.especie)}</b> · T${escMochila(o.tier)} · Nv.${escMochila(o.nivel)}${o.brilhante ? ' · Brilhante' : ''} · <span class="sub">${escMochila(new Date(o.quando).toLocaleString('pt-BR'))}</span></li>`).join('')}</ul>`
        : '<p class="sub">Nenhum nascimento registrado ainda.</p>'}</section>`;
      atualizarAmpliacaoIncubadora(save, incEl);
      incEl.querySelector('#btn-chocar-todos-inc')?.addEventListener('click', () => chocarTodosMochila(save, 'incubadora'));
      const btnLote = incEl.querySelector('#btn-incubar-todos');
      if (ativoInc?.id === 'btn-incubar-todos') btnLote.focus({ preventScroll: true });
      btnLote.addEventListener('click', () => {
        if (ctx.getSave() !== save) return;
        const r = incubarOvosComuns(save);
        if (!r.ok) { ctx.mostrarToast(r.motivo, 2600); return; }
        ctx.salvar();
        ctx.mostrarToast(r.quantidade === 1 ? '🥚 1 ovo colocado na Incubadora.' : `🥚 ${r.quantidade} ovos colocados na Incubadora.`, 3000);
        renderOvosMochila(save, 'incubadora');
      });
      if (focoMoeda) (Array.from(incEl.querySelectorAll('button[data-moeda]:not(:disabled)')).find(b => b.dataset.moeda === focoMoeda)
        || incEl.querySelector('button[data-moeda]:not(:disabled)') || $('btn-incubadora-ovos'))?.focus({ preventScroll: true });
      incEl.querySelectorAll('[data-moeda]').forEach((btn) => btn.addEventListener('click', () => {
        if (!travaVagaIncubadora('vaga-incubadora')) return;
        const r = comprarVagaIncubadora(save, btn.dataset.moeda);
        ctx.mostrarToast(r.ok ? `Incubadora agora tem ${r.vagas} vagas.` : r.motivo, 2600);
        if (r.ok) { ctx.salvar(); atualizarHudIdle(); }
        renderOvosMochila(save, 'incubadora');
        (incEl.querySelector(`button[data-moeda="${btn.dataset.moeda}"]`) || $('btn-incubadora-ovos'))?.focus({ preventScroll: true });
      }));
    } else {
      const selecao = selecaoOvoMochila;
      const idxSelecionado = indiceOvoSelecionadoMochila(idle.mochila.ovos, selecao?.save === save ? selecao.ovo : null);
      const acaoFila = acaoOvoSelecionadoMochila(idle.mochila.ovos[idxSelecionado], inc.livres);
      const ativo = document.activeElement;
      const focoNaGrade = ovosEl.contains(ativo);
      const focoNoCard = focoNaGrade && ativo.matches('button.mv1-slot[data-ovo-idx]');
      const focoNaFila = focoNaGrade && ativo.id === 'btn-chocar-ovo';
      const idxFoco = focoNoCard ? (ativo.classList.contains('ativo') ? idxSelecionado : Number(ativo.dataset.ovoIdx)) : -1;
      if (selecao && idxSelecionado < 0) {
        selecaoOvoMochila = null;
        const det = $('mochila-detalhe');
        if (det) det.style.display = 'none';
      }
      ovosEl.innerHTML = (idle.mochila.ovos.length
        ? `<div class="card-row" style="border-color:#fbbf2466;margin-bottom:6px">
            <div><b>Ovos disponíveis: ${idle.mochila.ovos.length}</b><div class="sub" id="mochila-proximo-ovo-info">${escMochila(acaoFila.descricao)}</div></div>
            <button class="btn-pri" id="btn-chocar-ovo" aria-describedby="mochila-proximo-ovo-info" ${acaoFila.habilitado ? '' : 'disabled'}>🥚 ${escMochila(acaoFila.rotulo)}</button>
            <button type="button" class="btn-pri" id="btn-chocar-todos">🥚 Chocar todos</button>
          </div>
          <div class="mv1-grade">${idle.mochila.ovos.map((o, idx) => {
            const t = tierDoOvo(o);
            const v = visualOvo(o);
            const ovoDeCombate = ehOvoBrilhanteCombate(o);
            const nome = ovoDeCombate ? `Ovo Shiny de ${o.especie}` : o.nome || o.especie || 'Ovo Onírico';
            const origem = ovoDeCombate ? 'Onírico Shiny derrotado' : o.origem === 'reproducao' ? 'Reprodução' : o.origem;
            const desc = `Ovo T${t} · ${v.nomeElemento}${v.shiny ? ' · Brilhante' : ''} (${o.forma || 'natural'})${o.temporada ? ` · Temporada ${o.temporada}` : ''}${origem ? ` · Origem: ${origem}` : ''}.`;
            return `<button type="button" class="mv1-slot${idx === idxSelecionado ? ' ativo' : ''}" data-ovo-idx="${idx}" aria-pressed="${idx === idxSelecionado}" data-item-nome="${escMochila(nome)}" data-item-cat="Ovo T${t}" data-item-qtd="1" data-item-desc="${escMochila(desc)}">
              ${renderIconeOvo(o, { decorativo: true })}
              <b>${escMochila(nome)}</b>
              <span style="color:#fbbf24">T${t}</span>
              <span style="color:${v.cor}">${escMochila(v.nomeElemento)}${v.shiny ? ' · Brilhante' : ''}</span>
            </button>`;
          }).join('')}</div>`
        : `<div class="sub">Nenhum ovo na mochila ainda. Avance no Passe ou jogue o AFK Farm para obter ovos.</div>
          ${inc.chocando.some((x) => x.pronto) ? '<button type="button" class="btn-pri" id="btn-chocar-todos">🥚 Chocar todos</button>' : ''}`);
      if (focoNoCard || focoNaFila) {
        const destino = focoNaFila ? ovosEl.querySelector('#btn-chocar-ovo:not(:disabled)')
          : ovosEl.querySelector(`button[data-ovo-idx="${idxFoco}"]`);
        (destino || $('btn-mochila-ovos'))?.focus({ preventScroll: true });
      }
      saveOvosMochilaRenderizados = save;
      $('btn-chocar-todos')?.addEventListener('click', () => chocarTodosMochila(save, 'ovos'));
      $('btn-chocar-ovo')?.addEventListener('click', () => {
        if (ctx.getSave() !== save) return;
        const selecao = selecaoOvoMochila;
        const idx = indiceOvoSelecionadoMochila(idle.mochila.ovos, selecao?.save === save ? selecao.ovo : null);
        if (idx < 0) { atualizarAcaoOvoSelecionado(save); return; }
        incubarOvoSelecionadoMochila(save, idx);
      });
    }

  }

  function abrirMochila(catInicial = null, { devolverFoco, abaOvos } = {}) {
    const focarAoAbrir = antesDeAbrirMochila(devolverFoco);
    if (typeof catInicial === 'string') mochilaCat = catInicial;
    selecionarCatMochila(mochilaCat, abaOvos);
    abrir('modal-mochila');
    focarAoAbrir();
  }

  function renderDomadorMochila(save) {
    const idle = garantirEstadoIdle(save);
    const st = calcularStatusDetalhado(save);
    const attrs = idle.jogador.atributos || { for: 0, vit: 0, men: 0, vin: 0, sor: 0 };
    const gastos = (attrs.for || 0) + (attrs.vit || 0) + (attrs.men || 0) + (attrs.vin || 0) + (attrs.sor || 0);
    renderizarCardDomador(save, st);

    const domEl = $('domador-atributos');
    if (domEl) {
      domEl.innerHTML = `
        <div class="cw-atr-resumo">
          <div><strong class="cw-atr-pontos">${st.pontosDisponiveis} ${st.pontosDisponiveis === 1 ? 'ponto disponível' : 'pontos disponíveis'}</strong>
            <div class="cw-atr-detalhe">${gastos} investidos · Nível ${st.nivel} · XP ${st.xpNoNivel}/${st.xpNecessario} (${st.xpPct}%)</div>
            <div class="cw-atr-detalhe">${st.pontosDisponiveis ? 'Cada +1 investe um ponto.' : 'Sem pontos para distribuir agora.'} Ganhe 3 pontos por nível.</div>
          </div>
          ${gastos > 0 ? '<button type="button" class="btn-sec" id="btn-reset-attrs" aria-label="Devolver todos os pontos para redistribuir">Redistribuir</button>' : ''}
        </div>
        <div class="cw-atr-lista">${ATRIBUTOS_DOMADOR.map((a) => `
          <article class="cw-atr-item">
            <div><h5>${a.nome} · ${attrs[a.id] || 0} pts</h5><p>${a.desc}</p></div>
            <button type="button" class="btn-pri" data-add-attr="${a.id}" aria-label="Investir 1 ponto em ${a.nome}" ${st.pontosDisponiveis > 0 ? '' : 'disabled'}>+1</button>
          </article>
        `).join('')}</div>
      `;
      const atualizarAposAtributo = (id = null) => {
        const corpo = $('mochila-corpo'), topo = corpo?.scrollTop || 0;
        abrirMochila();
        if (corpo) corpo.scrollTop = topo;
        const novo = id && domEl.querySelector(`[data-add-attr="${id}"]:not(:disabled)`);
        // O último +1 desativa todos os botões. Deixe o navegador levar
        // a seção para dentro da rolagem quando o foco muda para seu título.
        const destino = novo || $('domador-secao');
        destino?.focus({ preventScroll: !id || Boolean(novo) });
        // Redistribuir pode estar visível mesmo quando o título já ficou acima da rolagem.
        if (!id) destino?.scrollIntoView({ block: 'nearest' });
      };
      domEl.querySelectorAll('[data-add-attr]').forEach((b) => {
        b.onclick = () => {
          const r = distribuirAtributoDomador(save, b.dataset.addAttr, 1);
          ctx.mostrarToast(r.ok ? `+1 em ${b.dataset.addAttr.toUpperCase()}! (Restam ${r.restantes} pts)` : r.motivo, 1800);
          ctx.salvar();
          atualizarHudIdle();
          atualizarAposAtributo(b.dataset.addAttr);
        };
      });
      $('btn-reset-attrs')?.addEventListener('click', () => {
        const r = resetarAtributosDomador(save);
        ctx.mostrarToast(`Atributos resetados! ${r.disponiveis} pontos devolvidos.`, 2200);
        ctx.salvar();
        atualizarHudIdle();
        atualizarAposAtributo();
      });
    }

    $('status-breakdown').innerHTML = st.fontes.map((f) => `
      <article class="cw-origem-card">
        <h5>${escMochila(f.nome)}</h5>
        <strong>${escMochila(f.total)}</strong>
        <p>${escMochila(f.detalhe)}</p>
      </article>
    `).join('');
  }

  function renderFragmentosMochila(save) {
    const MV1 = (p) => `../../../assets/confusion/interface/menus-v1/${p}`;

    const fragEl = $('mochila-fragmentos');
    if (fragEl) {
      const fragsSonho = fragmentosSonhoDe(save);
      const totalSonho = Object.values(fragsSonho).reduce((a, b) => a + (Number(b) || 0), 0);
      const sonhoHtml = Object.entries(fragsSonho).map(([el, qtd]) => {
        const ic = apresentacaoElemento(el).icone;
        const descCompleta = guiaFragmentoMochila(el);
        return `<button type="button" class="mv1-slot" title="${escMochila(descCompleta)}" data-item-nome="Fragmento de Sonho (${NOME_ELEMENTO[el] || el})" data-item-cat="Evolução" data-item-qtd="${qtd}" data-item-ic="${ic}" data-item-desc="${escMochila(descCompleta)}">
          <img src="${ic}" alt="${el}" onerror="this.src='${MV1('ficha/sonho-neutro.png')}'">
          <b>${NOME_ELEMENTO[el] || el}</b>
          <span style="color:#d8b4fe">${qtd}</span>
        </button>`;
      }).join('');
      fragEl.innerHTML = `
        <div class="sub" style="margin-bottom:6px">Total: <b>${totalSonho}</b> fragmentos · Toque em um fragmento para ver uso e <b>onde conseguir</b>.</div>
        <div class="mv1-grade">${sonhoHtml}</div>
      `;
      fragEl.querySelectorAll('.mv1-slot').forEach((btn) => {
        btn.onclick = () => {
          fragEl.querySelectorAll('.mv1-slot').forEach((x) => x.classList.remove('ativo'));
          btn.classList.add('ativo');
          mostrarDetalheMochila({ nome: btn.dataset.itemNome, categoria: btn.dataset.itemCat, qtd: btn.dataset.itemQtd, desc: btn.dataset.itemDesc, icone: btn.dataset.itemIc });
          manterItemMochilaVisivel(btn);
        };
      });
    }
  }

  function renderChefesMochila(save) {
    const idle = garantirEstadoIdle(save);
    const chefesEl = $('mochila-chefes');
    if (chefesEl) {
      const chefesHtml = Object.entries(CHEFES_REVANCHE_CATALOGO).map(([bossId, def]) => {
        const qtd = saldoFragmentosChefe(save, bossId);
        return `<div class="card-row">
          <div style="display:flex;align-items:center;gap:10px">
            <img src="${mochilaArte('chefes')}" alt="" style="width:32px;height:32px;object-fit:contain">
            <div><b>Fragmento · ${def.nome}</b><div class="sub">Junte 10 para criar ${def.especieRecrutavel} (Nv.1 · T5 · +20%) em Caçadas &amp; Chefes.</div></div>
          </div>
          <b style="color:#fbbf24">${qtd}/10</b>
        </div>`;
      }).join('');
      const exclusivos = itensExclusivosChefeMochila(idle.mochila.itensExclusivosChefe);
      const excHtml = exclusivos.length
        ? `<div class="sec-tit">Drops Exclusivos</div>${exclusivos.map(({ nome, qtd }) => `<div class="card-row"><div><b>${escMochila(nome)}</b><div class="sub">Drop exclusivo obtido em Revanche de Chefe.</div></div><b>×${escMochila(qtd)}</b></div>`).join('')}`
        : '<div class="sub" style="margin-top:6px">Derrote chefes em Revanche para obter drops exclusivos.</div>';
      chefesEl.innerHTML = chefesHtml + excHtml;
    }
  }

  function renderItensMochila(save) {
    const idle = garantirEstadoIdle(save);
    const itensEl = $('mochila-itens');
    if (itensEl) {
      const artesPocao = { pocao_xp_p: 'pocao-pequena', pocao_xp_m: 'pocao-media' };
      const pocoes = itensPocoesXpParaMochila(idle.hw?.pocoes || {}).map((it) =>
        artesPocao[it.id] ? { ...it, ic: mochilaArte(artesPocao[it.id]) } : it);
      const tickets = [
        { nome: 'Tickets de Invocação', cat: 'Banner', qtd: idle.exp?.tickets || 0, desc: 'Usados no Banner de Invocação (×1 ou ×10).', ic: mochilaArte('ticket-invocacao') },
        { nome: 'Tickets Semanais', cat: 'Banner', qtd: saldoTicketsBanner(save, 'semanal'), desc: 'Usados no banner semanal.', ic: mochilaArte('ticket-invocacao') },
        { nome: 'Tickets de Batalha Rápida', cat: 'Campanha Mini', qtd: saldoTicketsRapidaMini(save), desc: 'Usados na Campanha Mini. Cada Batalha Rápida em uma fase com 3★ usa 1 ticket.', ic: mochilaArte('ticket-invocacao') },
        ...(Number(idle.exp?.ticketsQuinzenais) > 0 ? [{ nome: 'Tickets Quinzenais', cat: 'Legado', qtd: idle.exp.ticketsQuinzenais, desc: 'Saldo preservado; o antigo banner quinzenal não está disponível.', ic: mochilaArte('ticket-invocacao') }] : []),
        ...(Number(idle.exp?.ticketsMensais) > 0 ? [{ nome: 'Tickets Mensais', cat: 'Legado', qtd: idle.exp.ticketsMensais, desc: 'Saldo preservado; o antigo banner mensal não está disponível.', ic: mochilaArte('ticket-invocacao') }] : []),
        { nome: 'Tickets de Halloween', cat: 'Evento', qtd: idle.hw?.tickets || 0, desc: 'Saldo separado usado no Banner Sazonal de Halloween.', ic: '../../../assets/confusion/interface/eventos/halloween/itens/ticket.webp' },
        { nome: 'Doces de Halloween', cat: 'Evento', qtd: idle.hw?.doces || 0, desc: 'Compram itens na Loja da Torre de Halloween.', ic: mochilaArte('doce-halloween') },
      ];
      const listaItens = [...tickets, ...itensFazendaOficinaMochila(save), ...pocoes];
      itensEl.innerHTML = `${pocoes.length ? '<p class="sub mochila-pocoes-info">As poções de XP de Onírico não podem ser usadas no Domador principal.</p>' : ''}<div class="mv1-grade">${listaItens.map((it) => `
        <button type="button" class="mv1-slot" data-item-nome="${escMochila(it.nome)}" data-item-cat="${escMochila(it.cat)}" data-item-qtd="${escMochila(it.qtd)}" data-item-ic="${escMochila(it.ic || '')}" data-item-icone-alvo="${escMochila(it.icAlvo || '')}" data-item-alvo="${escMochila(it.alvo || '')}" data-item-desc="${escMochila(it.desc)}">
          ${it.ic ? (it.icAlvo
            ? `<span class="mv1-item-icone"><img src="${it.ic}" alt=""><img class="mv1-item-alvo" src="${it.icAlvo}" alt=""></span>`
            : `<img src="${it.ic}" alt="" onerror="this.style.display='none'">`) : '<span style="font-size:22px;line-height:32px">📦</span>'}
          <b>${escMochila(it.nome)}</b>
          <span style="color:#fde68a">×${it.qtd}</span>
        </button>
      `).join('')}</div>`;
      itensEl.querySelectorAll('.mv1-slot').forEach((btn) => {
        btn.onclick = () => {
          itensEl.querySelectorAll('.mv1-slot').forEach((x) => x.classList.remove('ativo'));
          btn.classList.add('ativo');
          mostrarDetalheMochila({ nome: btn.dataset.itemNome, categoria: btn.dataset.itemCat, qtd: btn.dataset.itemQtd, desc: btn.dataset.itemDesc, icone: btn.dataset.itemIc, iconeAlvo: btn.dataset.itemIconeAlvo });
          manterItemMochilaVisivel(btn);
        };
      });
    }
  }

  // ---- Temporada, Passe 100 Níveis (trilha navegável), Login 7 Dias (painel próprio) & Missões Diárias ----
  let trilhaFaixa = 0; // 0: 1..25, 1: 26..50, 2: 51..75, 3: 76..100
  let trilhaScrollSalvo = 0;
  const MV1_P = (p) => `../../../assets/confusion/interface/menus-v1/${p}`;
  const PASSE_V2_P = (p) => `../../../assets/confusion/interface/passe-dinossauros-v2/${p}`;
  const iconesPremioPasse = {
    'icone-tiranox': 'icones/tiranox.png',
    'icone-tricerax': 'icones/tricerax.png',
    'icone-veloxar': 'icones/veloxar.png',
    'icone-pteronox': 'icones/pteronox.png',
  };
  // Associa as quatro artes novas às recompensas premium existentes pelos motivos visuais; IDs e níveis vêm das regras.
  const moldurasPremioPasse = {
    'ambar-fossil': 'molduras/asas-de-ambar.png',
    'ossada-antiga': 'molduras/coroa-primeva.png',
    'pegadas-no-barro': 'molduras/samambaia-real.png',
    'vulcao-adormecido': 'molduras/crista-de-obsidiana.png',
  };
  const ASSET_P = (p) => `../../../assets/confusion/interface/${p}`;
  const ORN_P = (p) => PASSE_V2_P(`ornamentos/${p}`);
  const plural = (q, um, varios) => (Number(q) === 1 ? um : varios);
  // Descreve o prêmio para a trilha: ícone (artes já existentes do jogo), quantidade e nome curto.
  function descPremioPasse(premio, premium = false) {
    if (!premio) return { ic: '', qtd: 0, nome: '', moldura: false };
    const q = Number(premio.qtd) || 0;
    const tier = Math.max(1, Math.min(5, Number(premio.tier) || 2));
    switch (premio.tipo) {
      case 'diamantes': return { ic: ASSET_P('kit-v2/recursos/diamante.png'), qtd: q, nome: 'Diamantes' };
      case 'tickets': return { ic: ASSET_P('kit-v2/recursos/ticket.png'), qtd: q, nome: plural(q, 'Ticket de Invocação', 'Tickets de Invocação') };
      case 'ticketsEvento': return { ic: ASSET_P('eventos/halloween/itens/ticket.webp'), qtd: q, nome: plural(q, 'Ticket Sazonal · Halloween', 'Tickets Sazonais · Halloween') };
      case 'ticketsMensais': return { ic: ASSET_P('invocacao-v1/tickets/mensal.png'), qtd: q, nome: plural(q, 'Ticket Mensal', 'Tickets Mensais') };
      case 'ticketsQuinzenais': return { ic: ASSET_P('invocacao-v1/tickets/quinzenal.png'), qtd: q, nome: plural(q, 'Ticket Quinzenal', 'Tickets Quinzenais') };
      case 'fragmentosSonho': return { ic: ASSET_P('kit-v2/recursos/fragmento-de-sonho.png'), qtd: q, nome: 'Fragmentos de Sonho' };
      case 'essencia': {
        const tam = ['menor', 'media', 'maior'].includes(premio.tamanho) ? premio.tamanho : 'menor';
        return { ic: ASSET_P(`kit-v2/recursos/essencia-${tam}.png`), qtd: q, nome: premio.par ? `Essências (${premio.par})` : 'Essências' };
      }
      case 'ovo': return { ic: MV1_P(`passe/ovo-t${tier}.png`), qtd: 0, nome: `Ovo T${tier}`, destaque: true };
      case 'ovoT5':
      case 'ovoT5Temporada': return { ic: PASSE_V2_P('ovo-t5-dinossauro.png'), qtd: 0, nome: premio.texto || 'Ovo T5', destaque: true };
      case 'ovoT5Permanente': return { ic: MV1_P('passe/ovo-t5.png'), qtd: 0, nome: premio.texto || 'Ovo T5 Permanente', destaque: true };
      case 'moldura': return { ic: MV1_P('passe/moldura-garras-de-ambar.png'), qtd: 0, nome: premio.nome || premio.texto, tipoTxt: 'Moldura', destaque: true };
      case 'acessorio': return { ic: MV1_P('passe/colar-dente-fossil.png'), qtd: 0, nome: premio.nome || premio.texto, tipoTxt: 'Acessório' };
      case 'casa': return { ic: MV1_P('passe/samambaia-jurassica.png'), qtd: 0, nome: premio.nome || premio.texto, tipoTxt: 'Casa' };
      case 'montaria': return { ic: MV1_P('passe/fossil-de-ambar.png'), qtd: 0, nome: premio.nome || premio.texto, tipoTxt: 'Montaria', destaque: true };
      case 'iconePerfil': return { ic: iconesPremioPasse[premio.id] ? PASSE_V2_P(iconesPremioPasse[premio.id]) : PASSE_V2_P('brasao-premium.png'), qtd: 0, nome: premio.nome || premio.texto, tipoTxt: 'Ícone de perfil', destaque: true };
      case 'molduraPerfil': return { ic: moldurasPremioPasse[premio.id] ? PASSE_V2_P(moldurasPremioPasse[premio.id]) : MV1_P('passe/moldura-garras-de-ambar.png'), qtd: 0, nome: premio.nome || premio.texto, tipoTxt: 'Moldura de perfil', moldura: true, destaque: true };
      default: return { ic: premium ? PASSE_V2_P('brasao-premium.png') : MV1_P('login/icone-presente.png'), qtd: q, nome: premio.texto || 'Recompensa' };
    }
  }
  function htmlPremioPasse(premio, premium, textoFallback, temaId) {
    const d = descPremioPasse(premio, premium);
    const nome = d.nome || textoFallback || '';
    const alt = `${premium ? 'Recompensa Premium' : 'Recompensa grátis'}: ${premio?.texto || nome}`;
    // Fora da edição Dinossauros, use o ícone canônico da espécie do ovo.
    // Caso uma edição futura misture espécies, exiba o modelo neutro.
    const ovoDeOutroTema = temaId !== 'dinossauros' && ['ovoT5', 'ovoT5Temporada'].includes(premio?.tipo);
    if (ovoDeOutroTema) garantirEstiloOvos();
    const marcaOvo = ovoDeOutroTema
      ? renderIconeOvo({ especie: premio.elenco?.length > 1 ? undefined : premio.especie }, { tamanho: 38, decorativo: true }) : '';
    return `<div class="passe-premio-ico${d.moldura ? ' moldura' : ''}${d.destaque ? ' destaque' : ''}">
          ${marcaOvo || (d.ic ? `<img class="prem${d.moldura ? ' moldura' : ''}" src="${d.ic}" alt="${alt}" loading="lazy" onerror="this.style.visibility='hidden'">` : '')}
          ${d.qtd ? `<b class="passe-premio-qtd">×${d.qtd}</b>` : ''}
        </div>
        <div class="passe-premio-nome">${d.tipoTxt ? `<small>${d.tipoTxt}</small>` : ''}${nome}</div>`;
  }

  function renderizarTrilhaPasse(save) {
    const agora = Date.now();
    const itens = trilhaPasse(save, agora);
    const temaId = edicaoDe(agora).tema.id;
    const navEl = $('temp-trilha-nav');
    const trilhaEl = $('temp-trilha');
    if (!navEl || !trilhaEl) return;
    trilhaEl.classList.add('mv1-trilha');
    const faixas = [[1, 25], [26, 50], [51, 75], [76, 100]];
    navEl.innerHTML = faixas.map(([a, b], i) => `
      <button class="btn-sec" data-faixa="${i}" aria-pressed="${trilhaFaixa === i}">Nv.${a}–${b}</button>
    `).join('');
    navEl.querySelectorAll('[data-faixa]').forEach((b) => {
      b.onclick = () => {
        trilhaFaixa = Number(b.dataset.faixa); trilhaScrollSalvo = 0; renderizarTrilhaPasse(save);
        navEl.querySelector(`[data-faixa="${trilhaFaixa}"]`)?.focus({ preventScroll: true });
      };
    });
    const [ini, fim] = faixas[trilhaFaixa] || [1, 25];
    const corEst = { coletado: '#4ade80', pronto: '#fbbf24', liberado: '#cbd5e1', bloqueado: '#cbd5e1' };
    const rotEst = {
      coletado: `<img class="mv1-ico" src="${MV1_P('comum/icone-resgatado.png')}" alt=""> Coletado`,
      pronto: '★ Disponível para resgatar',
      liberado: '⌛ Aguardando XP',
      bloqueado: 'Calendário',
    };
    const statusPasse = (it, estado) => estado === 'bloqueado'
      ? `<img class="mv1-ico" src="${MV1_P('comum/icone-cadeado.png')}" alt=""> Bloqueado · Dia ${it.diaAbertura}`
      : rotEst[estado] || 'Aguardando XP';
    const premiumAtivo = Boolean(save.idle?.passe?.premium || save.passe?.premium);
    const premioPremiumTexto = (it) => {
      if (it.premioPremium?.texto) return it.premioPremium.texto;
      if (it.nivel === 100) return '🥚 Ovo T5 Dinossauro + T5 Permanente';
      if (it.nivel === 10) return '🖼️ Moldura Âmbar Fóssil';
      if (it.nivel === 30) return '🖼️ Moldura Ossada Antiga';
      if (it.nivel === 60) return '🖼️ Moldura Pegadas no Barro';
      if (it.nivel % 10 === 0) return '🎟️ +4 Tickets Especiais';
      if (it.premio?.diamantes) return `💎 ${it.premio.diamantes * 2} (2×)`;
      return '💎 2× + Materiais';
    };
    const infoTrilha = infoPasse(save, agora);
    const nivelAtual = infoTrilha.nivel;
    const tituloPremium = `${rotuloPassePremium(agora)} (${infoTrilha.precoPremium.toLocaleString('pt-BR')} 💎)`;
    trilhaEl.innerHTML = itens.slice(ini - 1, fim).map((it) => {
      const eventoInativo = it.premioPremium?.tipo === 'ticketsEvento' && !eventoAtivo(agora);
      const estPrem = eventoInativo ? 'evento-inativo' : premiumAtivo ? it.estadoPremium : 'premium-inativo';
      const atual = it.nivel === nivelAtual + 1;
      return `<div class="passe-col-dupla${atual ? ' atual' : ''}${it.nivel <= nivelAtual ? ' alcancado' : ''}">
        <b class="passe-nivel"><span>${it.nivel}</span>${atual ? '<i>Próximo</i>' : ''}</b>
        <div class="mv1-passe-card" data-passe-estado="${it.estado}">
          <span class="mv1-passe-tag gratis">Grátis</span>
          ${htmlPremioPasse(it.premio, false, it.premio.texto, temaId)}
          <span class="passe-premio-status" style="color:${corEst[it.estado] || '#cbd5e1'}">${statusPasse(it, it.estado)}</span>
        </div>
        <div class="mv1-passe-card premium ${premiumAtivo ? '' : 'bloq'}" data-passe-estado="${estPrem}" title="${escMochila(premiumAtivo ? 'Trilha Premium ativa' : tituloPremium)}">
          <span class="mv1-passe-tag prem"><img src="${ORN_P('coroa-premium.svg')}" alt=""> Premium</span>
          ${htmlPremioPasse(it.premioPremium, true, premioPremiumTexto(it), temaId)}
          <span class="passe-premio-status" style="color:${premiumAtivo ? (corEst[it.estadoPremium] || '#fde68a') : '#e9d5a1'}">${eventoInativo ? 'Evento inativo · ticket indisponível' : premiumAtivo ? statusPasse(it, estPrem) : `<img class="mv1-ico" src="${ORN_P('cadeado-dourado.svg')}" alt=""> Premium não ativado`}</span>
        </div>
      </div>`;
    }).join('');
    trilhaEl.scrollLeft = trilhaScrollSalvo;
  }

  function renderizarPainelLogin7d() {
    const save = ctx.getSave();
    const info = infoLogin7Dias(save);
    const resumoEl = $('login-7d-resumo');
    const gradeEl = $('login-7d-grade');
    const btnCol = $('btn-login-7d-coletar');
    if (!resumoEl || !gradeEl) return;
    resumoEl.innerHTML = info.jaColetouHoje
      ? `<b>Login de hoje já coletado!</b> (${info.coletados}/7 dias concluídos) · Próximo prêmio (Dia ${info.proximoDia}): <b>${info.proximoPremio.icone} ${info.proximoPremio.texto}</b>`
      : `<b>Dia ${info.diaDisponivel}/7 disponível agora!</b> · Coletados: ${info.coletados}/7 · Prêmio de hoje: <b>${info.proximoPremio.icone} ${info.proximoPremio.texto}</b>`;
    gradeEl.innerHTML = info.dias.map((d) => {
      const icone = {
        diamantes: 'kit-v2/recursos/diamante.png',
        tickets: 'kit-v2/recursos/ticket.png',
        fragmentos: 'kit-v2/recursos/fragmento-de-sonho.png',
        pocao: 'mochila-v2/pocao-media.webp',
        ovo: 'menus-v1/passe/ovo-t4.png',
      }[d.tipo] || 'menus-v1/login/icone-presente.png';
      const tag = d.estado === 'disponivel' ? 'Disponível' : d.estado === 'coletado' ? 'Coletado' : 'Em breve';
      return `<div class="mv1-login-card" data-login-estado="${d.estado}">
        <b>Dia ${d.dia}</b>
        <img class="passe-login-icone" src="${ASSET_P(icone)}" alt="" width="34" height="34">
        <span>${escMochila(d.texto)}</span>
        <strong class="passe-login-estado">${tag}</strong>
      </div>`;
    }).join('');
    if (btnCol) {
      btnCol.disabled = info.jaColetouHoje;
      btnCol.textContent = info.jaColetouHoje ? '✓ Recompensa de Hoje Coletada' : `🎁 Coletar Dia ${info.diaDisponivel}/7`;
    }
  }

  function mostrarLoginSobrePasse(visivel) {
    const painel = $('painel-login-7d');
    if (!painel) return;
    painel.style.display = visivel ? 'block' : 'none';
    $('temp-corpo').inert = visivel;
    const cabecalho = $('modal-temporada').querySelector('.passe-cabecalho');
    if (cabecalho) cabecalho.inert = visivel;
  }

  let loginPelasDiarias = false;
  function abrirLogin7dSobrePasse(pelasDiarias = false) {
    loginPelasDiarias = pelasDiarias;
    const trilhaEl = $('temp-trilha');
    if (trilhaEl) trilhaScrollSalvo = trilhaEl.scrollLeft;
    renderizarPainelLogin7d();
    mostrarLoginSobrePasse(true);
    const painel = $('painel-login-7d');
    if (painel) {
      aplicarFundoTelaSobDemanda(painel, 'login-7-dias');
      (painel.querySelector('#btn-login-7d-coletar:not(:disabled)') || $('btn-login-7d-fechar'))?.focus();
    }
  }

  function fecharLogin7dParaTrilha() {
    const voltarAsDiarias = loginPelasDiarias;
    loginPelasDiarias = false;
    const calendarioAberto = $('temp-resumo')?.querySelector('details.passe-info')?.open;
    mostrarLoginSobrePasse(false);
    abrirTemporada(true);
    // Voltar ao Passe mantém a ajuda que estava aberta antes do Login.
    const calendario = $('temp-resumo')?.querySelector('details.passe-info');
    if (calendario && calendarioAberto) calendario.open = true;
    const trilhaEl = $('temp-trilha');
    if (trilhaEl) trilhaEl.scrollLeft = trilhaScrollSalvo;
    const diario = voltarAsDiarias ? $('temp-diarias') : null;
    const origem = diario?.querySelector('[data-ir-painel="login-diario"]') ||
      diario?.querySelector('[data-temp-login-titulo]');
    if (origem) origem.focus();
    else $('btn-login-diario')?.focus({ preventScroll: true });
  }

  function abrirTemporada(preservarPosicao = false) {
    if (!$('modal-temporada')?.classList.contains('aberto')) mostrarLoginSobrePasse(false);
    const save = ctx.getSave();
    const idle = garantirEstadoIdle(save);
    const agora = Date.now();
    const info = infoPasse(save, agora);
    const nomeOvoFinal = escMochila(premioNivel(info.niveis, edicaoDe(agora).tema).texto);
    const nivelMaximo = info.nivel >= info.niveis;
    const calendarioAberto = preservarPosicao && $('temp-resumo')?.querySelector('details.passe-info')?.open;
    const trilhaEl = $('temp-trilha');
    if (preservarPosicao && trilhaEl) trilhaScrollSalvo = trilhaEl.scrollLeft;
    else if (!preservarPosicao) {
      trilhaFaixa = Math.min(3, Math.floor(Math.max(0, info.nivel) / 25));
      trilhaScrollSalvo = 0;
    }

    const proxTxt = info.proximo
      ? `<small>Próxima recompensa grátis · Nível ${info.proximo.nivel}</small><strong>${info.proximo.premio.texto}</strong><small>${info.proximo.liberado ? `Faltam ${Math.max(0, info.xpPorNivel - info.xpNoNivel).toLocaleString('pt-BR')} XP para subir` : `Calendário: libera dia ${info.proximo.dia} · ${info.proximo.data}`}</small>`
      : `<small>Trilha completa</small><strong>Nível ${info.niveis} alcançado</strong><small>${nomeOvoFinal} · ${info.t5Pago ? 'Entregue' : 'Pronto para resgatar'}</small>`;
    const faixaTxt = info.proximaFaixa
      ? ` · Próxima faixa (Nv.${info.proximaFaixa.ate}) abre dia ${info.proximaFaixa.dia} (${info.proximaFaixa.data})`
      : ' · Todas as faixas liberadas';

    $('temp-resumo').innerHTML = `
      <div class="passe-visao"><section class="passe-progresso" aria-label="Progresso do Passe">
        <small>Passe ${info.tema} · ${info.edicao}</small><strong>Nível ${info.nivel} de ${info.niveis}</strong>
        <progress aria-label="XP do nível do Passe" value="${nivelMaximo ? info.xpPorNivel : info.xpNoNivel}" max="${info.xpPorNivel}"></progress>
        <small>${nivelMaximo ? 'Nível máximo alcançado' : `${info.xpNoNivel.toLocaleString('pt-BR')} / ${info.xpPorNivel.toLocaleString('pt-BR')} XP no nível`} · Resgatado até nível ${info.resgatado}</small>
      </section><section class="passe-proxima" aria-label="Próximo prêmio">${proxTxt}</section></div>
      <details class="passe-info"><summary>Calendário do Passe · Dia ${info.dia}/${info.dias}</summary>
      <b>Marco Nv.${info.niveis}:</b> ${nomeOvoFinal} · Na eclosão: Onírico T5 no Nv.1<br>
      <b>Calendário (dia ${info.dia}/${info.dias}):</b> cota ${info.liberada.toLocaleString('pt-BR')} XP (Nv.${info.nivelLiberado} · +${info.cotaDia}/dia) · ${info.noTeto ? '<b>Cota atingida</b> (ouro, XP normal e Idle continuam)' : `Recuperável: <b>${info.recuperavel.toLocaleString('pt-BR')} XP</b>`}${faixaTxt}
      </details>
    `;
    const calendario = calendarioAberto ? $('temp-resumo')?.querySelector('details.passe-info') : null;
    if (calendario) calendario.open = true;
    const btnColetar = $('btn-passe-coletar');
    if (btnColetar) btnColetar.disabled = info.aResgatar <= 0 && info.aResgatarPremium <= 0;
    const btnComprar = $('btn-passe-comprar');
    if (btnComprar) {
      btnComprar.disabled = !info.proximo || !info.proximo.liberado;
      btnComprar.textContent = !info.proximo
        ? '✓ Nv.100 Concluído'
        : info.proximo.liberado
          ? `💎 Comprar Nv.${info.proximo.nivel} (${info.proximo.preco}💎 · ${info.proximo.premio.texto})`
          : `🔒 Nv.${info.proximo.nivel} abre ${info.proximo.data} (${info.proximo.preco}💎)`;
    }
    const loginInfo = infoLogin7Dias(save);
    const btnLogin = $('btn-login-diario');
    if (btnLogin) {
      btnLogin.textContent = loginInfo.jaColetouHoje ? `🎁 Login 7d (${loginInfo.coletados}/7)` : `🎁 Login 7d (Dia ${loginInfo.diaDisponivel} pronto!)`;
    }
    renderizarTrilhaPasse(save);

    const reputacao = infoReputacaoDiaria(idle);
    const diaDasDiarias = idle.diarias.dia;
    $('temp-diarias').innerHTML = `
      ${reputacao ? `<section aria-label="Reputação diária" class="reputacao-diaria">
        <b data-temp-reputacao-titulo tabindex="-1">Reputação diária · ${reputacao.pontos}/100</b>
        <progress aria-label="Pontos de reputação diária" max="100" value="${reputacao.pontos}"></progress>
        <p class="sub">Conclua 5 atividades à sua escolha. Cada uma vale 20 pontos; não é preciso fazer todas.</p>
        <div class="reputacao-marcos">${reputacao.marcos.map(m =>
          `<button type="button" class="${m.pronto && !m.resgatado ? 'btn-pri' : 'btn-sec'}" data-marco-diario="${m.meta}" aria-label="${m.resgatado ? 'Resgatado' : 'Resgatar'} marco diário de ${m.meta} pontos" ${!m.pronto || m.resgatado ? 'disabled' : ''}>${m.resgatado ? '✓' : '🎁'} ${m.meta}<small>${escMochila(m.gold)} Ouro · ${escMochila(m.xpPasse)} XP</small></button>`
        ).join('')}</div>
      </section>` : '<p class="sub">O progresso e os prêmios de hoje foram mantidos. A trilha de Reputação começa na próxima virada diária.</p>'}
      ${idle.diarias.itens.filter((m) => m && typeof m === 'object').map((m) => `
        <div class="card-row">
          <div>
            <b${m.painel === 'login-diario' ? ' data-temp-login-titulo tabindex="-1"' : ''}>${escMochila(m.titulo)}</b> (${escMochila(m.progresso)}/${m.meta})
            <div class="sub">${reputacao ? '+20 pontos de reputação' : `Recompensa: +${escMochila(m.gold)}g · +${escMochila(m.xpPasse)} XP Passe`}</div>
          </div>
          <div style="display:flex;gap:5px">
            ${m.resgatada || (reputacao && m.progresso >= m.meta) ? '<span class="tag" style="color:#4ade80">✓ Feita</span>'
              : m.progresso >= m.meta
                ? `<button class="btn-pri" data-resg-dm="${escMochila(m.id)}">Resgatar</button>`
                : `<button class="btn-sec" ${m.painel ? `data-ir-painel="${escMochila(m.painel === 'mochila-ovos' && m.tipo === 'nascimento' ? 'mochila-ovos:incubadora' : m.painel)}"` : `data-ir-dm="${escMochila(m.mapaSugerido)}"`}>${escMochila(m.acaoRotulo || 'Ir caçar')}</button>`}
          </div>
        </div>
      `).join('')}
    `;
    $('temp-diarias').querySelectorAll('[data-marco-diario]').forEach(b => {
      b.onclick = () => {
        const tinhaFoco = document.activeElement === b;
        const agoraResgate = Date.now();
        const virouDia = garantirEstadoIdle(save, agoraResgate).diarias.dia !== diaDasDiarias;
        const r = virouDia ? null : resgatarMarcoDiario(save, Number(b.dataset.marcoDiario), agoraResgate);
        if (r) {
          ctx.mostrarToast(`+${r.gold}g · +${r.xpPasse} XP do Passe`, 2400);
          ctx.salvar(); atualizarHudIdle();
        } else {
          ctx.mostrarToast(virouDia ? 'As missões diárias viraram. Confira a lista de hoje.' : 'Este marco não está mais disponível.', 2400);
        }
        abrirTemporada(true);
        if (tinhaFoco) {
          const diarias = $('temp-diarias');
          (diarias.querySelector('[data-marco-diario]:not(:disabled)') ||
            diarias.querySelector('[data-temp-reputacao-titulo]'))?.focus({ preventScroll: true });
        }
      };
    });
    $('temp-diarias').querySelectorAll('[data-resg-dm]').forEach((b) => {
      b.onclick = () => {
        const ok = resgatarDiaria(save, b.dataset.resgDm);
        if (ok) { ctx.mostrarToast(`+${ok.gold}g e +${ok.xpPasse} XP do Passe!`, 2400); ctx.salvar(); atualizarHudIdle(); abrirTemporada(true); }
      };
    });
    $('temp-diarias').querySelectorAll('[data-ir-painel]').forEach((b) => {
      b.onclick = () => {
        const [painel, aba] = String(b.dataset.irPainel).split(':');
        if (painel === 'login-diario') { abrirLogin7dSobrePasse(true); return; }
        if (painel === 'idle' && !CAMPANHA_PRINCIPAL_ATIVA && window.regiaoIdleHunts?.abrir) {
          const seletor = $('modal-idle-hunts');
          b.focus({ preventScroll: true });
          escolherAreaTempoReal();
          if (!seletor?.classList.contains('aberto')) { fechar('modal-temporada'); return; }
          // Cancelar só fecha a escolha. O Passe sai apenas quando uma caçada começa.
          const observador = new MutationObserver(() => {
            if (seletor.classList.contains('aberto')) return;
            observador.disconnect();
            if (ctx.tela.ativa?.()) fechar('modal-temporada');
          });
          observador.observe(seletor, { attributes: true, attributeFilter: ['class'] });
          return;
        }
        fechar('modal-temporada');
        if (painel === 'idle') escolherAreaTempoReal();
        else if (painel === 'mochila-ovos') abrirMochila('ovos', { abaOvos: aba === 'incubadora' ? aba : 'ovos' });
        else if (painel === 'mochila-fusao' || (painel === 'torres' && aba === '3')) abrirMochila('fusao');
        else window.regiaoExp?.abrir(painel, Number(aba) || 0);
      };
    });
    $('temp-diarias').querySelectorAll('[data-ir-dm]').forEach((b) => {
      b.onclick = async () => {
        fechar('modal-temporada');
        fechar('modal-exp');
        await ctx.viajarParaMapa(b.dataset.irDm, true);
        setTimeout(() => { window.regiao1?.interagir?.(); }, 350);
      };
    });

    const btnPrem = $('btn-passe-premium');
    if (btnPrem) {
      const ativoPrem = Boolean(info.premium);
      btnPrem.disabled = ativoPrem;
      btnPrem.textContent = ativoPrem ? 'Passe Premium Ativo' : `Ativar Premium (${(PASSE_CFG.precoPremium).toLocaleString('pt-BR')} 💎)`;
    }
    const tempCorpo = $('temp-corpo');
    abrir('modal-temporada');
    if (!preservarPosicao) {
      if (tempCorpo) tempCorpo.scrollTop = 0;
      if (trilhaEl) trilhaEl.scrollLeft = 0;
    }
  }

  function abrirDiarias() {
    const origem = document.querySelector('#modal-exp.aberto [data-mis-abrir="diarias"]');
    const destino = $('modal-temporada');
    const estavaAberto = destino?.classList.contains('aberto');
    abrirTemporada();
    $('temp-diarias')?.scrollIntoView({ block: 'start' });
    if (!origem || estavaAberto || !destino?.classList.contains('aberto')) return;

    const visivel = el => el?.isConnected && el.getClientRects().length &&
      getComputedStyle(el).visibility === 'visible';
    const noTopo = el => visivel(el) && !document.querySelector('dialog[open], #res-batalha-overlay') &&
      ![...document.querySelectorAll('.modal-bg.aberto')].some(outro =>
        outro !== el && Number(outro.style.zIndex) > Number(el.style.zIndex));
    const aoTab = e => {
      if (e.key !== 'Tab' || e.defaultPrevented || !noTopo(destino)) return;
      const controles = [...destino.querySelectorAll('button, a[href], input, select, textarea, summary, [tabindex]')]
        .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') &&
          !el.closest('[hidden], [inert], [aria-hidden="true"]') && visivel(el));
      const ativo = document.activeElement;
      if (!controles.length || (destino.contains(ativo) && ativo !== (e.shiftKey ? controles[0] : controles.at(-1)))) return;
      e.preventDefault();
      (e.shiftKey ? controles.at(-1) : controles[0]).focus();
    };
    document.addEventListener('keydown', aoTab, true);
    const observer = new MutationObserver(() => {
      if (destino.classList.contains('aberto')) return;
      observer.disconnect();
      document.removeEventListener('keydown', aoTab, true);
      if (visivel(origem) && noTopo(origem.closest('.modal-bg'))) origem.focus({ preventScroll: true });
    });
    observer.observe(destino, { attributes: true, attributeFilter: ['class'] });
    const titulo = destino.querySelector('.passe-diarias .sec-tit');
    if (titulo && noTopo(destino)) {
      titulo.tabIndex = -1;
      titulo.scrollIntoView({ block: 'nearest' });
      titulo.focus({ preventScroll: true });
    }
  }

  function confirmarCompraPasse(tipo, botaoOrigem) {
    const save = ctx.getSave();
    const inicial = cotacaoGastoPasse(save, tipo);
    if (!inicial) {
      ctx.mostrarToast('Esta compra do Passe não está disponível.', 2800);
      return;
    }
    if (inicial.saldo < inicial.custo) {
      ctx.mostrarToast(`Precisa de ${inicial.custo.toLocaleString('pt-BR')} 💎.`, 2800);
      return;
    }
    let agoraValidado;
    confirmarGastoDiamantes({
      titulo: tipo === 'premium' ? 'Ativar Passe Premium?' : 'Comprar nível do Passe?',
      descricao: inicial.item,
      custo: inicial.custo,
      saldo: inicial.saldo,
      botaoOrigem,
      validar: () => {
        const agora = Date.now();
        const atual = ctx.getSave() === save && $('modal-temporada')?.classList.contains('aberto')
          ? cotacaoGastoPasse(save, tipo, agora) : null;
        if (!conferirCotacaoPasse(inicial, atual)) {
          ctx.mostrarToast('A compra mudou ou ficou indisponível. Confira o Passe e tente de novo.', 3200);
          return false;
        }
        agoraValidado = agora;
        return true;
      },
      aoConfirmar: () => {
        if (agoraValidado === undefined || ctx.getSave() !== save) return;
        const agora = agoraValidado;
        agoraValidado = undefined; // a cotação só pode ser usada uma vez
        const anterior = save.idle.passe;
        const tinhaPasse = Object.hasOwn(save.idle, 'passe');
        const campos = tipo === 'premium' ? ['premium', 'premiumPagoEm'] : ['xp', 'comprados'];
        const antes = campos.map(chave => [chave, anterior?.[chave], anterior != null && Object.hasOwn(anterior, chave)]);
        const diamantes = save.recompensas.diamantes;
        const r = tipo === 'premium' ? comprarPassePremium(save, agora) : comprarNivelPasse(save, agora);
        if (!r.ok) {
          ctx.mostrarToast(r.motivo || 'Compra do Passe indisponível.', 3200);
          return;
        }
        let persistido;
        try { persistido = ctx.salvar(); } catch { persistido = false; }
        if (persistido === false) {
          save.recompensas.diamantes = diamantes;
          // A troca de edição pode ter criado um passe novo. Os objetos
          // antigos, resgates e demais atributos nunca são substituídos.
          if (save.idle.passe === anterior) {
            for (const [chave, valor, existia] of antes) {
              if (existia) anterior[chave] = valor; else delete anterior[chave];
            }
          } else if (tinhaPasse) save.idle.passe = anterior;
          else delete save.idle.passe;
          ctx.mostrarToast('Não foi possível salvar a compra do Passe. Nenhum diamante foi cobrado.', 4200);
          atualizarHudIdle();
          return;
        }
        ctx.mostrarToast(`${inicial.item} ${tipo === 'premium' ? 'ativado' : 'desbloqueado'} (-${r.custo.toLocaleString('pt-BR')}💎)!`, 3200);
        atualizarHudIdle();
        abrirTemporada(true);
      },
    });
  }

  $('btn-passe-premium')?.addEventListener('click', e => confirmarCompraPasse('premium', e.currentTarget));

  $('btn-login-diario')?.addEventListener('click', () => abrirLogin7dSobrePasse());
  $('btn-login-7d-fechar')?.addEventListener('click', fecharLogin7dParaTrilha);
  $('btn-login-7d-voltar')?.addEventListener('click', fecharLogin7dParaTrilha);
  $('painel-login-7d')?.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    fecharLogin7dParaTrilha();
  });
  $('btn-login-7d-coletar')?.addEventListener('click', (ev) => {
    const tinhaFoco = document.activeElement === ev.currentTarget;
    const save = ctx.getSave();
    const r = resgatarLoginDiario(save);
    ctx.mostrarToast(r.ok ? `🎁 Login Dia ${r.dia}/7: ${r.recompensa.texto}!` : r.motivo, 2800);
    ctx.salvar();
    atualizarHudIdle();
    renderizarPainelLogin7d();
    if (r.ok && tinhaFoco) {
      ($('btn-login-7d-voltar') || $('btn-login-7d-fechar'))?.focus({ preventScroll: true });
    }
    const btnLogin = $('btn-login-diario');
    const loginInfo = infoLogin7Dias(save);
    if (btnLogin) btnLogin.textContent = loginInfo.jaColetouHoje ? `🎁 Login 7d (${loginInfo.coletados}/7)` : `🎁 Login 7d (Dia ${loginInfo.diaDisponivel} pronto!)`;
  });
  $('btn-passe-coletar')?.addEventListener('click', (evento) => {
    const botao = evento.currentTarget;
    if (botao.disabled) return;
    const tinhaFoco = document.activeElement === botao;
    botao.disabled = true;
    const save = ctx.getSave();
    const r = resgatarTudoPasse(save);
    const pagos = [...r.pagos, ...r.pagosPremium];
    const resumo = pagos.length
      ? `Passe Nv.${r.nivel}: ${pagos.slice(0, 3).map((p) => p.texto).join(', ')}${pagos.length > 3 ? ` (+${pagos.length - 3})` : ''}!`
      : `Passe Nv.${r.nivel}: nenhum prêmio pendente.`;
    ctx.mostrarToast(resumo, 3200);
    ctx.salvar();
    atualizarHudIdle();
    const revelacoes = pagos.filter(p => ['ovoT5', 'ovoT5Permanente', 'ovoT5Temporada'].includes(p.tipo));
    const comuns = pagos.filter(p => !revelacoes.includes(p));
    const temaRevelacao = edicaoDe().tema.id;
    const modal = $('modal-temporada');
    let saiu = false;
    const vigiarSaida = new MutationObserver((mudancas) => {
      if (!modal.classList.contains('aberto') ||
          mudancas.some(m => !m.oldValue?.split(/\s+/).includes('aberto'))) saiu = true;
    });
    if (modal) vigiarSaida.observe(modal, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    const podeApresentar = () => !saiu && ctx.getSave() === save &&
      modal?.classList.contains('aberto') && !$('temp-corpo')?.inert &&
      !document.querySelector('dialog[open], #res-batalha-overlay') &&
      ![...document.querySelectorAll('.modal-bg.aberto')].some(outro =>
        outro !== modal && Number(outro.style.zIndex) > Number(modal.style.zIndex));
    const apresentar = async () => {
      for (const p of revelacoes) {
        if (!podeApresentar()) return;
        const permanente = p.tipo === 'ovoT5Permanente';
        await revelarOvo({ edicao: permanente ? 'padrao' : temaRevelacao,
          ovo: { nome: p.texto, tier: 5 }, nivel: permanente ? 50 : 100, modal: true });
      }
      if (!podeApresentar()) return;
      if (comuns.length) mostrarRecompensas(limitarChipsPremiosPasse(comuns.map((p) => {
        const d = descPremioPasse(p, r.pagosPremium.includes(p));
        return { nome: d.nome, arte: d.ic?.replace(/^\.\.\/\.\.\/\.\.\//, ''), qtd: d.qtd };
      })));
      abrirTemporada(true);
      if (tinhaFoco && (document.activeElement === botao || document.activeElement === document.body)) {
        (botao.disabled ? $('btn-login-diario') : botao)?.focus({ preventScroll: true });
      }
    };
    void apresentar().finally(() => vigiarSaida.disconnect());
  });
  $('btn-passe-comprar')?.addEventListener('click', e => confirmarCompraPasse('nivel', e.currentTarget));

  // ---- Vote & Ganhe (TopIdle / IdleRank) ----
  function atualizarPainelVoto() {
    const votos = garantirEstadoIdle(ctx.getSave()).votos;
    const saldo = Math.max(0, Math.floor(Number(votos.voteCash) || 0));
    $('voto-saldo').textContent = `Saldo: ${saldo} Vote Cash · Total de votos: ${votos.totalVotos}`;
    for (const b of $('modal-voto').querySelectorAll('[data-voto-loja]')) {
      const preco = PRECOS_LOJA_VOTO[b.dataset.votoLoja];
      b.disabled = !preco || saldo < preco;
      b.setAttribute('aria-describedby', 'voto-saldo');
    }
    const agora = Date.now();
    for (const b of $('modal-voto').querySelectorAll('[data-votar]')) {
      const minutos = Math.ceil(tempoRestanteVoto(votos, b.dataset.votar, agora) / 60000);
      b.disabled = minutos > 0;
      const espera = minutos >= 60 ? `${Math.floor(minutos / 60)}h${minutos % 60 ? ` ${minutos % 60}min` : ''}` : `${minutos}min`;
      const texto = minutos > 0 ? `Disponível em ${espera}` : 'Votar';
      if (b.textContent !== texto) b.textContent = texto;
    }
  }
  let timerVoto;
  function abrirVoto() {
    atualizarPainelVoto();
    abrir('modal-voto');
    if (timerVoto != null) return;
    timerVoto = setInterval(() => {
      if ($('modal-voto')?.classList.contains('aberto')) atualizarPainelVoto();
      else { clearInterval(timerVoto); timerVoto = null; }
    }, 15000);
  }
  document.querySelectorAll('[data-votar]').forEach((b) => {
    b.addEventListener('click', () => {
      const r = registrarVotoPortal(ctx.getSave(), b.dataset.votar);
      ctx.mostrarToast(r.ok ? `✅ Voto contabilizado! Saldo: ${r.voteCash} Vote Cash.` : r.motivo, 2600);
      ctx.salvar();
      abrirVoto();
    });
  });
  document.querySelectorAll('[data-voto-loja]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!travaLojaVoto(b.dataset.votoLoja)) return;
      const r = resgatarLojaVoto(ctx.getSave(), b.dataset.votoLoja);
      ctx.mostrarToast(r.ok ? '🎁 Recompensa de voto resgatada!' : r.motivo, 2400);
      ctx.salvar();
      atualizarHudIdle();
      abrirVoto();
    });
  });

  // ---- Configurações (Idioma, Escala HUD, FPS, PWA, Exportar Save) ----
  let versaoExportacaoManual = 0;
  function limparExportacaoManual() {
    versaoExportacaoManual++;
    const campo = $('cfg-save-json');
    if (campo) campo.value = '';
    const area = $('cfg-save-manual');
    if (area) area.hidden = true;
  }
  function abrirConfig() {
    limparExportacaoManual();
    const idle = garantirEstadoIdle(ctx.getSave());
    $('cfg-idioma').value = idle.config.idioma;
    $('cfg-hud-escala').value = idle.config.hudEscala;
    $('cfg-hud-escala-val').textContent = `${idle.config.hudEscala}%`;
    $('cfg-fps').value = String(idle.config.fpsLimite);
    $('cfg-dano').checked = Boolean(idle.config.mostrarDano);
    const pularRevelacoes = $('cfg-pular-revelacoes');
    if (pularRevelacoes) pularRevelacoes.checked = preferenciasFx.pular;
    abrir('modal-config');
  }
  $('cfg-hud-escala')?.addEventListener('input', (e) => { $('cfg-hud-escala-val').textContent = `${e.target.value}%`; });
  $('btn-cfg-salvar')?.addEventListener('click', () => {
    const idle = garantirEstadoIdle(ctx.getSave());
    idle.config.idioma = $('cfg-idioma').value;
    idle.config.hudEscala = Number($('cfg-hud-escala').value);
    idle.config.fpsLimite = Number($('cfg-fps').value);
    idle.config.mostrarDano = $('cfg-dano').checked;
    const pularRevelacoes = $('cfg-pular-revelacoes');
    if (pularRevelacoes) preferenciasFx.pular = pularRevelacoes.checked;
    ctx.salvar();
    atualizarHudIdle();
    fechar('modal-config');
    ctx.mostrarToast('Configurações salvas!', 2000);
  });
  $('btn-instalar-pwa')?.addEventListener('click', async () => {
    if (promptPwa) {
      promptPwa.prompt();
      await promptPwa.userChoice;
      promptPwa = null;
    } else {
      ctx.mostrarToast('Use o menu do navegador → "Adicionar à tela inicial / Instalar app".', 3600);
    }
  });
  $('btn-refazer-tutorial')?.addEventListener('click', () => {
    fechar('modal-config');
    iniciarTutorial(true);
  });
  $('btn-exportar-save')?.addEventListener('click', async () => {
    const save = ctx.getSave();
    const txt = ctx.exportarSaveJson();
    limparExportacaoManual();
    const versao = versaoExportacaoManual;
    const aindaAtual = () => versao === versaoExportacaoManual && ctx.getSave() === save &&
      $('modal-config')?.classList.contains('aberto');
    try {
      await navigator.clipboard.writeText(txt);
      if (aindaAtual()) ctx.mostrarToast('Código do Save copiado para a área de transferência!', 2600);
    } catch {
      const area = $('cfg-save-manual'), campo = $('cfg-save-json');
      if (!aindaAtual() || !area || !campo) return;
      campo.value = txt;
      area.hidden = false;
      campo.focus();
      campo.select();
      ctx.mostrarToast('A cópia automática foi bloqueada. Copie o código no campo.', 3200);
    }
  });

  // ---- Modal de Recompensa Offline (AFK) ----
  let ganhoOfflinePendente = null;
  const avisosAfk = new WeakMap();
  let timerAvisoAfk;
  function notificarGanhoAfk(aviso, origem) {
    const status = $('aviso-afk');
    if (!status || !aviso) return;
    clearTimeout(timerAvisoAfk);
    status.textContent = textoAvisoAfk(aviso, origem);
    status.hidden = false;
    timerAvisoAfk = setTimeout(() => { status.hidden = true; status.textContent = ''; }, 5600);
  }
  function atualizarHudAposAfk(save) {
    atualizarHudIdle();
    sincronizarSaldosENiveisHud(save);
  }
  function contextoAfkDoCapitulo(save) {
    const idle = garantirEstadoIdle(save);
    const capNum = Math.max(1, Math.min(CAPITULOS_CAMPANHA_MINI.length, Math.floor(Number(idle.capituloIdleAfk || capituloIdleEscolhido) || 1)));
    const capInfo = CAPITULOS_CAMPANHA_MINI[capNum - 1];
    const pool = poolOniricosCapituloMini(capNum);
    const nvMed = capInfo?.faixaNivel ? Math.round((capInfo.faixaNivel[0] + capInfo.faixaNivel[1]) / 2) : 6;
    const especie = pool.length ? pool[Math.floor(Math.random() * pool.length)].especie : 'Tatuveludo';
    return { nvMed, especie, capNum };
  }
  function verificarGanhoOffline(forcar = false) {
    const save = ctx.getSave();
    if (devePularGanhoOffline({
      temSessaoHunt: temSessaoHuntSalva(save),
      huntEmAndamento: Boolean(window.regiaoIdleHunts?.emAndamento?.()),
      endlessAtivo: Boolean(idleEndlessAtivo || rtOverlay),
      ganhoPendente: Boolean(ganhoOfflinePendente),
    })) return;
    const { nvMed, especie } = contextoAfkDoCapitulo(save);
    const resumo = calcularGanhoOffline(save, nvMed);
    if (!resumo && !forcar) return;
    if (!resumo) return;
    ganhoOfflinePendente = { resumo, especie };
    const xpFormacao = save.idle?.equipe?.length
      ? ` · <b>+${resumo.xpOniricos}</b> XP por Onírico da formação` : '';
    $('afk-detalhe').innerHTML = `
      <b>Tempo fora:</b> ${Math.floor(resumo.minutos / 60)}h ${resumo.minutos % 60}m<br>
      ⚔️ Abates estimados: <b>${resumo.abates}</b> · 🎟️ Passe: <b>+${resumo.xpPasseBruto ?? resumo.abates} XP</b> (1 XP/abate, sujeito à cota)<br>
      🪙 Ouro: <b>+${Number(resumo.gold || 0).toLocaleString('pt-BR')}</b><br>
      ⭐ <b>+${resumo.xp}</b> XP Domador${xpFormacao}<br>
      🥚 Ovos encontrados: <b>${resumo.ovos}</b> ${resumo.colheitaFazenda ? `· 🌱 Fazenda: +${(resumo.colheitaFazenda * 4).toLocaleString('pt-BR')} de ouro` : ''}
    `;
    abrir('modal-offline');
  }
  function liquidarSegundoPlano({ avisar = false } = {}) {
    const save = ctx.getSave();
    if (devePularGanhoOffline({
      temSessaoHunt: temSessaoHuntSalva(save),
      huntEmAndamento: Boolean(window.regiaoIdleHunts?.emAndamento?.()),
      endlessAtivo: Boolean(idleEndlessAtivo || rtOverlay),
      ganhoPendente: Boolean(ganhoOfflinePendente),
    })) return;
    const { nvMed, especie } = contextoAfkDoCapitulo(save);
    const res = liquidarPeriodoIdle(save, { nivelArea: nvMed, especiePadrao: especie });
    if (res && !res.jaPago) {
      registrarLogIdle(garantirEstadoIdle(save), `⏱️ Segundo plano: +${res.abates} abates, +${ouroTotalGanhoOffline(res)}g${textoPremiosAfk(acumularAvisoAfk(null, res))}`, 'farm');
      avisosAfk.set(save, acumularAvisoAfk(avisosAfk.get(save), res));
      ctx.salvar();
    }
    // O último minuto pode já ter sido pago pelo timer enquanto a aba estava oculta.
    // Ainda assim o retorno visível exibe um único resumo e atualiza os números.
    const pendente = avisosAfk.get(save);
    if (pendente && avisar && document.visibilityState === 'visible') {
      avisosAfk.delete(save);
      atualizarHudAposAfk(save);
      notificarGanhoAfk(pendente);
    }
    return res;
  }
  // N47/N290: coletar o ganho pendente. Dispensar o modal (✕/Escape) também
  // cai aqui via `fecharModal` em regiao1.js — nunca descarta o ganho.
  // N47: ter Hunt salva não descarta o pendente (o resumo é anterior à Hunt).
  // N290: se o período já foi pago, não loga os valores obsoletos do resumo.
  function coletarGanhoOfflinePendente() {
    if (!ganhoOfflinePendente) return false;
    const save = ctx.getSave();
    const pendente = ganhoOfflinePendente;
    const res = aplicarGanhoOffline(save, pendente.resumo, pendente.especie);
    ganhoOfflinePendente = null;
    if (res?.jaPago) {
      ctx.mostrarToast?.('Ganho offline já coletado em segundo plano.', 3600);
    } else {
      // N161 — o log precisa mostrar o ouro total creditado (gold + 4×colheita
      // da Fazenda), igual ao toast (acumularAvisoAfk) e ao sítio de segundo
      // plano (:1966, que já usa ouroTotalGanhoOffline).
      registrarLogIdle(garantirEstadoIdle(save), `⏱️ AFK coletado: +${ouroTotalGanhoOffline(pendente.resumo)}g, +${pendente.resumo.xp} XP${textoPremiosAfk(acumularAvisoAfk(null, res))}`, 'farm');
      notificarGanhoAfk(acumularAvisoAfk(null, res), 'AFK coletado');
    }
    ctx.salvar();
    atualizarHudAposAfk(save);
    return true;
  }
  $('btn-coletar-afk')?.addEventListener('click', () => {
    coletarGanhoOfflinePendente();
    fechar('modal-offline');
  });

  // ---- Tutorial Guiado Curto (6 passos, opcional) ----
  const PASSOS_TUTORIAL = CAMPANHA_PRINCIPAL_ATIVA ? [
    { tit: '1/6 · Bem-vindo ao Confusion Waves', txt: 'Você está na Região 1 (48 áreas 2D). No topo ficam seu Nível, HP, Sanidade e recursos.' },
    { tit: '2/6 · Auto-Rota Automática', txt: 'Toque no banner da missão (🧭 Auto-Rota) para andar, coletar pistas, falar com NPCs e avançar missões sozinho.' },
    { tit: '3/6 · Montaria', txt: 'Seu domador anda montado quando uma montaria está equipada; os Oníricos da equipe lutam ao seu lado. Montado, você ganha +100% de velocidade de movimento.' },
    { tit: '4/6 · Modo Idle (⚔️ Auto · ON/OFF)', txt: 'Ligue Auto · ON para caçar monstros direto no mapa com dano flutuante, Fragmentos de Sonho e ganho de XP/Gold.' },
    { tit: '5/6 · Atlas de Caça & Codex', txt: 'No botão Caçar (ou minimapa) você vê as áreas da campanha, o selo de risco e viaja direto. O Codex dá bônus permanentes!' },
    { tit: '6/6 · Economia de Energia & Menu', txt: 'No Menu (☰) você acessa Passe de Temporada, Mochila e Fragmentos, Vote & Ganhe e o Modo Economia de Energia para farmar no celular.' },
  ] : [
    { tit: '1/6 · Refúgio do Farol', txt: 'O Refúgio é o ponto de partida. Use os atalhos para abrir a Campanha Mini, a Equipe, a Mochila e os outros modos.' },
    { tit: '2/6 · Campanha Mini', txt: 'Abra o Capítulo 1, selecione a fase 1-1 e toque em Lutar. Ganhe estrelas para resgatar baús da Campanha Mini.' },
    { tit: '3/6 · Equipe e Formação', txt: 'Na Equipe, veja os atributos e habilidades dos Oníricos. Na Formação, escolha até quatro para a batalha.' },
    { tit: '4/6 · Invocação', txt: 'Depois da primeira vitória, siga as instruções do Refúgio para fazer as invocações iniciais. Use a Equipe para conferir os Oníricos que você ganhou.' },
    { tit: '5/6 · Missões e Recompensas', txt: 'Em Missões, acompanhe os objetivos principais e secundários e consulte os prêmios dos Marcos.' },
    { tit: '6/6 · Caçadas e outros modos', txt: 'No Refúgio, use o atalho Idle para abrir as Caçadas AFK. Torres, Calabouços e outros modos são liberados conforme você avança.' },
  ];
  let passoTut = 0;
  function iniciarTutorial(forcar = false) {
    const idle = garantirEstadoIdle(ctx.getSave());
    if (idle.config.tutorialConcluido && !forcar) return;
    passoTut = 0;
    renderizarTutorial();
    abrir('modal-tutorial');
    $('btn-tut-prox')?.focus({ preventScroll: true });
  }
  function renderizarTutorial() {
    const p = PASSOS_TUTORIAL[passoTut];
    $('tut-titulo').textContent = p.tit;
    $('tut-texto').textContent = p.txt;
    $('btn-tut-prox').textContent = passoTut === PASSOS_TUTORIAL.length - 1 ? 'Começar!' : 'Próximo →';
    $('btn-tut-prox').setAttribute(setaTutorial(), '');
  }
  $('btn-tut-prox')?.addEventListener('click', () => {
    if (passoTut < PASSOS_TUTORIAL.length - 1) {
      passoTut++;
      renderizarTutorial();
    } else {
      garantirEstadoIdle(ctx.getSave()).config.tutorialConcluido = true;
      ctx.salvar();
      fechar('modal-tutorial');
    }
  });
  $('btn-tut-pular')?.addEventListener('click', () => {
    garantirEstadoIdle(ctx.getSave()).config.tutorialConcluido = true;
    ctx.salvar();
    fechar('modal-tutorial');
  });

  return {
    atualizarHudIdle,
    atualizarIncubadora,
    atualizarMinimapa,
    spawnFlutuante,
    verificarGanhoOffline,
    temGanhoOfflinePendente: () => Boolean(ganhoOfflinePendente),
    liquidarSegundoPlano,
    coletarGanhoOfflinePendente,
    iniciarTutorial,
    abrirAtlas,
    abrirCodex,
    abrirMochila,
    abrirMiniFazenda: () => {
      abrirMochila('ovos', { abaOvos: 'fazenda' });
      $('btn-mini-fazenda')?.focus();
    },
    abrirTemporada,
    abrirDiarias,
    abrirConfigAutoCaca,
    abrirConfig,
    abrirDiario: () => ctx.abrirDiario?.(),
    abrirMenu: renderizarMenu,
  };
}
