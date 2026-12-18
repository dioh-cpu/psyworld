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
import { estiloPreviaIdleInicial, previaVisualInicial, urlIdleVisualInicial } from './regiao1-iniciais-visuais.js';
import { marcarBrilhante } from './regiao1-brilhante.js';
import { criarUnidade, EFEITOS } from './regiao1-estrategia-regras.js';
import { configurarSupremaMini, estadoSupremaMini } from './regiao1-mini-suprema.js';
import { CLIPES_FLOW } from './regiao1-vfx.js';
import { arteHabilidadeEquipe } from './regiao1-equipe-arte.js';
import { LIMITE_NICK_REGIAO1, validarNickRegiao1 } from './regiao1-nick.js';
import { filtroSkinHabilidades, paletaSkinHabilidades } from './regiao1-skin-habilidades.js';
import { NOME_ELEMENTO } from '../core.js';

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
// Roupa vista na prévia da escolha: elemento e cor das habilidades seguem a
// roupa, como na batalha (Brasinha shiny azul = Elétrico, habilidades em azul).
// A roupa normal fica com o elemento natural e sem filtro.
export function skinDaPreviaInicial(especie, variante = 'normal') {
  const elementoBase = ELEMENTO_DA_ESPECIE[especie] || 'neutro';
  const dados = previaVisualInicial(especie, variante);
  const elementoId = (dados && dados.elemento) || elementoBase;
  const u = { especie, formaFase: 1, visualInicial: variante, shiny: variante === 'shiny' };
  const filtro = dados ? filtroSkinHabilidades(u, elementoBase) : '';
  return {
    elementoId,
    elemento: ELEMENTO_ROTULO[elementoId] || NOME_ELEMENTO[elementoId] || elementoId,
    filtro,
    paleta: filtro ? paletaSkinHabilidades(u) : null,
  };
}
// Mostra uma técnica real de cada forma base, sem duplicar seus nomes ou seus efeitos no layout.
const VITRINE_INICIAL = Object.freeze({
  Brasinha: { tecnica: 'juba_flamejante', papel: 'Dano direto e Queimadura', resumo: 'Ataca todos os inimigos e pode causar Queimadura.' },
  Gotalume: { tecnica: 'veu_gelado', papel: 'Mago de apoio · evolui para Vaelirion', resumo: 'Cura os aliados e remove efeitos negativos.' },
  Sementil: { tecnica: 'espora_verde', papel: 'Guardião que protege e regenera', resumo: 'Concede Escudo e Regeneração aos aliados.' },
});
export function destaqueDaEscolhaInicial(especie) {
  const vitrine = VITRINE_INICIAL[especie];
  const habilidades = vitrine ? habilidadesDaEscolhaInicial(especie) : [];
  const habilidade = habilidades.find((h) => h.id === vitrine.tecnica);
  if (!habilidade) return null;
  const sangramento = especie === 'Brasinha' && habilidades.find((h) => h.idsEfeitos.includes('sangramento'));
  const papel = sangramento ? 'Dano direto, Queimadura e Sangramento' : vitrine.papel;
  const resumo = sangramento
    ? `Dano em área; ${sangramento.nome} pode causar Sangramento.`
    : especie === 'Sementil' && habilidade.curaInstantanea
      ? 'Cura, protege com Escudo e dá Regeneração.' : vitrine.resumo;
  return { ...vitrine, papel, resumo, nome: habilidade.nome };
}
const POR_TIPO_INICIAL = { dano: 'Ataque', cura: 'Cura', apoio: 'Apoio' };
const ALVO_INICIAL = { um: 'Um inimigo', todos: 'Todos os inimigos', aleatorio: 'Inimigos aleatórios', si: 'Si mesmo', aliado: 'Um aliado', aliados: 'Todos os aliados' };
const NUM_INICIAL = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const percentualInicial = n => `${NUM_INICIAL.format(n * 100)}%`;
export function habilidadesDaEscolhaInicial(especie) {
  const inicial = INICIAIS.find((i) => i.especie === especie);
  if (!inicial) return [];
  const u = criarUnidade({ id: 'previa-inicial', especie, nivel: 5, tier: inicial.tier, lado: 'a' });
  configurarSupremaMini(u);
  const efeito = (e) => {
    const duracao = e.turnos > 0 ? ` por ${e.turnos} ${e.turnos === 1 ? 'turno' : 'turnos'}` : '';
    const chance = Number.isFinite(e.chance) && e.chance < 1 ? ` (chance base: ${percentualInicial(e.chance)})` : '';
    return `${EFEITOS[e.id]?.nome || e.id}${duracao}${chance}`;
  };
  return u.kit.map((h) => ({
    id: h.id, nome: h.nome,
    idsEfeitos: (h.efeitos || []).map((e) => e.id), curaInstantanea: h.tipo === 'cura' ? h.mult : (h.cura || 0),
    tipo: POR_TIPO_INICIAL[h.tipo] || 'Habilidade', alvo: ALVO_INICIAL[h.alvo] || 'Conforme a habilidade',
    recarga: h.cd > 0 ? `${h.cd} ${h.cd === 1 ? 'turno' : 'turnos'}` : 'Sem recarga',
    clip: h.arteSuprema?.clip || CLIPES_FLOW[h.id]?.clip || null,
    icone: arteHabilidadeEquipe(h, u.elemento),
    efeitos: [
      ...(h.efeitos || []).map(efeito), ...(h.efeitosSi || []).map((e) => `${efeito(e)} em si mesmo`),
      ...(h.tipo === 'dano' && Number.isFinite(h.mult) ? [`Dano base ×${NUM_INICIAL.format(h.mult)}`] : []),
      ...((h.tipo === 'cura' ? h.mult : h.cura) ? [`Cura base: ${percentualInicial(h.tipo === 'cura' ? h.mult : h.cura)} do HP máximo do alvo + 60% do Ataque do usuário`] : []),
      ...(h.escudo ? [`Escudo de ${percentualInicial(h.escudo)} do HP máximo`] : []),
      ...(h.limpa ? ['Remove efeitos negativos'] : []),
      ...(h.supremaMini ? [`Suprema da Campanha Mini · libera após ${estadoSupremaMini(u).faltamAtaques} ataques`] : []),
    ],
  }));
}
const ICONE_ELEMENTO_INICIAL = '../../../assets/confusion/interface/feedback-rodada/elementos-glamour/individuais/';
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
export function prepararContaNova(save, { userId, inicial, nick, nickExplicito = false, agora = Date.now(), novo = true }) {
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
  // N526: o nick digitado na tela de conta vale sempre (quem já tem
  // save/bônus e digita o nick espera que ele fique salvo; sem isso o ping
  // de entrada nunca enxerga o nome). Já o nick vindo dos metadados da
  // conta (cw_nick) só preenche quando ainda não há nome válido — vincular
  // progresso não sobrescreve o nick já escolhido no save.
  const nome = validarNickRegiao1(nick);
  if (nome && (nickExplicito || !validarNickRegiao1(save.conta?.nome))) save.conta.nome = nome;
  if (primeiraEscolha) {
    darPocao(save, 'pocao_xp_p', 10);
  }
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
// Na lab, um save antigo que nunca teve o inicial escolhido (ainda com o
// Penumbrio provisório) não é "novo" se ganhou algum ouro/xp, mas também não
// tem inicial: a entrada tem de pedir a escolha e aplicá-la antes de entrar,
// em vez de entrar com o time provisório desse save antigo.
export function precisaEscolherInicialLab(s) {
  if (saveNovo(s)) return true;
  if (!s || s.conta?.inicial) return false;
  const eq = s.idle?.equipe || [];
  return eq.some((m) => m?.origem === 'inicial-padrao') && !eq.some((m) => m?.inicial && m.origem !== 'inicial-padrao');
}
// Entrada sem conta: grava o inicial escolhido e garante o bônus único de 20.000💎 + 10d VIP para todos
export function prepararInicialLocal(s, inicial, agora = Date.now(), nick) {
  const conta = { ...(s.conta || {}) };
  prepararContaNova(s, { userId: null, inicial, nick, nickExplicito: true, agora, novo: true });
  s.conta.uid = conta.uid ?? null;
  garantirBonusBoasVindasTodos(s, agora);
  return s;
}

// A Lab do GitHub Pages não tem o serviço de contas. Um teste tem save próprio e
// persistente neste navegador (localStorage, chave separada): fechar a aba ou o
// navegador não apaga o progresso do teste, e ele nunca lê/escreve a partida
// principal. Só volta à conta principal pelo botão explícito. Não habilitar em /jogar.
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

// O pedido de reinício fica na sessão (só vale para a navegação que o pediu),
// mas o save do teste é persistente: só é apagado aqui, a pedido explícito de
// recomeçar do zero. Sem esse pedido, nada apaga nem troca o save do teste.
export function consumirReinicioTesteLocal(armazenamentoFlag, armazenamentoSave = armazenamentoFlag) {
  if (armazenamentoFlag.getItem(CHAVE_REINICIAR_TESTE_LOCAL) !== '1') return false;
  for (const sufixo of ['', '.backup', '.corrompido']) armazenamentoSave.removeItem(CHAVE_SAVE_TESTE_LOCAL + sufixo);
  armazenamentoFlag.removeItem(CHAVE_REINICIAR_TESTE_LOCAL);
  return true;
}

// Resgate único do formato antigo: o save do teste vivia no sessionStorage e
// sumia ao fechar a aba. Se ainda houver uma cópia na sessão atual e nada no
// armazenamento persistente, ela é promovida em vez de se perder.
export function migrarSaveTesteLocal(sessao, persistente) {
  let migrou = false;
  for (const sufixo of ['', '.backup']) {
    const chave = CHAVE_SAVE_TESTE_LOCAL + sufixo;
    if (!persistente.getItem(chave) && sessao.getItem(chave)) {
      persistente.setItem(chave, sessao.getItem(chave));
      migrou = true;
    }
  }
  return migrou;
}

export function motivoFalhaEnvioSave(status) {
  if (status === 413) return 'O save está grande demais para sincronizar.';
  if (status === 401 || status === 403) return 'Sua sessão não permite sincronizar. Entre novamente.';
  if (status === 400 || status === 422) return 'A nuvem não aceitou este save.';
  return 'Não foi possível sincronizar o save com a nuvem.';
}
const AVISO_SYNC_PENDENTE = 'cw-aviso-sync';

// ---------- interface ----------
export function iniciarConta({ getSave, salvar, mostrarToast, chaveSave, resetarSave, serializar }) {
  const teste = modoTesteLocalRegiao1(location.href);
  // Na lab, um save sem inicial escolhido (novo ou antigo com o provisório) passa pela escolha antes de entrar.
  const precisaEscolher = (s) => (teste.lab ? precisaEscolherInicialLab(s) : saveNovo(s));
  const css = document.createElement('style');
  css.textContent = `
    #conta-gate { position: fixed; inset: 0; z-index: 90; display: none; align-items: center; justify-content: center; padding: 12px; background: radial-gradient(ellipse at 50% 30%, #3b1a46ee, #0d0713f5); color: #fff3e7; font: 14px system-ui, sans-serif; overflow-y: auto; }
    #conta-gate.vis { display: flex; } #conta-gate .cg { width: min(720px, 100%); max-height: calc(100dvh - 24px); overflow-y: auto; background: rgba(28,14,34,.92); border: 1px solid #8b5a6a; border-radius: 14px; padding: 14px 16px; }
    #conta-gate h1 { margin: 0 0 2px; font: 700 clamp(18px, 4vh, 26px) Georgia, serif; color: #fdba74; } #conta-gate .sub { opacity: .8; margin: 0 0 10px; font-size: 12.5px; }
    #conta-gate .abas { display: flex; gap: 6px; margin-bottom: 10px; } #conta-gate .abas button[aria-selected="true"] { background: #fb923c; color: #21110c; }
    #conta-gate input { width: 100%; box-sizing: border-box; margin: 4px 0 8px; padding: 9px 10px; border-radius: 8px; border: 1px solid #6b4a52; background: #1a0f22; color: #fff3e7; font: inherit; }
    #conta-gate.vis:not(:has(.cg[data-etapa="iniciais"])) {
      justify-content:flex-start; box-sizing:border-box; padding-inline:clamp(12px,7vw,110px);
      --entrada-farol:url('../../../assets/confusion/interface/telas-v2/entrada-farol.webp');
      background:linear-gradient(90deg,#1413249e,#1d1d3620 61%,#0c14203a),
        var(--entrada-farol) center / cover no-repeat, #111426;
    }
    @media (max-width: 900px) {
      #conta-gate.vis:not(:has(.cg[data-etapa="iniciais"])) { --entrada-farol:url('../../../assets/confusion/interface/telas-v2/mobile/entrada-farol.webp'); }
    }
    #conta-gate .cg:not([data-etapa="iniciais"]) {
      box-sizing:border-box; width:min(540px,100%); padding:clamp(12px,2.2vw,26px);
      border-color:#d7ab6a82; box-shadow:0 12px 38px #080f1ac7;
      background:linear-gradient(150deg,#1b2033f0,#111a2de8);
    }
    #conta-gate .cg:not([data-etapa="iniciais"]) h1 { color:#ffe1a3; font-size:clamp(20px,3vw,38px); }
    #conta-gate .cg:not([data-etapa="iniciais"]) .sub { color:#ede7db; opacity:1; line-height:1.35; }
    #conta-gate .cg:not([data-etapa="iniciais"]) button { min-height:44px; }
    #conta-gate .cg:not([data-etapa="iniciais"]) :focus-visible { outline:2px solid #ffdfa7; outline-offset:2px; }
    @media (max-height:430px) and (orientation:landscape) {
      #conta-gate.vis:not(:has(.cg[data-etapa="iniciais"])) { padding:8px max(56px,9vw) 8px 10px; }
      #conta-gate .cg:not([data-etapa="iniciais"]) .sub { margin-bottom:7px; }
      #conta-gate .cg:not([data-etapa="iniciais"]) :is(.ln,.abas) { gap:5px; }
    }
    #conta-gate.vis:has(.cg[data-etapa="iniciais"]) {
      background:radial-gradient(ellipse at 50% 18%,#41426570,transparent 57%),linear-gradient(180deg,#100c1aaf,#100f1cf4),url('../../../assets/confusion/interface/telas-v2/equipe.webp') center / cover no-repeat,#131125;
    }
    #conta-gate .cg[data-etapa="iniciais"] {
      width:min(1180px,100%);display:flex;flex-direction:column;overflow:hidden;border:1px solid #cda79290;border-radius:20px;
      padding:clamp(13px,1.7vw,24px);background:radial-gradient(ellipse at 50% 0%,#37374de8,transparent 58%),linear-gradient(150deg,#1f2235f8,#151426f5);
      color:#f5f7fc;box-sizing:border-box;box-shadow:0 20px 70px #0a071ec0,inset 0 0 0 4px #c7a27315;
    }
    #conta-gate .ini-cabeca { text-align:center;position:relative;flex:none;padding:0 0 clamp(3px,.85vw,9px); }
    #conta-gate .ini-pre { margin:0 0 4px;color:#eed7a8;letter-spacing:.18em;font:bold clamp(10px,1.15vw,13px) system-ui,sans-serif;text-transform:uppercase; }
    #conta-gate .cg[data-etapa="iniciais"] h1 { font:700 clamp(23px,5.2vw,48px)/1.06 Georgia,serif;color:#fff4dd;margin:0 0 7px; }
    #conta-gate .ini-cabeca .sub { color:#e2d9e6;font-size:clamp(11px,1.55vw,15px);margin:0;opacity:1; }
    #conta-gate .ini-miolo {
      min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#976fa8 #1b192d;
      padding:2px 4px 5px;margin-inline:-4px;
    }
    #conta-gate .iniciais { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(7px,1.5vw,17px);margin:8px 0 10px; }
    #conta-gate .ini {
      position:relative;display:flex;flex-direction:column;align-items:stretch;min-width:0;min-height:44px;
      background:linear-gradient(155deg,#272941,#181a2f 79%);border:1px solid #8c879e;
      border-radius:13px;padding:0;color:#f7f1e8;font:inherit;text-align:left;cursor:pointer;
      -webkit-tap-highlight-color:transparent;box-shadow:0 6px 22px #100b1e50;transition:border-color .2s,box-shadow .2s;
    }
    #conta-gate .ini[data-elemento="fogo"] { --ini-cor:#ffd2ae;--ini-fundo:radial-gradient(ellipse at 54% 68%,#67412e,#251b27 70%); }
    #conta-gate .ini[data-elemento="agua"] { --ini-cor:#b9e1ff;--ini-fundo:radial-gradient(ellipse at 54% 68%,#2d6179,#15263e 70%); }
    #conta-gate .ini[data-elemento="planta"] { --ini-cor:#d1efb3;--ini-fundo:radial-gradient(ellipse at 54% 68%,#435b40,#182b28 70%); }
    #conta-gate .ini-palco {
      position:relative;isolation:isolate;height:clamp(112px,24dvh,226px);
      border-radius:12px 12px 0 0;overflow:hidden;display:block;
      background:linear-gradient(180deg,#08142128 10%,#08142100 50%,#0c0c1796),var(--ini-arte,var(--ini-fundo,#243b50)) center 58% / cover no-repeat;
    }
    #conta-gate .ini-palco :is(video,img) { position:absolute;inset:4%;display:block;max-width:92%;width:92%;height:92%;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 5px 8px #10091b95); }
    /* Recorta somente margem transparente; bounds dos 45/46 quadros oficiais mais folga. */
    #conta-gate .ini-palco :is(video,img)[data-brilhante] { filter:var(--cw-brilho) drop-shadow(0 5px 8px #10091b95); }
    #conta-gate .ini-visuais { display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center; }
    #conta-gate .ini-visuais button { min-height:36px;padding:4px 10px;border-radius:99px;border:1px solid #837690;background:#29233d;color:#f3e9f6;font:700 12px system-ui,sans-serif;cursor:pointer; }
    #conta-gate .ini-visuais button[aria-pressed="true"] { background:#423448;border-color:#f3dba4;color:#fff3dc; }
    #conta-gate .ini-visuais small { color:#ded2e6;font-size:11px; }
    #conta-gate [data-ini="Sementil"] .ini-palco img { object-position:center;box-sizing:border-box;padding:4px 3px;filter:brightness(1.08) drop-shadow(0 5px 8px #10091b95); }
    #conta-gate .ini-palco [hidden] { display:none !important; }
    #conta-gate .ini-palco video[data-espera-idle] { opacity:0; }
    #conta-gate .ini-tier,#conta-gate .ini-estado {
      position:absolute;z-index:1;top:8px;padding:3px 7px;border-radius:6px;border:1px solid #e9decc65;
      font:bold clamp(9px,1.2vw,12px)/1.1 system-ui,sans-serif;background:#191624e8;color:#fff0d1;
    }
    #conta-gate .ini-tier { left:8px; }
    #conta-gate .ini-estado { right:8px;opacity:0; }
    #conta-gate .ini[aria-pressed="true"] .ini-estado { opacity:1;color:#271d24;background:#f3deaf; }
    #conta-gate .ini-info { display:grid;gap:3px;padding:clamp(6px,1.2vw,14px);border-top:1px solid #e8dbe154;flex:1;align-content:start; }
    #conta-gate .ini-nome { font:bold clamp(15px,2.5vw,29px)/1 Georgia,serif;overflow-wrap:anywhere;letter-spacing:.01em;color:#fff4dc; }
    #conta-gate .ini-elemento { color:var(--ini-cor,#fff);font:700 clamp(10px,1.55vw,14px)/1.2 system-ui,sans-serif;display:flex;flex-wrap:wrap;align-items:center;gap:2px 5px; }
    #conta-gate .ini-elemento img { width:clamp(12px,1.9vw,18px);height:clamp(12px,1.9vw,18px);object-fit:contain; }
    #conta-gate .ini-habilidade { display:grid;gap:2px;font-size:clamp(10px,1.35vw,13px);line-height:1.26;color:#eee5f2;overflow-wrap:anywhere; }
    #conta-gate .ini-habilidade strong { color:var(--ini-cor,#fff);font-weight:700; }
    #conta-gate .ini-habilidade small { display:block;font:inherit; }
    #conta-gate .ini[aria-pressed="true"] { border-color:#ffe2a4;box-shadow:0 0 0 2px #ffd58c88,0 8px 22px #0b061e60; }
    #conta-gate .ini:hover:not([aria-pressed="true"]) { border-color:var(--ini-cor,#ffdfb1); }
    #conta-gate :is(.ini,.cg[data-etapa="iniciais"] .btn-pri):focus-visible { outline:2px solid #a0dfff;outline-offset:3px; }
    #conta-gate .ini-previa { min-width:0;border:1px solid #a088b265;border-radius:10px;background:#171529b0;padding:clamp(7px,1.35vw,13px); }
    #conta-gate .ini-previa[hidden],#conta-gate .ini-previa-vazia { display:none; }
    #conta-gate .ini-previa-topo { display:flex;justify-content:space-between;align-items:baseline;gap:4px 12px;flex-wrap:wrap; }
    #conta-gate .ini-previa h2 { color:#fff1d5;font:700 clamp(16px,2vw,22px)/1.13 Georgia,serif;margin:0; }
    #conta-gate .ini-previa-topo p { margin:0;color:#ded2e6;font-size:clamp(10px,1.3vw,13px); }
    #conta-gate .ini-lista-habilidades { display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:6px; }
    #conta-gate .ini-hab-acao { display:flex;min-width:0;min-height:44px;gap:6px;align-items:center;border-radius:8px;
      padding:3px 7px;background:#29233d;border:1px solid #837690;font:700 clamp(10px,1.4vw,13px) system-ui,sans-serif;color:#f3e9f6;text-align:left;overflow-wrap:anywhere;cursor:pointer; }
    #conta-gate .ini-hab-acao:is(:hover,:focus-visible) { border-color:#fbdda8; }
    #conta-gate .ini-hab-acao[aria-pressed="true"] { background:#423448;border:1px solid #f3dba4;color:#fff3dc; }
    #conta-gate .ini-hab-icone { flex:none;display:grid;place-items:center;width:clamp(16px,2.75vw,28px);height:clamp(16px,2.75vw,28px);color:#e4d8fa; }
    #conta-gate .ini-hab-icone :is(img,svg) { display:block;width:100%;height:100%;object-fit:contain; }
    #conta-gate :is(.ini-hab-icone[data-hab-skin] :is(img,svg), .ini-demonstracao[data-hab-skin] video) { filter:var(--hab-skin); }
    #conta-gate .ini-hab-ficha { display:flex;gap:6px 12px;flex-wrap:wrap;align-items:center; }
    #conta-gate .ini-hab-ficha:not(:empty) { margin-top:8px; }
    #conta-gate .ini-hab-ficha > div { flex:1 1 260px; }
    #conta-gate .ini-hab-ficha h3,#conta-gate .ini-hab-ficha p { margin:0 0 3px; }
    #conta-gate .ini-hab-ficha h3 { font-size:14px;color:#fff0d0; }
    #conta-gate .ini-hab-ficha p { font-size:12px;color:#efe4f2; }
    #conta-gate .ini-demonstracao { position:relative;margin:0;width:clamp(142px,25vw,205px);height:64px; }
    #conta-gate .ini-demonstracao video { display:block;width:100%;height:100%;object-fit:contain;background:#090811;border-radius:7px; }
    #conta-gate .ini-demonstracao button { position:absolute;inset:0;display:grid;align-items:end;justify-items:end;
      width:100%;height:100%;padding:0;background:transparent;border:1px solid transparent;border-radius:7px;
      color:#fff4de;font:700 11px/1.17 system-ui,sans-serif;cursor:pointer; }
    #conta-gate .ini-demonstracao button span { background:#221832ee;padding:4px 6px;border-radius:5px; }
    #conta-gate .ini-demonstracao button:is(:hover,:focus-visible) { border-color:#f3dba4; }
    @media(max-width:580px) { #conta-gate .ini-lista-habilidades { grid-template-columns:repeat(2,minmax(0,1fr)); } }
    #conta-gate .ini-rodape {
      display:grid;flex:none;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:7px 12px;
      border-top:1px solid #aa91bd61;margin-top:8px;padding-top:9px;
    }
    #conta-gate .ini-nick {
      min-height:44px;max-width:148px;padding:6px 10px;border:1px solid #beadd3;border-radius:8px;
      background:#29233f;color:#f3e6fe;font:700 clamp(11px,1.5vw,14px) system-ui,sans-serif;
      overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;
    }
    #conta-gate .ini-nick:focus-visible { outline:2px solid #a0dfff;outline-offset:2px; }
    #conta-gate .ini-painel-nick {
      position:fixed;inset:0;margin:auto;width:min(400px,calc(100% - 24px));max-height:calc(100dvh - 24px);
      box-sizing:border-box;overflow:auto;border:1px solid #cda792aa;border-radius:14px;padding:14px;
      background:#232039;color:#f5eafc;
    }
    #conta-gate .ini-painel-nick::backdrop { background:#110c1bd0; }
    #conta-gate .ini-painel-nick h2 { color:#fff1d5;font:700 22px/1.1 Georgia,serif;margin:0 0 8px; }
    #conta-gate .ini-painel-nick label { display:block;font-weight:700;margin-bottom:3px; }
    #conta-gate .ini-painel-nick input { min-height:44px;font-size:16px; }
    #conta-gate .ini-painel-nick :is(.ini-nick-dica,.ini-nick-erro) { font-size:12px;margin:0 0 5px; }
    #conta-gate .ini-nick-erro { color:#ffc2c2; }
    #conta-gate .ini-nick-erro:empty { display:none; }
    #conta-gate .ini-nick-acoes { display:flex;flex-wrap:wrap;justify-content:flex-end;gap:5px; }
    #conta-gate .ini-nick-acoes button { min-height:44px;padding:4px 8px; }
    #conta-gate .ini-resumo { margin:0;color:#e7dbea;font-size:clamp(11px,1.45vw,14px); }
    #conta-gate .ini-rodape .btn-pri {
      border-radius:8px;min-height:44px;padding:7px clamp(12px,2.7vw,28px);color:#25182c;
      background:linear-gradient(145deg,#ffe6b5,#d9a775);border:1px solid #f2d3ae;font-weight:800;
    }
    #conta-gate .ini-rodape .btn-pri:disabled { opacity:.58;cursor:not-allowed; }
    #conta-gate .cg[data-etapa="iniciais"] .msg { margin:4px 0 0;min-height:0; }
    #conta-gate .cg[data-etapa="iniciais"] .msg:empty { display:none; }
    #conta-gate .cg:not([data-etapa="iniciais"]) .ini-palco { height:clamp(90px,25dvh,140px); }
    /* Paisagem baixa: vitrine e habilidades lado a lado, sem empilhar dois painéis altos.
       Mantém .ini-miolo rolável como saída para zoom e tamanhos abaixo do suportado. */
    @media (min-width:550px) and (max-height:530px) and (orientation:landscape),
           (min-width:901px) and (max-height:760px) and (orientation:landscape) {
      #conta-gate.vis:has(.cg[data-etapa="iniciais"]) {
        padding:max(6px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right))
          max(6px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));
      }
      #conta-gate .cg[data-etapa="iniciais"] {
        max-height:calc(100dvh - max(6px,env(safe-area-inset-top)) - max(6px,env(safe-area-inset-bottom)));
        padding:7px 10px; -webkit-text-size-adjust:100%; text-size-adjust:100%;
      }
      #conta-gate .ini-cabeca { padding:0 45px 5px; }
      #conta-gate .ini-pre { margin-bottom:2px;font-size:10px; }
      #conta-gate .cg[data-etapa="iniciais"] h1 { font-size:clamp(21px,6.4dvh,34px);margin-bottom:2px; }
      #conta-gate .ini-cabeca .sub { font-size:11px; }
      #conta-gate .ini-miolo { display:grid;grid-template-columns:minmax(0,6fr) minmax(0,5fr);gap:8px;align-items:start;padding-block:3px; }
      #conta-gate .ini-miolo .iniciais { margin:0;gap:6px; }
      #conta-gate .ini-miolo .ini-palco { height:clamp(86px,30dvh,158px); }
      #conta-gate .ini-miolo .ini-info { padding:5px 6px;gap:3px; }
      #conta-gate .ini-miolo .ini-nome { font-size:clamp(15px,2.35vw,24px); }
      #conta-gate .ini-miolo .ini-elemento { font-size:clamp(10px,1.45vw,13px); }
      #conta-gate .ini-miolo .ini-tier,#conta-gate .ini-miolo .ini-estado { top:5px;padding:3px 4px;font-size:9px; }
      #conta-gate .ini-miolo .ini-tier { left:4px; }
      #conta-gate .ini-miolo .ini-estado { right:4px; }
      #conta-gate .ini-miolo .ini-previa,#conta-gate .ini-previa-vazia { padding:6px; }
      #conta-gate .ini-miolo .ini-previa-topo { gap:2px 8px; }
      #conta-gate .ini-miolo .ini-previa h2 { font-size:16px; }
      #conta-gate .ini-miolo .ini-lista-habilidades { grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;margin-top:4px; }
      #conta-gate .ini-miolo .ini-hab-acao { padding:3px 4px;gap:4px;font-size:clamp(11px,1.35vw,13px); }
      #conta-gate .ini-miolo .ini-hab-ficha:not(:empty) {
        display:grid;grid-template-columns:minmax(0,1fr) minmax(65px,29%);gap:5px 8px;margin-top:5px;align-items:start;
      }
      #conta-gate .ini-miolo .ini-hab-ficha:not(:has(.ini-demonstracao)) { grid-template-columns:minmax(0,1fr); }
      #conta-gate .ini-miolo .ini-hab-ficha > div { min-width:0; }
      #conta-gate .ini-miolo .ini-hab-ficha h3 { font-size:13px; }
      #conta-gate .ini-miolo .ini-hab-ficha p { font-size:11px;line-height:1.25; }
      #conta-gate .ini-miolo .ini-demonstracao { width:100%;height:clamp(64px,22dvh,112px); }
      #conta-gate .ini-miolo .ini-previa[hidden] + .ini-previa-vazia {
        display:grid;place-items:center;min-height:clamp(107px,40dvh,172px);text-align:center;color:#ded2e6;
        border:1px solid #a088b265;border-radius:10px;background:#171529b0;
      }
      #conta-gate .ini-rodape { margin-top:4px;padding-top:4px;column-gap:7px; }
      #conta-gate .ini-nick { max-width:120px;padding-inline:6px; }
      #conta-gate .ini-rodape .btn-pri { min-width:134px; }
    }
    @media (min-width:550px) and (max-width:900px) and (max-height:530px) and (orientation:landscape) {
      #conta-gate .ini-miolo { grid-template-columns:repeat(2,minmax(0,1fr)); }
      #conta-gate .ini-miolo .iniciais { grid-template-columns:1fr;gap:4px; }
      #conta-gate .ini-miolo .ini { display:grid;grid-template-columns:32% minmax(0,1fr); }
      #conta-gate .ini-miolo .ini-palco { height:100%;min-height:clamp(54px,calc((100dvh - 190px) / 3),106px);border-radius:12px 0 0 12px; }
      #conta-gate .ini-miolo .ini-info { padding:3px 6px;gap:2px;align-content:center;border-top:0; }
      #conta-gate .ini-miolo .ini-nome { font-size:clamp(15px,2.3vw,23px); }
      #conta-gate .ini-miolo .ini-habilidade { gap:1px;font-size:10px;line-height:1.16; }
      #conta-gate .ini-miolo .ini-habilidade strong { display:none; }
      #conta-gate .ini-miolo .ini-estado { top:auto;bottom:4px; }
      #conta-gate .ini-miolo .ini-lista-habilidades { grid-template-columns:repeat(4,minmax(0,1fr)); }
      #conta-gate .ini-miolo .ini-hab-acao { display:grid;justify-items:center;align-content:start;text-align:center;gap:2px;padding-inline:2px;font-size:11px;line-height:1.12; }
      #conta-gate .ini-miolo .ini-hab-icone { width:16px;height:16px; }
      #conta-gate .ini-miolo .ini-hab-ficha:not(:empty):has(.ini-demonstracao) { grid-template-columns:minmax(0,1fr) minmax(65px,25%); }
    }
    @media (min-width:550px) and (max-height:360px) and (orientation:landscape) {
      #conta-gate .ini-cabeca .sub,#conta-gate .ini-miolo .ini-previa-topo p { display:none; }
      #conta-gate .ini-cabeca { padding-bottom:3px; }
      #conta-gate .ini-miolo { padding-bottom:1px; }
      #conta-gate .ini-pre { margin-bottom:0; }
    }
    @media (min-width:550px) and (max-height:330px) and (orientation:landscape) {
      #conta-gate .ini-pre { display:none; }
    }
    @media (min-width:550px) and (max-width:599px) and (max-height:530px) and (orientation:landscape),
           (min-width:550px) and (max-width:900px) and (max-height:310px) and (orientation:landscape) {
      #conta-gate .ini-miolo { grid-template-columns:minmax(0,4fr) minmax(0,5fr); }
      #conta-gate .ini-miolo .ini-info .ini-habilidade { display:none; }
      #conta-gate .ini-miolo .ini-hab-acao { padding-inline:1px;font-size:10.5px; }
      #conta-gate .ini-resumo { position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%); }
      #conta-gate .ini-rodape { grid-template-columns:minmax(0,1fr) auto; }
      #conta-gate .ini-nick { justify-self:start; }
    }
    @media (max-width:540px) and (orientation:portrait) {
      #conta-gate .cg[data-etapa="iniciais"] { padding:13px; }
      #conta-gate .cg[data-etapa="iniciais"] .iniciais { grid-template-columns:1fr;gap:8px; }
      #conta-gate .cg[data-etapa="iniciais"] .ini { display:grid;grid-template-columns:42% minmax(0,1fr); }
      #conta-gate .cg[data-etapa="iniciais"] .ini-palco { height:100%;min-height:92px;border-radius:12px 0 0 12px; }
      #conta-gate .cg[data-etapa="iniciais"] .ini-info { border-top:0;align-content:center; }
      #conta-gate .ini-rodape { grid-template-columns:1fr; }
      #conta-gate .ini-tier,#conta-gate .ini-estado { top:5px;padding:2px 4px; }
      #conta-gate .ini-tier { left:4px; }
      #conta-gate .ini-estado { right:4px; }
    }
    @media (max-width:920px) and (orientation:landscape), (max-height:530px) and (orientation:landscape) {
      body:has(#conta-gate.vis .cg[data-etapa="iniciais"]) #btn-tela-cheia-global { top:max(6px,env(safe-area-inset-top));bottom:auto;translate:none; }
    }
    @media (prefers-reduced-motion:reduce) { #conta-gate .ini { transition:none; } }
    #conta-gate .ln { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; } #conta-gate .msg { min-height: 18px; font-size: 12.5px; color: #fca5a5; } #conta-gate .ok { color: #86efac; }
    body.cw-primeira-entrada #exp-fechar { display: none !important; }
    #conta-gate .bonus { font-size: 12px; background: #3a1f3f; border-radius: 8px; padding: 6px 8px; margin-bottom: 8px; }`;
  document.head.append(css);
  const gate = document.createElement('div'); gate.id = 'conta-gate'; document.body.append(gate);
  let aba = 'entrar', escolhido = null, nickEscolhido = '', versao = 0, ultimoEnviado = '', cloudExtra = {}, logado = false, sincronizando = false, saindo = false, geracaoEntrada = 0;
  const msg = (t, ok = false) => { const m = gate.querySelector('.msg'); if (m) { m.textContent = t; m.classList.toggle('ok', ok); } };
  const urlJogar = () => `${location.origin}/jogar`;
  const limparUrl = () => { if (location.pathname.startsWith('/jogar') && (location.hash || location.search)) history.replaceState(null, '', '/jogar'); };

  function botaoNick() {
    return `<button type="button" class="ini-nick" data-ini-nick aria-haspopup="dialog" aria-controls="ini-painel-nick">${esc(nickEscolhido ? `Nick: ${nickEscolhido}` : 'Escolher nick')}</button>`;
  }

  function painelNick() {
    return `<dialog id="ini-painel-nick" class="ini-painel-nick" aria-labelledby="ini-nick-titulo">
      <form class="ini-nick-form" method="dialog">
        <h2 id="ini-nick-titulo">Escolher nick</h2>
        <label for="ini-nick-input">Nick do Domador</label>
        <input id="ini-nick-input" aria-describedby="ini-nick-dica ini-nick-erro" placeholder="Azazel (padrão)" autocomplete="off" autofocus>
        <p class="ini-nick-dica" id="ini-nick-dica">Até ${LIMITE_NICK_REGIAO1} caracteres. Use letras, números, espaço, ponto, hífen, apóstrofo ou sublinhado.</p>
        <p class="ini-nick-erro" id="ini-nick-erro" role="alert"></p>
        <div class="ini-nick-acoes">
          <button type="button" class="btn-sec" data-nick-cancelar>Cancelar</button>
          <button type="button" class="btn-sec" data-nick-padrao>Usar padrão</button>
          <button type="submit" class="btn-pri">Usar nick</button>
        </div>
      </form>
    </dialog>`;
  }

  function abrirPainelNick(botao) {
    const painel = gate.querySelector('.ini-painel-nick');
    if (!painel || painel.open) return;
    const campo = painel.querySelector('input');
    campo.value = nickEscolhido;
    campo.removeAttribute('aria-invalid');
    painel.querySelector('.ini-nick-erro').textContent = '';
    painel.onkeydown = (e) => {
      if (e.key !== 'Tab' || e.defaultPrevented || !painel.open) return;
      const controles = [...painel.querySelectorAll('input:enabled, button:enabled')];
      const atual = controles.indexOf(document.activeElement);
      if (!controles.length || (atual >= 0 && atual !== (e.shiftKey ? 0 : controles.length - 1))) return;
      e.preventDefault();
      (e.shiftKey ? controles.at(-1) : controles[0]).focus();
    };
    painel.addEventListener('close', () => {
      painel.onkeydown = null;
      botao.focus();
    }, { once: true });
    painel.showModal();
    campo.focus();
    campo.select();
  }

  function escolherNick(painel, valor) {
    const nick = validarNickRegiao1(valor);
    const campo = painel.querySelector('input');
    if (nick === null) {
      campo.setAttribute('aria-invalid', 'true');
      painel.querySelector('.ini-nick-erro').textContent = 'Esse nick não é válido. Veja os caracteres permitidos.';
      campo.focus();
      return;
    }
    nickEscolhido = nick;
    gate.querySelector('[data-ini-nick]').textContent = nick ? `Nick: ${nick}` : 'Escolher nick';
    painel.close();
  }

  // Roupa escolhida na prévia, por espécie; zera quando os cartões são redesenhados.
  const visualPrevia = {};
  const skinPrevia = () => skinDaPreviaInicial(escolhido, visualPrevia[escolhido] || 'normal');
  const attrsSkinPrevia = (skin) => skin.filtro ? ` style="--hab-skin:${esc(skin.filtro)}" data-hab-skin="${esc(skin.paleta)}"` : '';
  function cartoes() {
    for (const k of Object.keys(visualPrevia)) delete visualPrevia[k];
    const reduzir = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return `<div class="iniciais" role="group" aria-label="Oníricos iniciais">${INICIAIS.map((l) => {
      // Sementil usa o WebP animado com alfa, sem depender do suporte a vídeo transparente.
      const previaNovo = previaVisualInicial(l.especie, 'normal');
      const clip = previaNovo?.idle ? `../../../${previaNovo.idle}`
        : l.especie === 'Sementil' ? null : resolverAnimacaoOnirico(l.especie, 'idle', 'direita', 1)?.url;
      const quadro = previaNovo?.arte ? `../../../${previaNovo.arte}`
        : l.especie === 'Sementil' ? `../../../${arteSementilF1({ reduzirMovimento: reduzir })}`
        : QUADRO_IDLE_INICIAL[l.especie] ? PASTA_QUADROS_INICIAIS + QUADRO_IDLE_INICIAL[l.especie] : null;
      const fundo = PAISAGENS_INICIAIS[l.elementoId];
      const estilo = fundo ? ` style="--ini-arte:url('../../../${esc(fundo)}')"` : '';
      const figura = clip && quadro && !reduzir
        ? `<video class="sp" data-espera-idle autoplay muted loop playsinline preload="auto" src="${esc(clip)}" data-quadro="${esc(quadro)}" aria-hidden="true"></video><img class="sp" hidden alt="">`
        : quadro ? `<img class="sp" src="${esc(quadro)}" alt="">` : '';
      const destaque = destaqueDaEscolhaInicial(l.especie);
      return `<button type="button" class="ini" aria-pressed="${escolhido === l.especie}" data-ini="${esc(l.especie)}" data-elemento="${esc(l.elementoId)}">
        <span class="ini-palco"${estilo}>${figura}<span class="ini-tier" title="${esc(l.raridade)}">T${l.tier} · F1</span><span class="ini-estado" aria-hidden="true">✓ Escolhido</span></span>
        <span class="ini-info"><b class="ini-nome">${esc(l.especie)}</b>
          <span class="ini-elemento"><img src="${ICONE_ELEMENTO_INICIAL}${esc(l.elementoId)}.png" alt="" onerror="this.hidden=true">${esc(l.elemento)} · ${esc(l.classe)}</span>
          ${destaque ? `<span class="ini-habilidade"><strong>${esc(destaque.nome)}</strong><small>${esc(destaque.resumo)}</small></span>` : ''}</span>
      </button>`;
    }).join('')}</div>`;
  }
  function ligarVideosIniciais() {
    gate.querySelectorAll('.ini-palco video').forEach((v) => {
      const tocar = () => { if (!document.hidden) v.play?.().catch(() => {}); };
      tocar();
      v.addEventListener('canplay', tocar, { once: true });
      // Sem capa: a arte parada é outra pose e parecia uma animação antiga
      // trocando pela nova. Até o primeiro quadro fica só o fundo do cartão;
      // rede lenta segue esperando, e só um erro troca pela arte (abaixo).
      const revelar = () => v.toggleAttribute('data-espera-idle', false);
      if (v.readyState >= 2) revelar();
      else v.addEventListener('loadeddata', revelar, { once: true });
    });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ligarVideosIniciais(); });
  function desenharPreviaInicial() {
    const previa = gate.querySelector('.ini-previa');
    if (!previa) return;
    const habs = habilidadesDaEscolhaInicial(escolhido);
    const variante = visualPrevia[escolhido] || 'normal';
    const skin = skinPrevia();
    previa.hidden = !habs.length;
    const visuais = previaVisualInicial(escolhido, 'normal')
      ? `<div class="ini-visuais" role="group" aria-label="Visuais de ${esc(escolhido)}"><small>Visual:</small>${[['normal', 'Normal'], ['gratis', 'Grátis'], ['shiny', 'Shiny']].map(([v, rotulo]) => `<button type="button" data-ini-visual="${v}" aria-pressed="${v === variante}">${rotulo}</button>`).join('')}<small>Prévia — shiny é raro e não vem na escolha.</small></div>` : '';
    previa.innerHTML = habs.length ? `<div class="ini-previa-topo"><h2>Habilidades de ${esc(escolhido)}</h2><p>Toque numa habilidade para conferir.</p></div>${visuais}
      <div class="ini-lista-habilidades" role="group" aria-label="Habilidades iniciais">${habs.map((h) => {
        const icon = h.icone?.caminho ? `<img src="../../../${esc(h.icone.caminho)}" alt="" onerror="this.hidden=true">` : h.icone?.svg || '';
        return `<button type="button" class="ini-hab-acao" data-ini-habilidade="${esc(h.id)}" aria-pressed="false">
          ${icon ? `<span class="ini-hab-icone" aria-hidden="true"${attrsSkinPrevia(skin)}>${icon}</span>` : ''}${esc(h.nome)}</button>`;
      }).join('')}</div><div class="ini-hab-ficha" aria-live="polite"></div>` : '';
  }
  function revelarPreviaSePreciso(painel) {
    const miolo = painel?.closest('.ini-miolo');
    if (miolo && miolo.scrollHeight > miolo.clientHeight) painel.scrollIntoView({ block: 'nearest' });
  }
  function mostrarVisualInicial(variante) {
    const previa = previaVisualInicial(escolhido, variante);
    const cartao = gate.querySelector(`[data-ini="${escolhido}"] .ini-palco`);
    if (!previa || !cartao) return;
    visualPrevia[escolhido] = variante;
    const skin = skinPrevia();
    const rotulo = cartao.closest('.ini')?.querySelector('.ini-elemento');
    const l = INICIAIS.find((i) => i.especie === escolhido);
    if (rotulo && l) {
      rotulo.innerHTML = `<img src="${ICONE_ELEMENTO_INICIAL}${esc(skin.elementoId)}.png" alt="" onerror="this.hidden=true">${esc(skin.elemento)} · ${esc(l.classe)}`;
      rotulo.dataset.elementoRoupa = skin.elementoId;
    }
    const resumo = gate.querySelector('.ini-resumo');
    if (resumo && l) resumo.textContent = `${l.especie} · ${skin.elemento} · ${l.classe}. ${destaqueDaEscolhaInicial(l.especie)?.papel || ''}`.trim();
    gate.querySelectorAll('.ini-previa .ini-hab-icone').forEach((ic) => {
      if (skin.filtro) { ic.style.setProperty('--hab-skin', skin.filtro); ic.dataset.habSkin = skin.paleta; }
      else { ic.style.removeProperty('--hab-skin'); delete ic.dataset.habSkin; }
    });
    const demo = gate.querySelector('.ini-hab-ficha .ini-demonstracao');
    if (demo) {
      if (skin.filtro) { demo.style.setProperty('--hab-skin', skin.filtro); demo.dataset.habSkin = skin.paleta; }
      else { demo.style.removeProperty('--hab-skin'); delete demo.dataset.habSkin; }
    }
    gate.querySelectorAll('[data-ini-visual]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.iniVisual === variante)));
    const reduzir = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const figura = previa.idle && !reduzir
      ? `<video class="sp" data-espera-idle autoplay muted loop playsinline preload="auto" src="${esc(urlIdleVisualInicial(previa.idle))}" data-quadro="../../../${esc(previa.arte)}"${estiloPreviaIdleInicial(previa.idle)} aria-hidden="true"></video><img class="sp" hidden alt="">`
      : `<img class="sp" src="../../../${esc(previa.arte)}" alt="">`;
    cartao.querySelectorAll(':is(video,img).sp').forEach((el) => el.remove());
    cartao.insertAdjacentHTML('afterbegin', figura);
    if (previa.filtroAzul) {
      // O filtro azul é só para o idle normal em vídeo; com movimento
      // reduzido a figura é a arte shiny parada, que já tem a cor certa.
      const midia = cartao.querySelector('video.sp');
      if (midia) marcarBrilhante(midia, escolhido);
    }
    ligarVideosIniciais();
  }
  function mostrarPreviaHabilidade(id) {
    const h = habilidadesDaEscolhaInicial(escolhido).find((h) => h.id === id);
    const ficha = gate.querySelector('.ini-hab-ficha');
    if (!h || !ficha) return;
    const reduzir = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    gate.querySelectorAll('[data-ini-habilidade]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.iniHabilidade === id)));
    ficha.innerHTML = `<div><h3>${esc(h.nome)}</h3><p>${esc(h.tipo)} · ${esc(h.alvo)} · Recarga: ${esc(h.recarga)}</p>
      ${h.efeitos.length ? `<p>${h.efeitos.map(esc).join(' · ')}</p>` : ''}</div>${h.clip
      ? `<figure class="ini-demonstracao"${attrsSkinPrevia(skinPrevia())}><video src="../../../${esc(h.clip)}" aria-label="Efeito visual de ${esc(h.nome)}" preload="metadata" muted playsinline ${reduzir ? '' : 'autoplay'}></video>
        <button type="button" data-ini-rever aria-label="Reproduzir efeito" title="Reproduzir efeito"><span aria-hidden="true">► Rever</span></button></figure>` : ''}`;
    revelarPreviaSePreciso(ficha);
  }
  gate.addEventListener('error', (e) => {
    const video = e.target;
    if (!(video instanceof HTMLVideoElement)) return;
    if (video.matches('.ini-hab-ficha video')) {
      const aviso = document.createElement('p');
      aviso.textContent = 'Prévia em vídeo indisponível.';
      (video.closest('.ini-demonstracao') || video).replaceWith(aviso);
      return;
    }
    if (!video.matches('.ini-palco video') || !video.dataset.quadro) return;
    const quadro = video.nextElementSibling;
    video.hidden = true;
    if (quadro instanceof HTMLImageElement) { quadro.src = video.dataset.quadro; quadro.hidden = false; }
  }, true);
  function desenhar() {
    const email = A.email();
    const vinculado = Boolean(getSave().conta?.uid);
    const convidado = ehConvidadoComProgresso(getSave());
    if (aba === 'criar' && convidado && !escolhido) escolhido = getSave().conta.inicial;
    let corpo = '';
    if (teste.lab && !A.isEnabled()) {
      const temTesteSalvo = (() => { try { return Boolean(localStorage.getItem(CHAVE_SAVE_TESTE_LOCAL)); } catch { return false; } })();
      const texto = teste.ativo
        ? 'Partida de teste. O progresso deste teste fica salvo neste navegador, mesmo fechando a aba; sua conta principal está preservada e você só volta a ela pelo botão abaixo.'
        : 'A Lab não usa conta online. Continuar abre o progresso salvo neste navegador.';
      const acao = teste.ativo ? (precisaEscolher(getSave()) ? 'Escolher inicial' : 'Continuar teste') : 'Continuar jogo';
      // Na principal, com um teste já salvo, aparecem as duas saídas: retomar o
      // teste salvo ou começar um teste novo (pede confirmação antes de trocar).
      const botoesTeste = teste.ativo
        ? '<button class="btn-sec" data-acao="novo-teste">Recomeçar este teste do zero</button><button class="btn-sec" data-acao="partida-principal">Voltar à conta principal</button>'
        : temTesteSalvo
          ? '<button class="btn-sec" data-acao="novo-teste">Continuar partida de teste salva</button><button class="btn-sec" data-acao="nova-partida-teste">Nova partida de teste</button>'
          : '<button class="btn-sec" data-acao="novo-teste">Nova partida de teste</button>';
      corpo = `<p class="sub">${texto}</p><div class="ln"><button class="btn-pri" data-acao="local">${acao}</button>
        ${botoesTeste}</div>`;
    } else if (!A.isEnabled()) corpo = vinculado
      ? '<p class="sub">Não foi possível conectar às contas. Entre novamente quando a conexão voltar para acessar a partida vinculada. Seu progresso foi preservado.</p><button class="btn-pri" data-acao="tentar-conexao">Tentar novamente</button>'
      : `<p class="sub">Contas indisponíveis no momento. Você pode jogar com o save deste aparelho.</p><div class="ln"><button class="btn-pri" data-acao="local">${CAMPANHA_PRINCIPAL_ATIVA ? 'Continuar campanha' : 'Continuar jogo'}</button></div>`;
    else if (email) corpo = `<p>Conectado como <b>${esc(email)}</b>.</p><div class="ln"><button class="btn-pri" data-acao="continuar">${CAMPANHA_PRINCIPAL_ATIVA ? 'Continuar campanha' : 'Continuar jogo'}</button><button class="btn-sec" data-acao="sair">Sair da conta</button></div>`;
    else corpo = `<div class="abas"><button class="btn-sec" aria-selected="${aba === 'entrar'}" data-aba="entrar">Entrar</button><button class="btn-sec" aria-selected="${aba === 'criar'}" data-aba="criar">Criar conta</button></div>
      ${aba === 'criar'
        ? (convidado
          ? `<div class="bonus">🎁 Criar conta preserva todo o seu progresso de convidado (inicial <b>${esc(escolhido)}</b>) e libera na hora <b>+20.000 💎</b> e <b>10 dias de VIP</b>.</div>`
          : `<div class="bonus">🎁 Conta nova: escolha seu inicial e ganhe <b>20.000 💎</b> e <b>10 dias de VIP</b>.</div><label>Escolha seu inicial</label>${botaoNick()}${cartoes()}<section class="ini-previa" aria-label="Prévia de habilidades" hidden></section>${painelNick()}`)
        : ''}
      <form id="cg-form"><label>E-mail<input type="email" id="cg-email" autocomplete="email" required></label><label>Senha<input type="password" id="cg-senha" autocomplete="${aba === 'criar' ? 'new-password' : 'current-password'}" minlength="6" required></label>
      <div class="ln"><button class="btn-pri" type="submit">${aba === 'criar' ? 'Criar conta e jogar' : 'Entrar'}</button>${aba === 'entrar' ? '<button class="btn-sec" type="button" data-acao="esqueci">Esqueci a senha</button>' : ''}${vinculado ? '<p class="sub">Entre para acessar sua partida vinculada.</p>' : `<button class="btn-sec" type="button" data-acao="local">${convidado ? 'Continuar como convidado' : 'Jogar sem conta'}</button>`}</div></form>`;
    const avisoGrafico = document.body.classList.contains('cw-lab-sem-webgl')
      ? '<p class="sub" role="status" data-cw-sem-webgl>Gráficos 3D indisponíveis neste navegador. O Refúgio e a Campanha Mini abrem em 2D.</p>' : '';
    gate.innerHTML = `<div class="cg"><h1>Confusion Waves: Double Perspective</h1><p class="sub">Idle Game · ${CAMPANHA_PRINCIPAL_ATIVA ? 'a campanha começa na Praia Inicial.' : 'comece pelo Refúgio do Farol.'}</p>${avisoGrafico}${corpo}<p class="msg"></p></div>`;
    desenharPreviaInicial();
    ligarVideosIniciais();
  }
  // Primeira entrada sem conta: escolha do inicial → Refúgio com o inicial em repouso; a Praia só abre pelo botão Campanha
  function desenharEscolhaExclusiva(acao, indicador = '') {
    escolhido = null;
    nickEscolhido = '';
    const cg = gate.querySelector('.cg');
    cg.dataset.etapa = 'iniciais';
    cg.innerHTML = `<header class="ini-cabeca"><p class="ini-pre">Confusion Waves · Primeira jornada</p><h1 tabindex="-1">Escolha seu inicial</h1>
      <p class="sub">Compare os três Oníricos e escolha o primeiro companheiro da sua equipe.</p></header>
      <div class="ini-miolo">${cartoes()}<section class="ini-previa" aria-label="Prévia de habilidades" hidden></section>
        <div class="ini-previa-vazia" aria-hidden="true">Toque em um Onírico para ver suas habilidades.</div></div>
      <div class="ini-rodape"><p class="ini-resumo" role="status">Selecione um Onírico para liberar a confirmação.</p>
        ${botaoNick()}<button class="btn-pri" data-acao="${esc(acao)}" data-confirmar-escolha ${indicador} disabled>Começar jornada</button></div><p class="msg" role="status"></p>${painelNick()}`;
    cg.querySelector('.ini-cabeca h1')?.focus({ preventScroll: true });
    ligarVideosIniciais();
  }
  function escolherInicialLocal() { desenharEscolhaExclusiva('comecar-local', setaTutorial()); }
  function entrarLocal() {
    if (!teste.lab && getSave().conta?.uid) { msg('Entre para acessar sua partida vinculada.'); return; }
    if (precisaEscolher(getSave())) escolherInicialLocal(); else liberarJogo();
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
  // Preserva a query (mapa/testeLocal): recarregar sem ela trocava a conta em
  // uso sozinho, caindo na principal e pedindo para criar de novo.
  function trocarSave(obj) { localStorage.setItem(chaveSave, typeof obj === 'string' ? obj : JSON.stringify(obj)); try { sessionStorage.setItem(LIBERADO, '1'); } catch {} location.replace(location.pathname.startsWith('/jogar') ? '/jogar' : location.pathname + location.search); }

  // Decide o save ao entrar: nuvem (se mais recente ou de outro aparelho), save local da mesma conta, ou conta elegível ao bônus único
  async function sincronizarAoEntrar(nickConfirmado) {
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
      const s = prepararContaNova(getSave(), { userId: u.id, inicial, nick: nickConfirmado ?? u.user_metadata?.cw_nick, nickExplicito: Boolean(validarNickRegiao1(nickConfirmado)), novo: dec.novo });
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
  let ultimoAvisoSync = '';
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
      ultimoAvisoSync = '';
      try { sessionStorage.removeItem(AVISO_SYNC_PENDENTE); } catch {}
      return true;
    };
    try { return registrarEnvio(await A.push(doc, versao)); }
    catch (e) {
      if (!contaAtual()) return false;
      const codigo = Number(e?.status) || 0;
      if (codigo === 409) {
        try {
          const r = await A.pull();
          if (!contaAtual()) return false;
          versao = r.version || 0;
          return registrarEnvio(await A.push(doc, versao));
        } catch {}
      } else {
        const motivo = motivoFalhaEnvioSave(codigo);
        const chave = uid + ':' + codigo;
        if (chave !== ultimoAvisoSync) {
          ultimoAvisoSync = chave;
          if (gate.classList.contains('vis')) {
            try { sessionStorage.setItem(AVISO_SYNC_PENDENTE, JSON.stringify({ uid, codigo })); } catch {}
            msg(motivo);
          } else mostrarToast?.(motivo, 6000);
        }
      }
      return false;
    }
  }
  setInterval(() => { if (logado) enviar(); }, 20000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && logado) enviar(); });

  gate.addEventListener('click', async (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.aba) { aba = t.dataset.aba; nickEscolhido = ''; desenhar(); return; }
    if (t.hasAttribute('data-ini-nick')) { abrirPainelNick(t); return; }
    if (t.hasAttribute('data-nick-cancelar')) { t.closest('dialog').close(); return; }
    if (t.hasAttribute('data-nick-padrao')) { escolherNick(t.closest('dialog'), ''); return; }
    if (t.hasAttribute('data-ini-rever')) {
      const v = t.closest('.ini-demonstracao')?.querySelector('video');
      if (v) { v.currentTime = 0; v.play().catch(() => {}); }
      return;
    }
    if (t.dataset.iniVisual) { mostrarVisualInicial(t.dataset.iniVisual); return; }
    if (t.dataset.iniHabilidade) { mostrarPreviaHabilidade(t.dataset.iniHabilidade); return; }
    if (t.dataset.ini) {
      const l = INICIAIS.find((i) => i.especie === t.dataset.ini);
      if (!l) return;
      escolhido = l.especie;
      gate.querySelectorAll('.ini').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ini === escolhido)));
      const confirmar = gate.querySelector('[data-confirmar-escolha]');
      const resumo = gate.querySelector('.ini-resumo');
      if (confirmar) { confirmar.disabled = false; confirmar.textContent = `Começar com ${l.especie}`; }
      if (resumo) resumo.textContent = `${l.especie} · ${skinDaPreviaInicial(l.especie, visualPrevia[l.especie] || 'normal').elemento} · ${l.classe}. ${destaqueDaEscolhaInicial(l.especie)?.papel || ''}`.trim();
      desenharPreviaInicial();
      revelarPreviaSePreciso(gate.querySelector('.ini-miolo .ini-previa'));
      msg('');
      return;
    }
    const a = t.dataset.acao;
    if (a === 'local') { entrarLocal(); return; }
    if (a === 'tentar-conexao') { location.reload(); return; }
    if (teste.lab && !A.isEnabled() && (a === 'novo-teste' || (a === 'nova-partida-teste' && !teste.ativo) || (a === 'partida-principal' && teste.ativo))) {
      if (a === 'nova-partida-teste' && !confirm('Começar uma partida de teste nova? A partida de teste salva neste navegador será substituída. Sua conta principal não muda.')) return;
      try {
        sessionStorage.removeItem(LIBERADO);
        // Salva a conta em uso antes de trocar: nenhuma troca perde progresso.
        salvar();
        // Só apaga o save do teste no recomeço explícito de dentro dele. Entrar
        // na partida de teste a partir da principal retoma o save salvo.
        // A página que está saindo ainda pode autosalvar em pagehide; a nova
        // página de teste limpa apenas seu próprio save antes de o carregar.
        if ((a === 'novo-teste' && teste.ativo) || a === 'nova-partida-teste') sessionStorage.setItem(CHAVE_REINICIAR_TESTE_LOCAL, '1');
      } catch { msg('Esta aba não permite criar uma partida de teste. Tente uma aba anônima.'); return; }
      location.assign(a === 'partida-principal' ? teste.partidaPrincipal : teste.partidaTeste);
      return;
    }
    if (a === 'comecar-local') {
      if (!escolhido) { msg('Escolha um inicial.'); return; }
      if (precisaEscolher(getSave())) { prepararInicialLocal(getSave(), escolhido, Date.now(), nickEscolhido); iniciarTutorialInterativo(getSave()); salvar(); }
      liberarJogo(); return;
    }
    if (a === 'sair') { await sairDaConta(); return; }
    if (a === 'continuar') { await sincronizarAoEntrar(); return; }
    if (a === 'confirmar-inicial') { if (!escolhido) { msg('Escolha um inicial.'); return; } localStorage.setItem(PENDENTE, escolhido); await sincronizarAoEntrar(nickEscolhido); return; }
    if (a === 'esqueci') { const em = gate.querySelector('#cg-email')?.value; if (!em) { msg('Digite seu e-mail.'); return; } try { await A.resetPassword(em, urlJogar()); msg('Enviamos um link para redefinir a senha.', true); } catch (err) { msg(err.message || 'Falha ao enviar.'); } }
  });
  gate.addEventListener('submit', async (e) => {
    if (e.target.matches('.ini-nick-form')) {
      e.preventDefault();
      escolherNick(e.target.closest('dialog'), e.target.querySelector('input').value);
      return;
    }
    if (!e.target.matches('#cg-form')) return;
    e.preventDefault();
    const em = gate.querySelector('#cg-email').value.trim(), pw = gate.querySelector('#cg-senha').value;
    try {
      if (aba === 'criar') {
        const iniEscolhido = escolhido || (!saveNovo(getSave()) ? getSave().conta?.inicial : null);
        if (!iniEscolhido) { msg('Escolha um inicial.'); return; }
        escolhido = iniEscolhido;
        localStorage.setItem(PENDENTE, iniEscolhido);
        const nick = validarNickRegiao1(ehConvidadoComProgresso(getSave()) ? getSave().conta?.nome : nickEscolhido);
        const r = await A.signUp(em, pw, { emailRedirectTo: urlJogar(), data: { inicial: iniEscolhido, ...(nick ? { cw_nick: nick } : {}) } });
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
    if (teste.lab && !A.isEnabled() && botaoSair) botaoSair.textContent = teste.ativo ? '🚪 Voltar à conta principal' : '🚪 Voltar à tela inicial';
    const u = A.user();
    if (u && getSave().conta?.uid === u.id) { logado = true; try { const r = await A.pull(); versao = r.version || 0; cloudExtra = r.save ? { ...r.save } : {}; delete cloudExtra.regiao1; } catch {} }
    if (geracao !== geracaoEntrada) return;
    if (jaLiberado && (u ? logado : teste.lab || !getSave().conta?.uid) && (!(teste.ativo || teste.lab) || !precisaEscolher(getSave()))) {
      if (consumirToastBonusBoasVindas(typeof sessionStorage !== 'undefined' ? sessionStorage : null)) {
        setTimeout(() => mostrarToast?.(MENSAGEM_BONUS_BOAS_VINDAS, 6000), 250);
      }
      try {
        const aviso = JSON.parse(sessionStorage.getItem(AVISO_SYNC_PENDENTE) || 'null');
        sessionStorage.removeItem(AVISO_SYNC_PENDENTE);
        if (u && aviso?.uid === u.id) {
          ultimoAvisoSync = u.id + ':' + aviso.codigo;
          setTimeout(() => {
            if (A.user()?.id === aviso.uid && ultimoAvisoSync === aviso.uid + ':' + aviso.codigo) {
              mostrarToast?.(motivoFalhaEnvioSave(aviso.codigo), 6000);
            }
          }, 400);
        }
      } catch {}
      abrirRefugioPrimeiro();
      return;
    }
    // voltou da confirmação de e-mail: já tem sessão, então entra direto
    if (u && !logado && veioDoEmail) { gate.classList.add('vis'); desenhar(); await sincronizarAoEntrar(); return; }
    desenhar(); gate.classList.add('vis');
  })();
  async function sairDaConta() {
    // Na partida de teste, "Voltar à conta principal" só troca ao clicar:
    // grava o progresso do teste (persistente) e navega para a principal,
    // sem apagar nada. Dá para retomar o teste depois pelo botão dele.
    if (teste.ativo) {
      salvar();
      try { sessionStorage.removeItem(LIBERADO); } catch {}
      location.assign(teste.partidaPrincipal);
      return true;
    }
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
    aba = 'entrar'; escolhido = null; nickEscolhido = ''; versao = 0; ultimoEnviado = ''; cloudExtra = {};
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
