import { ovoChocaNaHora } from './regiao1-incubadora-regras.js';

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
