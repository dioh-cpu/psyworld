// Trilha de primeira entrada. Contas que já concluíram não são inscritas de novo.
import { mapaTutoriaisDe, setaTutorial } from './regiao1-tutoriais-modos.js';
import { POCOES } from './regiao1-progressao.js';

const ETAPAS = {
  campanha_11: {
    destino: 'campanhaMini',
    titulo: 'Sua primeira batalha',
    texto: 'Vença a fase 1-1 da Campanha Mini para ganhar 10 invocações grátis e uma poção de XP.',
    botao: 'Abrir Campanha Mini',
  },
  campanha: {
    destino: 'campanhaMini',
    titulo: 'Sua primeira batalha',
    texto: 'Vença a fase 1-1 da Campanha Mini para ganhar sua primeira poção de XP.',
    botao: 'Abrir Campanha Mini',
  },
  invocacao_11: {
    destino: 'oniricos',
    titulo: 'Resgate suas 10 invocações grátis',
    texto: 'Use as 10 invocações da primeira vitória no Banner Permanente, sem gastar tickets, diamantes ou invocações diárias.',
    botao: 'Abrir Invocação',
  },
  pocao: {
    destino: 'equipe',
    titulo: 'Fortaleça um Onírico',
    texto: 'Você recebeu uma poção de XP! Abra Equipe, escolha um Onírico e use a poção nele. A escolha é sua.',
    botao: 'Abrir Equipe',
  },
};

export function iniciarTutorialInterativo(save) {
  const tut = mapaTutoriaisDe(save);
  tut.trilha_interativa ??= 'campanha_11';
}

export function etapaTutorialInterativo(save) {
  const etapa = save?.idle?.exp?.tut?.trilha_interativa;
  const venceu11 = Boolean(save?.idle?.campanhaMini?.fases?.['1-1']?.vencida);
  // O estado antigo "invocacao" ainda não recebeu um lote; pode acompanhar a
  // ordem nova. Quem já invocou ou encerrou a trilha antiga não ganha outro lote.
  if (etapa === 'campanha_11' || etapa === 'invocacao' || etapa === 'invocacao_11') {
    return venceu11 ? 'invocacao_11' : 'campanha_11';
  }
  if (etapa === 'campanha' && venceu11) return 'pocao';
  if (etapa === 'pocao' && !Object.keys(POCOES).some((id) => save.idle.hw?.pocoes?.[id] > 0)) {
    return venceu11 ? null : 'campanha';
  }
  if (Object.hasOwn(ETAPAS, etapa)) return etapa;
  // N505 — etapa salva inválida (ex.: 5): volta ao início da trilha. Não
  // reescreve 'concluido' (terminal legítimo) nem a ausência (trilha nunca
  // iniciada); 'invocacao' (legado) já foi tratado no primeiro if.
  if (etapa === 'concluido' || etapa === undefined || etapa === null) return null;
  return venceu11 ? 'invocacao_11' : 'campanha_11';
}

export function definirVitoriaTutorial11(save, fase) {
  if (fase !== '1-1' || !save?.idle?.campanhaMini?.fases?.['1-1']?.vencida) return;
  const atual = etapaTutorialInterativo(save);
  const raw = save?.idle?.exp?.tut?.trilha_interativa;
  if (atual === 'invocacao_11' || (atual === 'pocao' && raw === 'campanha')) {
    mapaTutoriaisDe(save).trilha_interativa = atual;
  }
}

export function avancarTutorialInterativo(save, etapa) {
  const tut = save?.idle?.exp?.tut;
  if (!tut) return false;
  if (etapa === 'invocacao_11' && etapaTutorialInterativo(save) === etapa) {
    tut.trilha_interativa = 'pocao';
    return true;
  }
  // O chamador já aplicou a poção, inclusive se ela era a última do inventário.
  if (etapa === 'pocao' && (tut.trilha_interativa === 'pocao' || etapaTutorialInterativo(save) === 'pocao')) {
    tut.trilha_interativa = 'concluido';
    return true;
  }
  return false;
}

export const instrucaoTutorialInterativo = (etapa) => ETAPAS[etapa] || null;

export function renderTutorialInterativo(save) {
  const etapa = etapaTutorialInterativo(save);
  if (!etapa) return '';
  const { destino, titulo, texto, botao } = ETAPAS[etapa];
  return `<aside class="trilha-interativa" data-trilha-interativa="${etapa}">
    <div><strong>${titulo}</strong><p>${texto}</p></div>
    <button type="button" class="btn-pri" data-desc-ir="${destino}" ${setaTutorial()}>${botao}</button>
  </aside>`;
}
