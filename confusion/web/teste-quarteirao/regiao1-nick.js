export const LIMITE_NICK_REGIAO1 = 24;

// Um nick vazio aceita o nome padrão do jogo. Null indica entrada inválida.
export function validarNickRegiao1(valor) {
  if (typeof valor !== 'string' || !/^[\p{L}\p{M}\p{N} ._'’\-]*$/u.test(valor)) return null;
  const nome = valor.normalize('NFC').trim().replace(/ +/g, ' ');
  if ([...nome].length > LIMITE_NICK_REGIAO1 || (nome && !/[\p{L}\p{N}]/u.test(nome))) return null;
  return nome;
}
