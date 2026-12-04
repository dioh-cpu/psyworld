import { CAMPANHA_PRINCIPAL_ATIVA } from './regiao1-acesso-campanha.js';
// Conta do jogador na versão pública (/jogar): criar conta escolhendo o inicial, entrar ou continuar a campanha.
// Conta nova: inicial escolhido entre as três linhas iniciais (forma base, nível 5, Tier 4) na primeira vaga, 20.000 diamantes e
// 10 dias de VIP, uma única vez. Os exclusivos de Halloween NÃO são iniciais: só saem no Banner Mensal.
// O save da Região 1 vai para a nuvem junto com o que a conta já tinha (contas antigas são preservadas).
import { iniciarTutorialInterativo, etapaTutorialInterativo } from './regiao1-tutorial-interativo.js';
import { setaTutorial } from './regiao1-tutoriais-modos.js';
import * as A from '../account.js';
import { darPocao } from './regiao1-halloween-regras.js';
import { ARTE_DA_ESPECIE, LINHAS, ELEMENTO_DA_ESPECIE } from '../species.js';
import { xpTotal, estrelasIniciais, infoClasse } from './regiao1-progressao.js';
import { FRAGMENTOS_SONHO_CFG, aplicarInicialContaNova, linhagemInicialLegada } from './regiao1-regras-sonho.js';
import { molduraDoTier, raridadeRotulo } from './regiao1-criacao-regras.js';
import { resolverAnimacaoOnirico } from './regiao1-poses.js';
import { arteSementilF1 } from './regiao1-sementil-arte.js';

export const BOAS_VINDAS = { diamantes: 20000, vipDias: 10 };
const DIA = 86400000;
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const TIER_INICIAL = FRAGMENTOS_SONHO_CFG.tierIniciaisPorFase[1]; // T4 na forma base das linhagens iniciais
const ELEMENTO_ROTULO = { trevas: 'Noturno', fogo: 'Fogo', agua: 'Água', planta: 'Planta', luz: 'Diurno (luz)' };
// Arte do ambiente fica independente do Idle real e não participa da escolha.
const PAISAGENS_INICIAIS = Object.freeze({
  fogo: 'assets/confusion/interface/escolha-inicial/fogo.webp',
  agua: 'assets/confusion/interface/escolha-inicial/agua.webp',
  planta: 'assets/confusion/interface/escolha-inicial/planta.webp',
});
const QUADRO_IDLE_INICIAL = Object.freeze({
  Brasinha: 'brasinha-f1-parado.webp',
  Gotalume: 'gotalume-f1-parado.webp',
});
const PASTA_QUADROS_INICIAIS = '../../../assets/confusion/interface/kit-boas-vindas/';

// Escolhas iniciais oficiais: apenas Brasinha (Ignavor), Gotalume (Vaelith) e Sementil (Brotavel).
// Penumbrio (Noctarn) e Solinho (Solarin) foram removidos das escolhas iniciais.
export const INICIAIS_ESCOLHA_IDS = ['ignavor', 'vaelith', 'brotavel'];
export const INICIAIS = LINHAS.filter((l) => INICIAIS_ESCOLHA_IDS.includes(l.id)).map((l) => {
  const el = ELEMENTO_DA_ESPECIE[l.inicial] || 'neutro';
  const cls = infoClasse(l.inicial);
  return {
    id: l.id,
    linha: l.atual,
    especie: l.inicial,
    tier: TIER_INICIAL,
    raridade: raridadeRotulo(TIER_INICIAL),
    moldura: molduraDoTier(TIER_INICIAL),
    elementoId: el,
    elemento: ELEMENTO_ROTULO[el] || el,
    papel: cls.nome,
    classe: cls.nome,
    arte: ARTE_DA_ESPECIE[l.inicial] || '',
  };
});
const PENDENTE = 'cw-inicial-pendente', LIBERADO = 'cw-gate-ok', BONUS_TOAST_PENDENTE = 'cw-bonus-boas-vindas-toast';
export const MENSAGEM_BONUS_BOAS_VINDAS = '🎁 Conta criada! +20.000 💎 e 10 dias de VIP creditados.';

export function ehConvidadoComProgresso(save) {
  return Boolean(save && !save.conta?.uid && save.conta?.inicial && !saveNovo(save));
}

export function consumirToastBonusBoasVindas(storage) {
  if (!storage || typeof storage.getItem !== 'function') return false;
  try {
    if (storage.getItem(BONUS_TOAST_PENDENTE) !== '1') return false;
    storage.removeItem?.(BONUS_TOAST_PENDENTE);
    return true;
  } catch {
    return false;
  }
}

