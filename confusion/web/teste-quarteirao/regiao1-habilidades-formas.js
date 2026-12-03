// Ganhos por evolução da habilidade do aliado. Forma é independente de nível,
// tier e estrelas e a base canônica permanece intocada para a IA inimiga.
const FATORES_POR_FORMA = {
  guerreiro: { dano: .06, cura: .03, escudo: .04, util: .04 },
  mago:      { dano: .06, cura: .04, escudo: .04, util: .06 },
  assassino: { dano: .07, cura: .03, escudo: .03, util: .05 },
  tanque:    { dano: .03, cura: .04, escudo: .08, util: .07 },
  suporte:   { dano: .03, cura: .08, escudo: .06, util: .08 },
};
const CADEIA_COM_POTENCIA = new Set(['ataque_alto','defesa_alta','regeneracao']);
const CHANCES_AJUSTAVEIS = new Set([
  'sangramento','queimadura','veneno','atordoamento','congelamento','sono',
  'silencio','ataque_baixo','defesa_baixa',
]);
const arredondar = (v) => Math.round(v * 1e4) / 1e4;

export function melhorarKitPelaForma(kit, { forma, classe } = {}) {
  const etapas = Number(forma) === 3 ? 2 : Number(forma) === 2 ? 1 : 0;
  if (!etapas) return kit;
  const fatores = Object.hasOwn(FATORES_POR_FORMA, classe) ? FATORES_POR_FORMA[classe] : FATORES_POR_FORMA.guerreiro;
  const ganho = (campo) => 1 + etapas * fatores[campo];
  const ampliar = (original, campo) => arredondar(original * ganho(campo));
  const efeito = (e) => {
    if (CADEIA_COM_POTENCIA.has(e.id) && !e.chanceFixa) {
      return { ...e, fatorForma: ampliar(e.fatorForma ?? 1, 'util') };
    }
    if (CHANCES_AJUSTAVEIS.has(e.id) && !e.chanceFixa && Number.isFinite(e.chance) && e.chance > 0 && e.chance < .85) {
      return { ...e, chance: Math.min(.85, ampliar(e.chance, 'util')) };
    }
    return e;
  };
  return kit.map((h) => {
    // A quarta Suprema e fórmulas explícitas de VFX/controle fixo preservam
    // seu contrato: sem mudanças de ID, nome, alvo, recarga ou duração.
    if (h.supremaMini) return h;
    const novo = { ...h };
    if ((h.tipo === 'cura' || h.tipo === 'dano') && h.mult > 0) novo.mult = ampliar(h.mult, h.tipo);
    if (h.cura > 0) novo.cura = ampliar(h.cura, 'cura');
    if (h.escudo > 0) novo.escudo = ampliar(h.escudo, 'escudo');
    if (h.efeitos?.length) novo.efeitos = h.efeitos.map(efeito);
    if (h.efeitosSi?.length) novo.efeitosSi = h.efeitosSi.map(efeito);
    return novo;
  });
}

// Um único golpe genérico cede lugar a uma técnica de classe na evolução.
// Os IDs novos impedem que um VFX/ícone de ataque seja emprestado à técnica.
const TECNICAS_FORMAS = new Map([
  ['Fanalino', { base:'ferrao_duplo_de_fanalino', classe:'suporte', id:'orvalho_da_lanterna', nome:'Orvalho da Lanterna' }],
  ['Lavândria', { base:'ferrao_duplo_de_lavandria', classe:'suporte', id:'polen_de_lavanda', nome:'Pólen de Lavanda' }],
  ['Ventassol', { base:'rasante_duplo_de_ventassol', classe:'suporte', id:'brisa_do_sol', nome:'Brisa do Sol' }],
  ['Cervomusgo', { base:'espinho_duplo_de_cervomusgo', classe:'tanque', id:'manto_de_liquen', nome:'Manto de Líquen' }],
  ['Tatuveludo', { base:'pisada_duplo_de_tatuveludo', classe:'tanque', id:'casco_de_argila', nome:'Casco de Argila' }],
  ['Calquélon', { base:'cascalho_duplo_de_calquelon', classe:'tanque', id:'carapaca_calcaria', nome:'Carapaça Calcária' }],
  ['Colmeiro', { base:'ferrao_duplo_de_colmeiro', classe:'tanque', id:'barreira_de_favos', nome:'Barreira de Favos' }],
  ['Bronzelo', { base:'lamina_duplo_de_bronzelo', classe:'tanque', id:'baluarte_de_bronze', nome:'Baluarte de Bronze' }],
]);

export function resolverTecnicaEvoluida(kit, { especie, classe, forma, tier, elemento } = {}) {
  if (![2,3].includes(Number(forma)) || !(tier >= 1 && tier <= 4)) return kit;
  const def = TECNICAS_FORMAS.get(especie);
  const tecnicaBase = kit[1];
  if (!def || classe !== def.classe || tecnicaBase?.id !== def.base || tecnicaBase.tipo !== 'dano') return kit;
  const comum = { id: def.id, nome: def.nome, elemento, efeitos: [], cd: tecnicaBase.cd };
  const tecnica = def.classe === 'suporte'
    ? { ...comum, tipo:'cura', alvo:'aliado', mult:.14, icone:'💚' }
    : { ...comum, tipo:'apoio', alvo:'aliados', escudo:.10, escudoTurnos:2, icone:'🛡️' };
  return kit.map((h,i) => i === 1 ? tecnica : h);
}
