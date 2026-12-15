import { ehShiny } from './regiao1-mutacao-regras.js';
import { pontuarOniricoParaFase } from './regiao1-exp-regras.js';
import { condizComElemento } from './regiao1-icone-elemento.js';

export const LIMITE_PRESETS = 8;
const NOME_MAX = 28;
const VAGAS = 4;
const normalizarNome = (nome) => nome.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR');
const nomeValido = (nome) => typeof nome === 'string' && nome.trim().length > 0 && nome.trim().length <= NOME_MAX;
const uidsPossuidos = (idle) => new Set((Array.isArray(idle?.equipe) ? idle.equipe : []).map((m) => m?.uid).filter((uid) => typeof uid === 'string' && uid));
function validarVagas(formacao, possui) {
  const usados = new Set();
  return Array.from({ length: VAGAS }, (_, i) => {
    const uid = Array.isArray(formacao) ? formacao[i] : null;
    if (!possui.has(uid) || usados.has(uid)) return null;
    usados.add(uid);
    return uid;
  });
}
// Lê só presets válidos; uma vaga perdida mantém a posição e não elimina outros membros.
export function presetsFormacao(idle) {
  const salvos = Array.isArray(idle?.formacoesSalvas) ? idle.formacoesSalvas : [];
  const possui = uidsPossuidos(idle);
  const nomes = new Set();
  return salvos.flatMap((p) => {
    if (!nomeValido(p?.nome) || !Array.isArray(p.vagas)) return [];
    const nome = p.nome.trim();
    const chave = normalizarNome(nome);
    if (nomes.has(chave)) return [];
    nomes.add(chave);
    return [{ nome, vagas: validarVagas(p.vagas, possui) }];
  }).slice(0, LIMITE_PRESETS);
}
export function criarPresetFormacao(idle, texto) {
  if (!nomeValido(texto)) return { ok: false, motivo: 'Dê um nome ao time (até 28 caracteres).' };
  const nome = texto.trim(), presets = presetsFormacao(idle);
  if (presets.some((p) => normalizarNome(p.nome) === normalizarNome(nome))) return { ok: false, motivo: 'Já existe um time com esse nome. Escolha outro nome.' };
  if (presets.length >= LIMITE_PRESETS) return { ok: false, motivo: 'Limite de oito times. Exclua um time salvo para abrir espaço.' };
  const vagas = validarVagas(idle.formacao, uidsPossuidos(idle));
  if (!vagas.some(Boolean)) return { ok: false, motivo: 'Escale ao menos um Onírico antes de salvar.' };
  idle.formacoesSalvas = [...presets, { nome, vagas }];
  return { ok: true, nome };
}
export function aplicarPresetFormacao(idle, nome) {
  const salvo = presetsFormacao(idle).find((p) => p.nome === nome);
  if (!salvo) return { ok: false, motivo: 'Time salvo não encontrado.' };
  if (!salvo.vagas.some(Boolean)) return { ok: false, motivo: 'Nenhum Onírico desse time está mais disponível.' };
  idle.formacao = [...salvo.vagas];
  return { ok: true, nome: salvo.nome, ocupadas: salvo.vagas.filter(Boolean).length };
}
export function excluirPresetFormacao(idle, nome) {
  const salvos = presetsFormacao(idle);
  const novos = salvos.filter((p) => p.nome !== nome);
  if (novos.length === salvos.length) return { ok: false, motivo: 'Time salvo não encontrado.' };
  idle.formacoesSalvas = novos;
  return { ok: true, nome };
}
export function autoFormarEquipe(idle, requisitos = [], lerAtributos) {
  const vistos = new Set();
  const candidatos = (idle.equipe || []).flatMap((m, indice) => {
    if (!m?.uid || vistos.has(m.uid)) return [];
    vistos.add(m.uid);
    const base = pontuarOniricoParaFase(m);
    const a = lerAtributos?.(m);
    // Estimativa transparente, não altera estatísticas nem regras da batalha.
    const score = a ? a.hp / 8 + a.ataque * 2 + a.defesa + a.velocidade / 2 : base.score;
    return [{ ...base, uid: m.uid, indice, brilhante: ehShiny(m), elemento: a?.elemento ?? base.elemento, elementoSecundario: a?.elementoSecundario ?? m.elementoSecundario ?? base.elementoSecundario, score: Number.isFinite(score) ? score : base.score }];
  }).sort((a, b) => Number(b.brilhante) - Number(a.brilhante) || b.score - a.score || b.nivel - a.nivel || b.tier - a.tier || b.estrelas - a.estrelas || a.indice - b.indice);
  if (!candidatos.length) return { ok: false, motivo: 'Nenhum Onírico disponível.' };
  const quotas = new Map();
  for (const { elemento, quantidade } of requisitos) {
    if (!elemento || !quantidade) continue;
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > VAGAS) return { ok: false, motivo: 'Quantidade de Oníricos inválida.' };
    quotas.set(elemento, (quotas.get(elemento) || 0) + quantidade);
  }
  const soma = [...quotas.values()].reduce((n, q) => n + q, 0);
  if (soma > VAGAS) return { ok: false, motivo: 'A formação tem só quatro vagas. Diminua as quantidades.' };
  const escolhidos = new Set();
  // N129 — a cota conta o elemento secundário (mesmo critério do filtro da
  // coleção, condizComElemento), sem reusar unidade já escolhida p/ outra cota.
  // Cotas mais escassas primeiro: senão a cota comum consome o único dual que
  // atendia a cota rara (ex.: água pega o água+dragão e dragão fica sem ninguém).
  const pendentes = [...quotas].map(([elemento, quantidade]) => ({ elemento, quantidade }));
  const ordemQuotas = pendentes.map((p) => p.elemento);
  const escolhidosPorQuota = new Map();
  while (pendentes.length) {
    let melhor = null;
    for (const p of pendentes) {
      p.disponiveis = candidatos.filter((c) => !escolhidos.has(c.uid) && condizComElemento(c.elemento, c.elementoSecundario, p.elemento));
      if (!melhor || p.disponiveis.length < melhor.disponiveis.length) melhor = p;
    }
    if (melhor.disponiveis.length < melhor.quantidade) return { ok: false, falta: { elemento: melhor.elemento, quantidade: melhor.quantidade, disponiveis: melhor.disponiveis.length } };
    const picks = melhor.disponiveis.slice(0, melhor.quantidade).map((c) => c.uid);
    escolhidosPorQuota.set(melhor.elemento, picks);
    for (const uid of picks) escolhidos.add(uid);
    pendentes.splice(pendentes.indexOf(melhor), 1);
  }
  for (const { uid } of candidatos) {
    if (escolhidos.size >= VAGAS) break;
    escolhidos.add(uid);
  }
  // A ordem das vagas é a das cotas pedidas e depois a prioridade dos
  // candidatos no preenchimento — não a ordem interna de atendimento das
  // cotas (mais escassa primeiro, só para não consumir o dual da cota rara).
  const arr = [
    ...ordemQuotas.flatMap((elemento) => escolhidosPorQuota.get(elemento) || []),
    ...candidatos.filter((c) => escolhidos.has(c.uid) && ![...escolhidosPorQuota.values()].flat().includes(c.uid)).map((c) => c.uid),
  ];
  idle.formacao = Array.from({ length: VAGAS }, (_, i) => arr[i] ?? null);
  return { ok: true, ocupadas: arr.length };
}