// ---------- regras puras (testáveis) ----------
export const vipAtivo = (save, agora = Date.now()) => Boolean(save?.conta?.vipAte && save.conta.vipAte > agora);
export const diasVip = (save, agora = Date.now()) => (vipAtivo(save, agora) ? Math.ceil((save.conta.vipAte - agora) / DIA) : 0);
// Bônus de boas-vindas (20.000💎 + 10d VIP) para TODOS os jogadores (contas novas ou antigas), pago uma única vez.
export function garantirBonusBoasVindasTodos(save, agora = Date.now()) {
  if (!save || typeof save !== 'object') return { creditado: false, diamantes: 0 };
  save.conta = save.conta || {};
  save.recompensas = save.recompensas || { gold: 0, diamantes: 0, xp: 0 };
  if (save.conta.bonusEm) return { creditado: false, diamantes: save.recompensas.diamantes || 0 };
  save.conta.bonusEm = agora;
  save.conta.vipAte = Math.max(Number(save.conta.vipAte) || 0, agora) + BOAS_VINDAS.vipDias * DIA;
  save.recompensas.diamantes = (Number(save.recompensas.diamantes) || 0) + BOAS_VINDAS.diamantes;
  return { creditado: true, diamantes: save.recompensas.diamantes, vipAte: save.conta.vipAte };
}

// Decisão pura de elegibilidade ao bônus de boas-vindas (20.000💎 + 10d VIP) preservando saves existentes.
export function decidirEntradaConta({ remoto = null, local = null, userId = null } = {}) {
  if (remoto?.regiao1) {
    const tRemoto = remoto.regiao1.idle?.ultimoTickMs || 0;
    const tLocal = local?.idle?.ultimoTickMs || 0;
    const mesmoUid = Boolean(userId && local?.conta?.uid === userId);
    const jaPremiada = Boolean(remoto.regiao1?.conta?.bonusEm || remoto?.conta?.bonusEm);
    return { acao: !mesmoUid || tRemoto > tLocal + 2000 ? 'usar-remoto' : 'liberar', novo: false, elegivelBonus: !jaPremiada };
  }
  const jaPremiada = Boolean(remoto?.conta?.bonusEm || (userId && local?.conta?.uid === userId && local?.conta?.bonusEm));
  const outroUidLocal = Boolean(userId && local?.conta?.uid && local.conta.uid !== userId);
  return { acao: 'preparar', novo: !jaPremiada, elegivelBonus: !jaPremiada, resetarLocal: outroUidLocal };
}

// Aplica o inicial e o bônus numa conta (nova ou antiga ainda sem bônus), uma única vez.
export function prepararContaNova(save, { userId, inicial, agora = Date.now(), novo = true }) {
  // Uma escolha removida só vale quando o próprio save registra a escolha e ainda contém o inicial.
  // Metadados de login ou uma escolha pendente não comprovam posse.
  const legado = linhagemInicialLegada(save.conta?.inicial);
  if (legado && (!save.conta.uid || save.conta.uid === userId) && save.idle?.equipe?.some((m) =>
    m?.uid && m.inicial && (m.origem === 'inicial' || m.origem === 'inicial-padrao')
      && [legado.inicial, legado.atual, legado.evolucao].includes(m.especie))) {
    save.conta.uid = userId;
    garantirBonusBoasVindasTodos(save, agora);
    return save;
  }

  const primeiraEscolha = novo && !save.conta?.uid && !save.conta?.bonusEm && saveNovo(save);
  const lin = INICIAIS.find((l) => l.especie === inicial || l.linha === inicial || l.id === inicial) || INICIAIS[0];
  aplicarInicialContaNova(save, { userId, inicial: lin.especie, agora, novo });
  if (primeiraEscolha) darPocao(save, 'pocao_xp_p', 10);
  garantirBonusBoasVindasTodos(save, agora);
  const ini = save.idle?.equipe?.find((m) => m?.inicial);
  if (ini && !ini.estrelas) ini.estrelas = estrelasIniciais('inicial');
  return save;
}

// Save sem progresso (primeira entrada sem conta): só o inicial provisório, sem XP, ouro nem missão concluída
export function saveNovo(s) {
  if (!s || s.conta?.inicial) return false;
  const eq = s.idle?.equipe || [];
  if (eq.some((m) => m && m.origem !== 'inicial-padrao')) return false;
  if ((s.recompensas?.xp || 0) > 0 || (s.recompensas?.gold || 0) > 0) return false;
  return !Object.values(s.quests || {}).includes('concluida');
}
// Entrada sem conta: grava o inicial escolhido e garante o bônus único de 20.000💎 + 10d VIP para todos
export function prepararInicialLocal(s, inicial, agora = Date.now()) {
  const conta = { ...(s.conta || {}) };
  prepararContaNova(s, { userId: null, inicial, agora, novo: true });
  s.conta.uid = conta.uid ?? null;
  garantirBonusBoasVindasTodos(s, agora);
  return s;
}

