const PREFIXO = 'cw_auto_habilidades_v1:';
const LIMITE = 64;

export const chaveAutoHabilidades = (contaUid, oniricoUid) =>
  oniricoUid == null ? null : PREFIXO + JSON.stringify([contaUid ?? null, oniricoUid]);

const idHab = (h) => String(h?.id || h?.nome || '');
export const permiteHabilidadeAuto = (u, h) => !u?.autoHabilidadesBloqueadas?.has(idHab(h));

export function lerAutoHabilidades(armazenamento, chave) {
  if (!chave) return new Set();
  try {
    const dados = JSON.parse(armazenamento?.getItem(chave) || '[]');
    return new Set(Array.isArray(dados) ? dados.slice(0, LIMITE).filter(x => typeof x === 'string' && x.length <= 150) : []);
  } catch { return new Set(); }
}

export function alternarHabilidadeAuto(u, h, armazenamento) {
  const id = idHab(h);
  if (u?.lado !== 'a' || !id || !u.kit.includes(h)) return false;
  const bloqueadas = u.autoHabilidadesBloqueadas ||= new Set();
  if (!bloqueadas.delete(id)) bloqueadas.add(id);
  if (u.chaveAutoHabilidades) {
    try { armazenamento?.setItem(u.chaveAutoHabilidades, JSON.stringify([...bloqueadas].slice(-LIMITE))); } catch {}
  }
  return !bloqueadas.has(id);
}
