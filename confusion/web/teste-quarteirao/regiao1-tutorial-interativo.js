// Estado do tutorial de primeira entrada. Saves anteriores não recebem a trilha.
import { mapaTutoriaisDe } from './regiao1-tutoriais-modos.js';
import { POCOES } from './regiao1-progressao.js';

const ETAPAS = {
  invocacao: {
    destino: 'oniricos',
    titulo: 'Conheça seus Oníricos',
    texto: 'Comece reunindo sua equipe. Abra a Invocação e faça uma invocação de 10.',
    botao: 'Ir para Invocação',
  },
  campanha: {
    destino: 'campanhaMini',
    titulo: 'Sua próxima aventura',
    texto: 'Toque em Campanha Mini para continuar.',
    botao: 'Campanha Mini',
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
  tut.trilha_interativa ??= 'invocacao';
}

export function etapaTutorialInterativo(save) {
  const etapa = save?.idle?.exp?.tut?.trilha_interativa;
  if (etapa === 'pocao' && !Object.keys(POCOES).some((id) => save.idle.hw?.pocoes?.[id] > 0)) {
    return save.idle.campanhaMini?.fases?.['1-1']?.vencida ? null : 'campanha';
  }
  return Object.hasOwn(ETAPAS, etapa) ? etapa : null;
}

export function avancarTutorialInterativo(save, etapa) {
  if (save?.idle?.exp?.tut?.trilha_interativa !== etapa) return false;
  const proxima = { invocacao: 'campanha', campanha: 'pocao', pocao: 'concluido' }[etapa];
  if (!proxima) return false;
  mapaTutoriaisDe(save).trilha_interativa = proxima;
  return true;
}

export function renderTutorialInterativo(save) {
  const etapa = etapaTutorialInterativo(save);
  if (!etapa) return '';
  const { destino, titulo, texto, botao } = ETAPAS[etapa];
  return `<aside class="trilha-interativa" data-trilha-interativa="${etapa}">
    <div><strong>${titulo}</strong><p>${texto}</p></div>
    <button type="button" class="btn-pri" data-desc-ir="${destino}">${botao}</button>
  </aside>`;
}
