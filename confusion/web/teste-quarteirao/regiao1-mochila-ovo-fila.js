import { ovoChocaNaHora, tierDoOvo } from './regiao1-incubadora-regras.js';

// A descrição do atalho segue o ovo que ele realmente vai processar.
export function acaoProximoOvoMochila(ovo, vagasLivres) {
  if (!ovo) return null;
  if (ovoChocaNaHora(ovo)) return {
    rotulo: 'Chocar próximo agora',
    descricao: 'O primeiro ovo choca na hora e não ocupa vaga na Incubadora.',
    habilitado: true,
  };
  const habilitado = Number(vagasLivres) > 0;
  return {
    rotulo: 'Incubar próximo',
    descricao: habilitado
      ? 'Coloca o primeiro ovo na Incubadora. Para chocar um ovo de banner ou evento na hora, selecione-o na lista.'
      : 'Incubadora cheia. Aguarde liberar uma vaga ou selecione um ovo de banner ou evento para chocar na hora.',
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
