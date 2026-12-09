// Prévia de leitura: usa a preparação e o motor da Campanha Mini normal.
// Não cobre buffs durante a luta, efeitos especiais do equipamento ou VEL.
import { bonusAtributosDomadorMini, criarUnidade, statsDoNivel } from './regiao1-estrategia-regras.js';
import { bonusCombateIndividuo } from './regiao1-progressao.js';
import { perfilCombateEquipamento } from './regiao1-reliquias-regras.js';

// A normalização pode escrever nos itens legados. As leituras da ficha usam
// cópias apenas das peças relevantes, sem reformatar a Bolsa da conta.
export function estadoEquipamentoParaPrevia(save, uid) {
  const { reliquias, armasUnicas } = save?.idle || {};
  const equipadas = new Set(Object.values(reliquias?.equipadas?.[uid] || {}).filter(Boolean));
  const bolsa = (Array.isArray(reliquias?.bolsa) ? reliquias.bolsa : []).filter(item => equipadas.has(item?.id));
  return { idle: { ...save?.idle, reliquias: { ...reliquias, bolsa: structuredClone(bolsa) }, armasUnicas: { ...armasUnicas } } };
}

export function previaEquipamentoMini(save, membro) {
  const uid = membro?.uid;
  if (!uid || !save?.idle) return null;
  const { reliquias, armasUnicas } = save.idle;
  if (!Object.values(reliquias?.equipadas?.[uid] || {}).some(Boolean) && !armasUnicas?.equipadas?.[uid]) return null;
  const copia = estadoEquipamentoParaPrevia(save, uid);
  const { especie, nivel = 1 } = membro;
  // A Mini passa o nível sem papel extra ao perfil de equipamento.
  const equip = perfilCombateEquipamento(copia, uid, statsDoNivel(nivel || 1));
  const dados = { id: uid, especie, nivel: nivel || 1, lado: 'a', curvaNivelMiniPiloto: true, baseClasseMini: true, atributosDomadorMini: bonusAtributosDomadorMini(save), bonus: bonusCombateIndividuo(membro) };
  const normal = criarUnidade(dados);
  const equipado = criarUnidade({ ...dados, equip });
  return {
    hp: { total: equipado.hpMax, delta: equipado.hpMax - normal.hpMax },
    atk: { total: equipado.atk, delta: equipado.atk - normal.atk },
    def: { total: equipado.def, delta: equipado.def - normal.def },
  };
}
