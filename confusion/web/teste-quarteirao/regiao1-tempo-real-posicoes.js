// Posições fixas do campo de batalha em tempo real (regra pura, sem renderização).
// Fonte da decisão: docs/design-tempo-real.md, bloco "Decisões fechadas (30/11)".
//
// Regras:
// - O líder (Domador) é a âncora. Ele se move durante a luta, com ou sem montaria.
// - Os 4 Oníricos aliados se movem ao mesmo tempo, cada um no seu slot de formação.
//   Os slots são RELATIVOS ao líder: quando o líder anda, o bloco inteiro acompanha.
// - Os inimigos têm slots próprios, fixos e numerados, sem embaralhamento.
// - A posição nunca é sorteada: o slot de um membro não muda durante a luta.

export const CAMPO = {
  largura: 100,   // unidades de mundo do campo (0..100 no eixo x)
  altura: 100,    // 0..100 no eixo z
};

// Distância lateral entre os membros da formação aliada.
export const ESPACAMENTO_ALIADO = 6;
// Distância à frente do líder: negativa fica atrás dele (formação em V invertido).
export const AVANCO_FORMACAO = 4;

// Slots dos aliados, em offsets relativos ao líder.
// Ordem fixa: 0 = vanguarda (centro), 1 = esquerda, 2 = direita, 3 = retaguarda.
export const SLOTS_ALIADOS = [
  { indice: 0, rotulo: 'vanguarda', dx: 0, dz: -AVANCO_FORMACAO },
  { indice: 1, rotulo: 'esquerda', dx: -ESPACAMENTO_ALIADO, dz: 0 },
  { indice: 2, rotulo: 'direita', dx: ESPACAMENTO_ALIADO, dz: 0 },
  { indice: 3, rotulo: 'retaguarda', dx: 0, dz: AVANCO_FORMACAO },
];

// Slots dos inimigos: até 6 (4 em campo + 2 de reserva, como no motor por turnos).
// Os de reserva ficam numa linha atrás, para não ocuparem a posição de um de campo.
// PENDENCIA: os slots de campo ficam separados por EXATAMENTE ESPACAMENTO_ALIADO,
// e o teste exige distancia estritamente maior. Ver o PR.
export const SLOTS_INIMIGOS = Array.from({ length: 6 }, (_, i) => {
  const emCampo = i < 4;
  const fileira = emCampo ? i : i - 4;
  return {
    indice: i,
    linha: emCampo ? 'campo' : 'reserva',
    dx: (fileira - 1.5) * ESPACAMENTO_ALIADO,
    dz: emCampo ? -(CAMPO.altura / 3) : -(CAMPO.altura / 3) - ESPACAMENTO_ALIADO,
  };
});

export const MAX_ALIADOS_CAMPO = SLOTS_ALIADOS.length;
export const MAX_INIMIGOS_CAMPO = SLOTS_INIMIGOS.length;