// A Lab do GitHub Pages não tem o serviço de contas. Um teste tem save de aba separado,
// nunca autentica nem lê/escreve a partida principal. Não habilitar este fluxo em /jogar.
export function modoTesteLocalRegiao1(url) {
  const u = new URL(url);
  const lab = u.origin === 'https://dioh-cpu.github.io' && u.pathname === '/psyworld/confusion/web/teste-quarteirao/regiao1.html';
  const ativo = lab && u.searchParams.get('testeLocal') === '1';
  const destino = (teste) => {
    const nova = new URL(u);
    if (teste) { nova.searchParams.set('testeLocal', '1'); nova.searchParams.set('mapa', 'C0'); }
    else nova.searchParams.delete('testeLocal');
    nova.searchParams.delete('novosave'); // legado: não permitir que resete o save principal ao voltar
    return nova.toString();
  };
  return { lab, ativo, partidaPrincipal: destino(false), partidaTeste: destino(true) };
}
export const CHAVE_SAVE_TESTE_LOCAL = 'cw-partida-teste-local';
const CHAVE_REINICIAR_TESTE_LOCAL = 'cw-reiniciar-teste-local';

export function consumirReinicioTesteLocal(armazenamento) {
  if (armazenamento.getItem(CHAVE_REINICIAR_TESTE_LOCAL) !== '1') return false;
  for (const sufixo of ['', '.backup', '.corrompido']) armazenamento.removeItem(CHAVE_SAVE_TESTE_LOCAL + sufixo);
  armazenamento.removeItem(CHAVE_REINICIAR_TESTE_LOCAL);
  return true;
}

