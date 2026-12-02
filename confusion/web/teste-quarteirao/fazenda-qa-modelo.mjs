// Números de fixture para demonstrar a interface, não regras do jogo.
export const POSTOS_QA = Object.freeze({
  fornalha: { nome:'Fornalha', elemento:'Fogo', chave:'fogo', material:'Carvão de teste' },
  madeireira: { nome:'Madeireira', elemento:'Planta', chave:'planta', material:'Tábua de teste' },
  mina: { nome:'Mina', elemento:'Terra', chave:'terra', material:'Minério de teste' },
});
export const CICLO_QA_MS = 8000;
export const ELENCO_QA = Object.freeze([
  { uid:'b1', especie:'Brasinha', forma:1, tier:2, elemento:'fogo' },
  { uid:'i1', especie:'Ignavor', forma:2, tier:4, elemento:'fogo' },
  { uid:'s1', especie:'Sementil', forma:1, tier:2, elemento:'planta' },
  { uid:'f1', especie:'Florivel', forma:3, tier:5, elemento:'planta' },
  { uid:'c1', especie:'Calquelon', forma:2, tier:3, elemento:'terra' },
  { uid:'c2', especie:'Calquelon', forma:2, tier:4, elemento:'terra' },
]);

export function novaFazendaQA({ maxVagas = 5, elenco = ELENCO_QA } = {}) {
  if (!Number.isInteger(maxVagas) || maxVagas < 1) throw new RangeError('Vagas inválidas para o sandbox');
  return { maxVagas, elenco, postos:Object.fromEntries(Object.keys(POSTOS_QA).map(k=>[k,[]])),
    mochila:Object.fromEntries(Object.keys(POSTOS_QA).map(k=>[k,0])), ciclos:0 };
}

export const vagasOcupadas = (s) => Object.values(s.postos).flat();
export function designarQA(s, posto, uid) {
  if (!Object.hasOwn(POSTOS_QA, posto)) return 'Posto inexistente.';
  const unidade = s.elenco.find(x=>x.uid===uid);
  if (!unidade || unidade.elemento!==POSTOS_QA[posto].chave) return 'Esse Onírico não é compatível com o posto.';
  if (vagasOcupadas(s).includes(uid)) return 'Este Onírico já tem um posto.';
  if (vagasOcupadas(s).length>=s.maxVagas) return 'Todas as vagas da Fazenda estão ocupadas.';
  s.postos[posto].push(uid);
  return null;
}
export function retirarQA(s, posto, uid) {
  if (!Object.hasOwn(POSTOS_QA, posto)) return false;
  const pos = s.postos[posto].indexOf(uid);
  if (pos<0) return false;
  s.postos[posto].splice(pos,1);
  return true;
}
export function rendimentoQA(s, posto) {
  // Cada posto tem base 1 e cada trabalhador contribui com +1 por presença e +tier.
  return 1+s.postos[posto].reduce((soma,uid)=>soma+1+s.elenco.find(x=>x.uid===uid).tier,0);
}
export function produzirQA(s) {
  for (const posto of Object.keys(POSTOS_QA)) s.mochila[posto]+=rendimentoQA(s,posto);
  s.ciclos++;
}


// Ambiente público exato, ou servidor local para QA. O parâmetro é obrigatório nos dois.
export function pilotoDisponivelQA(url) {
  if (url.searchParams.getAll('piloto').length !== 1 || url.searchParams.get('piloto') !== '1') return false;
  const local = ['localhost','127.0.0.1','[::1]'].includes(url.hostname)
    && ['http:','https:'].includes(url.protocol)
    && url.pathname === '/confusion/web/teste-quarteirao/fazenda-qa.html';
  const lab = url.origin === 'https://dioh-cpu.github.io'
    && url.pathname === '/psyworld/confusion/web/teste-quarteirao/fazenda-qa.html';
  return local || lab;
}
