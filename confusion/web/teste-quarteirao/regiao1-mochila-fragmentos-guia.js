import { NOME_ELEMENTO } from '../core.js';
import { ESSENCIAS_PARES, FRAGMENTOS_SONHO_CFG, ONDE_CONSEGUIR_FRAGMENTOS, parEssenciaDoElemento } from './regiao1-regras-sonho.js';

export function guiaFragmentoMochila(elemento) {
  const cfg = FRAGMENTOS_SONHO_CFG;
  const essencia = ESSENCIAS_PARES[parEssenciaDoElemento(elemento)].nome;
  const custos = [[2,cfg.custoBaseParaSegunda],[3,cfg.custoSegundaParaTerceira]].map(([fase,fragmentos]) => {
    const tamanhos = [['menor','Menores'],['media','Médias'],['maior','Maiores']];
    const qtd = cfg.essenciasPorFase[fase];
    const valores = tamanhos.filter(([tamanho]) => qtd[tamanho] > 0)
      .map(([tamanho,rotulo]) => `${qtd[tamanho]} ${rotulo}`).join(' + ');
    return `${fase}ª forma: Nv. ${cfg.nivelPorFase[fase]}, ${fragmentos} fragmentos e ${essencia} (${valores}).`;
  });
  const fontes = ONDE_CONSEGUIR_FRAGMENTOS[elemento]?.fontes || [];
  const onde = fontes.length ? ` Onde conseguir: ${fontes.map(f => `${f.modo} (${f.local})`).join(' · ')}.` : '';
  return `Evolui Oníricos elegíveis de ${NOME_ELEMENTO[elemento] || elemento} na Ficha. ${custos.join(' ')}${onde}`;
}
