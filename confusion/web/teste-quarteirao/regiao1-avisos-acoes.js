import { invocacoesGratisDe } from './regiao1-exp-regras.js';
import { infoPasse } from './regiao1-passe-regras.js';
import { CAPITULOS_CAMPANHA_MINI, statusCapitulo } from './regiao1-campanha-mini-regras.js';
import { listarParalelasCapitulo, temPremioMissaoPendente } from './regiao1-missoes-regras.js';
import { etapaTutorialInterativo } from './regiao1-tutorial-interativo.js';
import { eventoAtivo, halloweenCapitulo8Concluido } from './regiao1-halloween-regras.js';
import { avisoSemanal } from './regiao1-semanal-regras.js';

export function avisosAcoes(save, agora = Date.now()) {
  // Esses seletores também normalizam saves. Apenas os ramos que alteram são
  // copiados, sem tocar na coleção nem iniciar pagamentos.
  const idle = { ...save.idle }, leitura = { ...save, idle };
  for (const k of ['campanhaMini', 'missoes', 'armasUnicas', 'exp', 'passe']) {
    if (idle[k]) idle[k] = structuredClone(idle[k]);
  }
  const passe = infoPasse(leitura, agora);
  const etapa = etapaTutorialInterativo(leitura);
  const permanente = etapa === 'invocacao_11' || Number(idle.exp?.tickets) >= 1 ||
    invocacoesGratisDe(leitura, agora).saldo >= 1;
  const halloween = eventoAtivo(new Date(agora)) && halloweenCapitulo8Concluido(leitura) && Number(idle.hw?.tickets) >= 1;
  const marcos = temPremioMissaoPendente(leitura);
  // Banner Semanal: ticket para invocar; Evento da Semana: selos para coletar.
  const semanal = avisoSemanal(leitura, agora);
  const secundarias = CAPITULOS_CAMPANHA_MINI.some(({ capitulo }) =>
    listarParalelasCapitulo(leitura, capitulo).some(m => m.reliquiaPendente ||
      (m.desbloqueada && (m.estado === 'disponivel' || (m.estado === 'ativa' && m.acaoPronta)))));
  const baus = CAPITULOS_CAMPANHA_MINI.some(({ capitulo }) => {
    const s = statusCapitulo(leitura, capitulo);
    return s.desbloqueado && (s.baus.some(x => x.atingido && !x.coletado) ||
      s.fasesStatus.some(x => x.desbloqueada && x.estrelas >= 3 && !x.bauColetado));
  });
  return { passe, permanente, halloween, semanal, baus, marcos, secundarias, equipe: etapa === 'pocao' };
}

export function marcaAcaoPronta(ativo, descricao = 'Ação disponível') {
  return ativo ? ` data-cw-acao-pronta aria-description="${descricao}"` : '';
}

export const CSS_ACOES_PRONTAS = `
  #modal-exp :is(.ref-lado button,.ref-dock,.ref-pop-btn,#exp-abas button)[data-cw-acao-pronta] {position:relative}
  #modal-exp button[data-cw-acao-pronta]::after {
    content:"";position:absolute;z-index:2;inset-block-start:5px;inset-inline-end:5px;
    width:9px;height:9px;border-radius:50%;box-sizing:border-box;border:1px solid #fff4af;
    background:#ffdf34;box-shadow:0 0 0 1px #402400,0 0 7px 2px #ffc526b8;pointer-events:none;
  }
  #modal-exp .ref-passe[data-cw-acao-pronta]::after {inset-block-start:auto;inset-block-end:5px;inset-inline-end:10px}
  @media (forced-colors:active) {
    #modal-exp button[data-cw-acao-pronta]::after {background:Highlight;border-color:ButtonText;box-shadow:none}
  }
`;