// ---------- interface ----------
export function iniciarConta({ getSave, salvar, mostrarToast, chaveSave, resetarSave, serializar }) {
  const teste = modoTesteLocalRegiao1(location.href);
  const css = document.createElement('style');
  css.textContent = `
    #conta-gate { position: fixed; inset: 0; z-index: 90; display: none; align-items: center; justify-content: center; padding: 12px; background: radial-gradient(ellipse at 50% 30%, #3b1a46ee, #0d0713f5); color: #fff3e7; font: 14px system-ui, sans-serif; overflow-y: auto; }
    #conta-gate.vis { display: flex; } #conta-gate .cg { width: min(720px, 100%); max-height: calc(100dvh - 24px); overflow-y: auto; background: rgba(28,14,34,.92); border: 1px solid #8b5a6a; border-radius: 14px; padding: 14px 16px; }
    #conta-gate h1 { margin: 0 0 2px; font: 700 clamp(18px, 4vh, 26px) Georgia, serif; color: #fdba74; } #conta-gate .sub { opacity: .8; margin: 0 0 10px; font-size: 12.5px; }
    #conta-gate .abas { display: flex; gap: 6px; margin-bottom: 10px; } #conta-gate .abas button[aria-selected="true"] { background: #fb923c; color: #21110c; }
    #conta-gate input { width: 100%; box-sizing: border-box; margin: 4px 0 8px; padding: 9px 10px; border-radius: 8px; border: 1px solid #6b4a52; background: #1a0f22; color: #fff3e7; font: inherit; }
    #conta-gate .cg[data-etapa="iniciais"] { width:min(860px,100%); border:0; border-radius:12px; background:#141d2e; color:#f5f7fc; box-sizing:border-box; }
    #conta-gate .cg[data-etapa="iniciais"] h1 { color:#fff3d6; }
    #conta-gate .iniciais { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:clamp(5px,1.5vw,14px); margin:6px 0 10px; }
    #conta-gate .ini { position:relative; min-width:0; min-height:44px; background:#1b283a; border:1px solid #536988; border-radius:10px; padding:5px; color:#eff5ff; font:inherit; text-align:center; cursor:pointer; -webkit-tap-highlight-color:transparent; }
    #conta-gate .ini[data-elemento="fogo"] { --ini-cor:#f1ad80; --ini-fundo:radial-gradient(ellipse at 54% 68%,#67412e,#251b27 70%); }
    #conta-gate .ini[data-elemento="agua"] { --ini-cor:#98d4ff; --ini-fundo:radial-gradient(ellipse at 54% 68%,#2d6179,#15263e 70%); }
    #conta-gate .ini[data-elemento="planta"] { --ini-cor:#b8df96; --ini-fundo:radial-gradient(ellipse at 54% 68%,#435b40,#182b28 70%); }
    #conta-gate .ini-palco { position:relative; height:clamp(104px,28dvh,180px); border-radius:7px; overflow:hidden; display:block; margin-bottom:6px; background:linear-gradient(180deg,#08142120 20%,#08142135 70%,#08142190), var(--ini-arte,var(--ini-fundo,#243b50)) center 58% / cover no-repeat; }
    #conta-gate .ini-palco :is(video,img) { position:absolute; inset:0; display:block; max-width:100%; width:100%; height:100%; object-fit:contain; object-position:center bottom; }
    /* Recorta somente margem transparente; bounds dos 45/46 quadros oficiais mais folga. */
    #conta-gate [data-ini="Brasinha"] .ini-palco :is(video,img) { object-view-box:inset(43% 0 3% 30%); }
    #conta-gate [data-ini="Gotalume"] .ini-palco :is(video,img) { object-view-box:inset(24% 0 3% 0); }
    /* O idle de Sementil tem margem própria em todos os quadros. */
    #conta-gate [data-ini="Sementil"] .ini-palco img { object-position:center;box-sizing:border-box;padding:4px 3px;filter:brightness(1.08); }
    #conta-gate .ini-palco [hidden] { display:none !important; }
    #conta-gate .ini b { display:block; font-size:clamp(12px,2vw,16px); overflow-wrap:anywhere; }
    #conta-gate .ini small { display:block; color:#d5e0ee; font-size:clamp(10.5px,1.5vw,12px); overflow-wrap:anywhere; }
    #conta-gate .ini .ini-elemento { color:var(--ini-cor,#fff); font-weight:700; }
    #conta-gate .ini[aria-pressed="true"] { border-color:#8ed5ff; box-shadow:0 0 0 2px #8ed5ff78; background:#25354a; }
    #conta-gate :is(.ini, .cg[data-etapa="iniciais"] .btn-pri):focus-visible { outline:2px solid #8ed5ff; outline-offset:2px; }
    #conta-gate .cg[data-etapa="iniciais"] [data-acao] { min-height:44px; }
    @media (max-height:440px) and (orientation:landscape) { #conta-gate .cg[data-etapa="iniciais"] { padding:10px 12px; } #conta-gate .cg[data-etapa="iniciais"] .msg:empty { display:none; } }
    @media (max-width:920px) and (orientation:landscape) {
      body:has(#conta-gate.vis .cg[data-etapa="iniciais"]) #btn-tela-cheia-global { top:12px; bottom:auto; transform:none; }
    }
    #conta-gate .ln { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; } #conta-gate .msg { min-height: 18px; font-size: 12.5px; color: #fca5a5; } #conta-gate .ok { color: #86efac; }
    body.cw-primeira-entrada #exp-fechar { display: none !important; }
    #conta-gate .bonus { font-size: 12px; background: #3a1f3f; border-radius: 8px; padding: 6px 8px; margin-bottom: 8px; }`;
  document.head.append(css);
  const gate = document.createElement('div'); gate.id = 'conta-gate'; document.body.append(gate);
  let aba = 'entrar', escolhido = null, versao = 0, ultimoEnviado = '', cloudExtra = {}, logado = false, sincronizando = false, saindo = false, geracaoEntrada = 0;
  const msg = (t, ok = false) => { const m = gate.querySelector('.msg'); if (m) { m.textContent = t; m.classList.toggle('ok', ok); } };
  const urlJogar = () => `${location.origin}/jogar`;
  const limparUrl = () => { if (location.pathname.startsWith('/jogar') && (location.hash || location.search)) history.replaceState(null, '', '/jogar'); };

  function cartoes() {
    const reduzir = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return `<div class="iniciais" role="group" aria-label="Oníricos iniciais">${INICIAIS.map((l) => {
      // Sementil usa o WebP animado com alfa, sem depender do suporte a vídeo transparente.
      const clip = l.especie === 'Sementil' ? null : resolverAnimacaoOnirico(l.especie, 'idle', 'direita', 1)?.url;
      const quadro = l.especie === 'Sementil' ? `../../../${arteSementilF1({ reduzirMovimento: reduzir })}`
        : QUADRO_IDLE_INICIAL[l.especie] ? PASTA_QUADROS_INICIAIS + QUADRO_IDLE_INICIAL[l.especie] : null;
      const fundo = PAISAGENS_INICIAIS[l.elementoId];
      const estilo = fundo ? ` style="--ini-arte:url('../../../${esc(fundo)}')"` : '';
      const figura = clip && quadro && !reduzir
        ? `<video class="sp" autoplay muted loop playsinline preload="metadata" src="${esc(clip)}" poster="${esc(quadro)}" aria-hidden="true"></video><img class="sp" hidden alt="">`
        : quadro ? `<img class="sp" src="${esc(quadro)}" alt="">` : '';
      return `<button type="button" class="ini" aria-pressed="${escolhido === l.especie}" data-ini="${esc(l.especie)}" data-elemento="${esc(l.elementoId)}"><span class="ini-palco"${estilo}>${figura}</span><b>${esc(l.especie)} · T${l.tier}</b><small class="ini-elemento">${esc(l.elemento)} · ${esc(l.papel)}</small><small>Forma base · ${esc(l.raridade)}</small></button>`;
    }).join('')}</div>`;
  }
  gate.addEventListener('error', (e) => {
    const video = e.target;
    if (!(video instanceof HTMLVideoElement) || !video.matches('.ini-palco video') || !video.poster) return;
    const quadro = video.nextElementSibling;
    video.hidden = true;
    if (quadro instanceof HTMLImageElement) { quadro.src = video.poster; quadro.hidden = false; }
  }, true);
  function desenhar() {
    const email = A.email();
    const vinculado = Boolean(getSave().conta?.uid);
    const convidado = ehConvidadoComProgresso(getSave());
    if (aba === 'criar' && convidado && !escolhido) escolhido = getSave().conta.inicial;
    let corpo = '';
    if (teste.lab && !A.isEnabled()) {
      const texto = teste.ativo
        ? 'Partida de teste. O progresso deste teste fica só nesta aba; sua partida principal está preservada.'
        : 'A Lab não usa conta online. Continuar abre o progresso salvo neste navegador.';
      const acao = teste.ativo ? (saveNovo(getSave()) ? 'Escolher inicial' : 'Continuar teste') : 'Continuar jogo';
      corpo = `<p class="sub">${texto}</p><div class="ln"><button class="btn-pri" data-acao="local">${acao}</button>
        <button class="btn-sec" data-acao="novo-teste">${teste.ativo ? 'Recomeçar este teste do zero' : 'Nova partida de teste'}</button>
        ${teste.ativo ? '<button class="btn-sec" data-acao="partida-principal">Voltar à partida principal</button>' : ''}</div>`;
    } else if (!A.isEnabled()) corpo = vinculado
      ? '<p class="sub">Não foi possível conectar às contas. Entre novamente quando a conexão voltar para acessar a partida vinculada. Seu progresso foi preservado.</p><button class="btn-pri" data-acao="tentar-conexao">Tentar novamente</button>'
      : `<p class="sub">Contas indisponíveis no momento. Você pode jogar com o save deste aparelho.</p><div class="ln"><button class="btn-pri" data-acao="local">${CAMPANHA_PRINCIPAL_ATIVA ? 'Continuar campanha' : 'Continuar jogo'}</button></div>`;
    else if (email) corpo = `<p>Conectado como <b>${esc(email)}</b>.</p><div class="ln"><button class="btn-pri" data-acao="continuar">${CAMPANHA_PRINCIPAL_ATIVA ? 'Continuar campanha' : 'Continuar jogo'}</button><button class="btn-sec" data-acao="sair">Sair da conta</button></div>`;
    else corpo = `<div class="abas"><button class="btn-sec" aria-selected="${aba === 'entrar'}" data-aba="entrar">Entrar</button><button class="btn-sec" aria-selected="${aba === 'criar'}" data-aba="criar">Criar conta</button></div>
      ${aba === 'criar'
        ? (convidado
          ? `<div class="bonus">🎁 Criar conta preserva todo o seu progresso de convidado (inicial <b>${esc(escolhido)}</b>) e libera na hora <b>+20.000 💎</b> e <b>10 dias de VIP</b>.</div>`
          : `<div class="bonus">🎁 Conta nova: escolha seu inicial e ganhe <b>20.000 💎</b> e <b>10 dias de VIP</b>.</div><label>Escolha seu inicial</label>${cartoes()}`)
        : ''}
      <form id="cg-form"><label>E-mail<input type="email" id="cg-email" autocomplete="email" required></label><label>Senha<input type="password" id="cg-senha" autocomplete="${aba === 'criar' ? 'new-password' : 'current-password'}" minlength="6" required></label>
      <div class="ln"><button class="btn-pri" type="submit">${aba === 'criar' ? 'Criar conta e jogar' : 'Entrar'}</button>${aba === 'entrar' ? '<button class="btn-sec" type="button" data-acao="esqueci">Esqueci a senha</button>' : ''}${vinculado ? '<p class="sub">Entre para acessar sua partida vinculada.</p>' : `<button class="btn-sec" type="button" data-acao="local">${convidado ? 'Continuar como convidado' : 'Jogar sem conta'}</button>`}</div></form>`;
    const avisoGrafico = document.body.classList.contains('cw-lab-sem-webgl')
      ? '<p class="sub" role="status" data-cw-sem-webgl>Gráficos 3D indisponíveis neste navegador. O Refúgio e a Campanha Mini abrem em 2D.</p>' : '';
    gate.innerHTML = `<div class="cg"><h1>Confusion Waves: Double Perspective</h1><p class="sub">Idle Game · ${CAMPANHA_PRINCIPAL_ATIVA ? 'a campanha começa na Praia Inicial.' : 'comece pelo Refúgio do Farol.'}</p>${avisoGrafico}${corpo}<p class="msg"></p></div>`;
  }
  // Primeira entrada sem conta: escolha do inicial → Refúgio com o inicial em repouso; a Praia só abre pelo botão Campanha
  function desenharEscolhaExclusiva(acao, indicador = '') {
    escolhido = null;
    const cg = gate.querySelector('.cg');
    cg.dataset.etapa = 'iniciais';
    cg.innerHTML = `<h1>Escolha seu inicial</h1><p class="sub">Ele ocupa a primeira vaga da sua equipe.</p>${cartoes()}<div class="ln"><button class="btn-pri" data-acao="${esc(acao)}" ${indicador}>Começar</button></div><p class="msg" role="status"></p>`;
  }
  function escolherInicialLocal() { desenharEscolhaExclusiva('comecar-local', setaTutorial()); }
  function entrarLocal() {
    if (!teste.lab && getSave().conta?.uid) { msg('Entre para acessar sua partida vinculada.'); return; }
    if (saveNovo(getSave())) escolherInicialLocal(); else liberarJogo();
  }
  function abrirRefugioPrimeiro() {
    const etapa = etapaTutorialInterativo(getSave());
    document.body.classList.toggle('cw-primeira-entrada', etapa === 'campanha' || etapa === 'campanha_11' || etapa === 'invocacao_11');
    let n = 0;
    const tentar = () => {
      if (window.regiaoExp?.abrir) window.regiaoExp.abrir('descanso');
      else if (n++ < 50) setTimeout(tentar, 100);
    };
    tentar();
  }
  document.addEventListener('keydown', (e) => { if (e.code === 'Escape' && document.body.classList.contains('cw-primeira-entrada')) e.stopImmediatePropagation(); }, true);
  document.addEventListener('click', (e) => {
    const destino = e.target.closest?.('[data-desc-ir]')?.dataset.descIr;
    const etapa = etapaTutorialInterativo(getSave());
    if (!(destino === 'campanhaMini' && (etapa === 'campanha' || etapa === 'campanha_11')) && !(destino === 'oniricos' && etapa === 'invocacao_11') && !(destino === 'campanha' && !etapa)) return;
    document.body.classList.remove('cw-primeira-entrada');
  }, true);
  function liberarJogo() { gate.classList.remove('vis'); try { sessionStorage.setItem(LIBERADO, '1'); } catch {} limparUrl(); abrirRefugioPrimeiro(); }
  function trocarSave(obj) { localStorage.setItem(chaveSave, typeof obj === 'string' ? obj : JSON.stringify(obj)); try { sessionStorage.setItem(LIBERADO, '1'); } catch {} location.replace(location.pathname.startsWith('/jogar') ? '/jogar' : location.pathname); }

  // Decide o save ao entrar: nuvem (se mais recente ou de outro aparelho), save local da mesma conta, ou conta elegível ao bônus único
  async function sincronizarAoEntrar() {
    const u = A.user(); if (!u || sincronizando || saindo) return;
    const geracao = geracaoEntrada;
    const entradaAtual = () => !saindo && geracao === geracaoEntrada && A.user()?.id === u.id;
    sincronizando = true;
    try {
      if (gate.classList.contains('vis')) desenhar();
      msg('Carregando sua campanha…', true);
      let remoto = null;
      try { const r = await A.pull(); remoto = r.save; versao = r.version || 0; } catch (e) { if (entradaAtual()) msg('Não foi possível ler o save na nuvem. Tente de novo.'); return; }
      if (!entradaAtual()) return;
      cloudExtra = remoto && typeof remoto === 'object' ? { ...remoto } : {}; delete cloudExtra.regiao1;
      const local = getSave();
      const dec = decidirEntradaConta({ remoto, local, userId: u.id });
      if (dec.acao === 'usar-remoto') {
        const b = garantirBonusBoasVindasTodos(remoto.regiao1);
        if (b.creditado) {
          try { sessionStorage.setItem(BONUS_TOAST_PENDENTE, '1'); } catch {}
          mostrarToast?.(MENSAGEM_BONUS_BOAS_VINDAS, 6000);
        }
        trocarSave(remoto.regiao1);
        return;
      }
      if (dec.acao === 'liberar') {
        const b = garantirBonusBoasVindasTodos(local);
        if (b.creditado) {
          salvar();
          try { sessionStorage.setItem(BONUS_TOAST_PENDENTE, '1'); } catch {}
          mostrarToast?.(MENSAGEM_BONUS_BOAS_VINDAS, 6000);
        }
        logado = true;
        liberarJogo();
        return;
      }
      const inicial = (!dec.resetarLocal && local?.conta?.inicial) || u.user_metadata?.inicial || localStorage.getItem(PENDENTE) || escolhido;
      if (!inicial) { aba = 'criar'; desenharEscolhaExclusiva('confirmar-inicial'); return; }
      if (dec.resetarLocal) resetarSave();
      const primeiraEntrada = Boolean(dec.novo && saveNovo(getSave()));
      const tinhaBonus = Boolean(getSave().conta?.bonusEm);
      const s = prepararContaNova(getSave(), { userId: u.id, inicial, novo: dec.novo });
      if (primeiraEntrada) iniciarTutorialInterativo(s);
      if (!tinhaBonus && s.conta?.bonusEm) {
        try { sessionStorage.setItem(BONUS_TOAST_PENDENTE, '1'); } catch {}
        mostrarToast?.(MENSAGEM_BONUS_BOAS_VINDAS, 6000);
      }
      try { localStorage.removeItem(PENDENTE); } catch {}
      salvar(); await enviar(true);
      if (entradaAtual()) trocarSave(serializar(s));
    } finally {
      if (geracao === geracaoEntrada) sincronizando = false;
    }
  }
  async function enviar(forcar = false) {
    const uid = A.user()?.id;
    if (!uid || saindo) return false;
    const geracao = geracaoEntrada;
    const contaAtual = () => !saindo && geracao === geracaoEntrada && A.user()?.id === uid;
    const s = getSave(); if (s.conta?.uid !== uid) return false;
    const txt = serializar(s); if (!forcar && txt === ultimoEnviado) return true;
    const doc = { ...cloudExtra, game: 'confusion-waves', regiao1: JSON.parse(txt), conta: s.conta };
    const registrarEnvio = (r) => {
      if (!contaAtual()) return false;
      versao = r.version; ultimoEnviado = txt;
      return true;
    };
    try { return registrarEnvio(await A.push(doc, versao)); }
    catch (e) {
      if (e.status === 409 && contaAtual()) {
        try {
          const r = await A.pull();
          if (!contaAtual()) return false;
          versao = r.version || 0;
          return registrarEnvio(await A.push(doc, versao));
        } catch {}
      }
      return false;
    }
  }
  setInterval(() => { if (logado) enviar(); }, 20000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && logado) enviar(); });

  gate.addEventListener('click', async (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.aba) { aba = t.dataset.aba; desenhar(); return; }
    if (t.dataset.ini) { escolhido = t.dataset.ini; gate.querySelectorAll('.ini').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ini === escolhido))); return; }
    const a = t.dataset.acao;
    if (a === 'local') { entrarLocal(); return; }
    if (a === 'tentar-conexao') { location.reload(); return; }
    if (teste.lab && !A.isEnabled() && (a === 'novo-teste' || (a === 'partida-principal' && teste.ativo))) {
      try {
        sessionStorage.removeItem(LIBERADO);
        // A página que está saindo ainda pode autosalvar em pagehide. A nova
        // página de teste limpa apenas seu próprio save antes de o carregar.
        if (a === 'novo-teste') sessionStorage.setItem(CHAVE_REINICIAR_TESTE_LOCAL, '1');
      } catch { msg('Esta aba não permite criar uma partida de teste. Tente uma aba anônima.'); return; }
      location.assign(a === 'novo-teste' ? teste.partidaTeste : teste.partidaPrincipal);
      return;
    }
    if (a === 'comecar-local') {
      if (!escolhido) { msg('Escolha um inicial.'); return; }
      if (saveNovo(getSave())) { prepararInicialLocal(getSave(), escolhido); iniciarTutorialInterativo(getSave()); salvar(); }
      liberarJogo(); return;
    }
    if (a === 'sair') { await sairDaConta(); return; }
    if (a === 'continuar') { await sincronizarAoEntrar(); return; }
    if (a === 'confirmar-inicial') { if (!escolhido) { msg('Escolha um inicial.'); return; } localStorage.setItem(PENDENTE, escolhido); await sincronizarAoEntrar(); return; }
    if (a === 'esqueci') { const em = gate.querySelector('#cg-email')?.value; if (!em) { msg('Digite seu e-mail.'); return; } try { await A.resetPassword(em, urlJogar()); msg('Enviamos um link para redefinir a senha.', true); } catch (err) { msg(err.message || 'Falha ao enviar.'); } }
  });
  gate.addEventListener('submit', async (e) => {
    e.preventDefault();
    const em = gate.querySelector('#cg-email').value.trim(), pw = gate.querySelector('#cg-senha').value;
    try {
      if (aba === 'criar') {
        const iniEscolhido = escolhido || (!saveNovo(getSave()) ? getSave().conta?.inicial : null);
        if (!iniEscolhido) { msg('Escolha um inicial.'); return; }
        escolhido = iniEscolhido;
        localStorage.setItem(PENDENTE, iniEscolhido);
        const r = await A.signUp(em, pw, { emailRedirectTo: urlJogar(), data: { inicial: iniEscolhido } });
        if (!r.session) { msg('Conta criada! Confirme pelo link enviado ao seu e-mail; ele volta para esta página.', true); return; }
      } else await A.signIn(em, pw);
      await sincronizarAoEntrar();
    } catch (err) { msg(err.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : (err.message || 'Falha.')); }
  });

  A.onChange((event) => {
    if (event === 'SIGNED_OUT' && !saindo) {
      apresentarContaDesconectada();
      return;
    }
    if (event === 'SIGNED_IN' && !logado && !sincronizando && gate.classList.contains('vis')) sincronizarAoEntrar();
  });

  const veioDoEmail = /type=(signup|recovery|magiclink)|access_token|code=/.test(location.hash + location.search);
  (async () => {
    const geracao = geracaoEntrada;
    const jaLiberado = (() => { try { return sessionStorage.getItem(LIBERADO) === '1'; } catch { return false; } })();
    if (!teste.ativo) await A.init();
    limparUrl();
    const botaoSair = document.getElementById('btn-sair-conta');
    if (teste.lab && !A.isEnabled() && botaoSair) botaoSair.textContent = '🚪 Voltar à tela inicial';
    const u = A.user();
    if (u && getSave().conta?.uid === u.id) { logado = true; try { const r = await A.pull(); versao = r.version || 0; cloudExtra = r.save ? { ...r.save } : {}; delete cloudExtra.regiao1; } catch {} }
    if (geracao !== geracaoEntrada) return;
    if (jaLiberado && (u ? logado : teste.lab || !getSave().conta?.uid) && (!teste.ativo || !saveNovo(getSave()))) {
      if (consumirToastBonusBoasVindas(typeof sessionStorage !== 'undefined' ? sessionStorage : null)) {
        setTimeout(() => mostrarToast?.(MENSAGEM_BONUS_BOAS_VINDAS, 6000), 250);
      }
      abrirRefugioPrimeiro();
      return;
    }
    // voltou da confirmação de e-mail: já tem sessão, então entra direto
    if (u && !logado && veioDoEmail) { gate.classList.add('vis'); desenhar(); await sincronizarAoEntrar(); return; }
    desenhar(); gate.classList.add('vis');
  })();
  async function sairDaConta() {
    if (saindo) return false;
    saindo = true;
    geracaoEntrada += 1;
    sincronizando = false;
    gate.querySelector('[data-acao="sair"]')?.setAttribute('disabled', '');
    try {
      if (A.user()) await A.signOut();
    } catch {
      desenhar();
      gate.classList.add('vis');
      msg('Não foi possível sair da conta. Tente novamente. Seu progresso continua salvo.');
      return false;
    } finally {
      saindo = false;
    }
    apresentarContaDesconectada();
    return true;
  }
  function apresentarContaDesconectada() {
    geracaoEntrada += 1;
    sincronizando = false;
    logado = false;
    aba = 'entrar'; escolhido = null; versao = 0; ultimoEnviado = ''; cloudExtra = {};
    try {
      sessionStorage.removeItem(LIBERADO);
      sessionStorage.removeItem(BONUS_TOAST_PENDENTE);
      if (!teste.ativo) localStorage.removeItem(PENDENTE);
    } catch {}
    desenhar();
    gate.classList.add('vis');
  }
  const apiConta = {
    vipAtivo: () => vipAtivo(getSave()),
    diasVip: () => diasVip(getSave()),
    enviar,
    abrir: () => { desenhar(); gate.classList.add('vis'); },
    estaLogado: () => Boolean(logado),
    sair: sairDaConta,
  };
  window.regiaoConta = apiConta;
  return apiConta;
}
