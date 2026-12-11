import { ovoChocaNaHora, tierDoOvo } from './regiao1-incubadora-regras.js';

// O atalho opera sobre a seleção, mesmo se outros ovos chegarem ou mudarem de posição.
export function acaoOvoSelecionadoMochila(ovo, vagasLivres) {
  if (!ovo) return {
    rotulo: 'Incubar ovo selecionado',
    descricao: 'Selecione um ovo na lista.',
    habilitado: false,
  };
  if (ovoChocaNaHora(ovo)) return {
    rotulo: 'Chocar ovo selecionado agora',
    descricao: 'O ovo selecionado choca na hora e não ocupa vaga na Incubadora.',
    habilitado: true,
  };
  const habilitado = Number(vagasLivres) > 0;
  return {
    rotulo: 'Incubar ovo selecionado',
    descricao: habilitado
      ? 'Coloca o ovo selecionado na Incubadora.'
      : 'Incubadora cheia. Aguarde uma vaga ou selecione um ovo que choca na hora.',
    habilitado,
  };
}

export function indiceOvoSelecionadoMochila(ovos, ovoSelecionado) {
  return ovoSelecionado && Array.isArray(ovos) ? ovos.indexOf(ovoSelecionado) : -1;
}

// A eclosão na Mochila não é necessariamente uma recompensa de Passe.
export function contextoRevelacaoOvoMochila(ovo) {
  const origem = String(ovo.origem || '');
  const premium = origem.startsWith('passe-premium-');
  const passe = origem.startsWith('passe-');
  const nivel = passe ? (premium && ovo.subtipo === 'ovoT5Permanente' ? 50 : 100) : 1;
  const titulo = passe ? `Passe${premium ? ' Premium' : ''} · Nível ${nivel}` : 'Chocagem de ovo';
  return {
    titulo, nivel, edicao: !ovo.tema || ovo.tema === 'permanente' ? 'padrao' : ovo.tema,
    ovo: { ...ovo, nome: ovo.nome || (ovo.especie ? `Ovo de ${ovo.especie}` : 'Ovo Onírico'), tier: tierDoOvo(ovo) },
  };
}
