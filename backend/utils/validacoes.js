// Funcoes compartilhadas para validar IDs e quantidades.
export const isPositiveInteger = (valor) => {
  const num = Number(valor);
  return Number.isSafeInteger(num) && num > 0;
};

export const isValidId = (id) => {
  const num = Number(id);
  return Number.isSafeInteger(num) && num > 0;
};