import { ESPECIES } from '../species.js';
import { criarUnidade } from './regiao1-estrategia-regras.js';
import { classeDaEspecie, formaEfetiva } from './regiao1-progressao.js';
import { CHEFES_REVANCHE_CATALOGO, REVANCHE_CFG } from './regiao1-revanche-regras.js';
import { dinossauroDoPasse } from './regiao1-dinossauros-dados.js';
import { LINHAGENS_HW } from './regiao1-halloween-dados.js';

const chefesPorNome = new Map(Object.values(CHEFES_REVANCHE_CATALOGO).map(c => [c.especieRecrutavel, c]));
const tiersDoHalloween = new Map(LINHAGENS_HW.map(c => [c.especie, c.tier]));
export const confirmarTierCodex = (valor) => {
  if (typeof valor !== 'number' && typeof valor !== 'string') return null;
  const n = Number(valor);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
};

// Referência do motor da Mini normal no Nv.1, 1★. Nenhum bônus de conta ou equipamento.
// tierOrigem deve vir de uma cópia/obtenção identificada, não ser deduzido da forma.
// Sem tier confirmado a referência é T1 real; tier:null mantém o rótulo explícito de referência.
export function atributosBaseCodex(entrada, indiceForma = null) {
  const especie = entrada?.nome;
  if (typeof especie !== 'string') return null;
  const chefe = chefesPorNome.get(especie);
  const dino = dinossauroDoPasse(especie);
  if (!Object.hasOwn(ESPECIES, especie) && !chefe && !dino) return null;
  const tier = confirmarTierCodex(entrada.tierOrigem)
    ?? tiersDoHalloween.get(especie)
    ?? (chefe ? REVANCHE_CFG.tierChefeRecrutado : dino?.tierBase ?? null);
  const nivel = 1;
  const classe = classeDaEspecie(especie);
  const formaFase = Number.isInteger(indiceForma) && indiceForma >= 0 && indiceForma <= 2
    ? indiceForma + 1 : chefe ? 1 : formaEfetiva(especie, entrada.formaOrigem);
  const u = criarUnidade({
    id: 'codex', especie, nivel, lado: 'a', classe, baseClasseMini: true, curvaNivelMiniPiloto: true, estrelas: 1,
    tier: tier ?? 1, formaFase,
    ...(chefe ? { elemento: chefe.elemento, chefeRecrutado: true } : {}),
  });
  return {
    hp: u.hpMax, ataque: u.atk, defesa: u.def,
    velocidade: Math.round(u.velocidadeNivel), nivel, tier,
  };
}
