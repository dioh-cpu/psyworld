import { ESPECIES } from '../species.js';
import { criarUnidade } from './regiao1-estrategia-regras.js';
import { classeDaEspecie, velocidadeFichaOnirico } from './regiao1-progressao.js';
import { CHEFES_REVANCHE_CATALOGO, REVANCHE_CFG } from './regiao1-revanche-regras.js';
import { LINHAGENS_HW } from './regiao1-halloween-dados.js';

const chefesPorNome = new Map(Object.values(CHEFES_REVANCHE_CATALOGO).map(c => [c.especieRecrutavel, c]));
const tiersDoHalloween = new Map(LINHAGENS_HW.map(c => [c.especie, c.tier]));
const confirmarTier = (valor) => {
  if (typeof valor !== 'number' && typeof valor !== 'string') return null;
  const n = Number(valor);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
};

// Referência do motor da Mini normal no Nv.1, 1★. Nenhum bônus de conta ou equipamento.
// tierOrigem deve vir de uma cópia/obtenção identificada, não ser deduzido da forma.
// Sem tier confirmado, usa a referência sem bônus de tier e devolve tier:null.
export function atributosBaseCodex(entrada) {
  const especie = entrada?.nome;
  if (typeof especie !== 'string') return null;
  const chefe = chefesPorNome.get(especie);
  if (!Object.hasOwn(ESPECIES, especie) && !chefe) return null;
  const tier = confirmarTier(entrada.tierOrigem)
    ?? tiersDoHalloween.get(especie)
    ?? (chefe ? REVANCHE_CFG.tierChefeRecrutado : null);
  const nivel = 1;
  const classe = classeDaEspecie(especie);
  const u = criarUnidade({
    id: 'codex', especie, nivel, lado: 'a', classe, baseClasseMini: true, estrelas: 1,
    tier: tier ?? undefined,
    ...(chefe ? { elemento: chefe.elemento, formaFase: 1, chefeRecrutado: true } : {}),
  });
  return {
    hp: u.hpMax, ataque: u.atk, defesa: u.def,
    velocidade: velocidadeFichaOnirico(classe, nivel), nivel, tier,
  };
}
