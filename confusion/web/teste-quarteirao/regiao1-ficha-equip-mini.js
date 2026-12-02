// Prévia de leitura: usa a preparação e o motor da Campanha Mini normal.
// Não cobre buffs durante a luta, efeitos especiais do equipamento ou VEL.
import { bonusAtributosDomadorMini, criarUnidade, statsDoNivel } from './regiao1-estrategia-regras.js';
import { bonusCombateIndividuo } from './regiao1-progressao.js';
import { perfilCombateEquipamento } from './regiao1-reliquias-regras.js';

export function previaEquipamentoMini(save, membro) {
  const uid = membro?.uid;
  if (!uid || !save?.idle) return null;
  const { reliquias, armasUnicas } = save.idle;
  if (!Object.values(reliquias?.equipadas?.[uid] || {}).some(Boolean) && !armasUnicas?.equipadas?.[uid]) return null;
  // Os getters de equipamento normalizam os contêineres. Não fazer isso no save
  // quando a pessoa só abre a ficha; o cálculo lê os itens internos sem gravá-los.
  const copia = { idle: { ...save.idle, reliquias: { ...reliquias }, armasUnicas: { ...armasUnicas } } };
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
