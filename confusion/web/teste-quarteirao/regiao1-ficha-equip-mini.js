// Prévia de leitura: usa a preparação e o motor da Campanha Mini normal.
// Não cobre buffs durante a luta, efeitos especiais do equipamento ou VEL.
import { bonusAtributosDomadorMini, criarUnidade, statsDoNivel } from './regiao1-estrategia-regras.js';
import { bonusCombateIndividuo } from './regiao1-progressao.js';
import { perfilCombateEquipamento } from './regiao1-reliquias-regras.js';

export function previaEquipamentoMini(save, membro) {
  const uid = membro?.uid;
  if (!uid || !save?.idle) return null;
  const { reliquias, armasUnicas } = save.idle;
  const equipadas = new Set(Object.values(reliquias?.equipadas?.[uid] || {}).filter(Boolean));
  if (!equipadas.size && !armasUnicas?.equipadas?.[uid]) return null;
  // A normalização de relíquias pode escrever nos objetos das peças legadas.
  // A prévia só precisa ler as peças equipadas pelo Onírico selecionado.
  const bolsa = (Array.isArray(reliquias?.bolsa) ? reliquias.bolsa : []).filter(item => equipadas.has(item?.id));
  const copia = { idle: { ...save.idle, reliquias: { ...reliquias, bolsa: structuredClone(bolsa) }, armasUnicas: { ...armasUnicas } } };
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
