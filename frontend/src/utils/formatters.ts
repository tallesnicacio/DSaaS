/**
 * Formata um valor monetário para exibição
 * Lida com números, strings e objetos Decimal do Prisma
 */
export function formatPrice(price: any): string {
  if (price === null || price === undefined) {
    return 'R$ 0,00';
  }

  // Se for um objeto Decimal do Prisma, converter para número
  let numericPrice: number;

  if (typeof price === 'object' && price !== null) {
    // Objeto Decimal do Prisma ou similar
    numericPrice = typeof price.toNumber === 'function' ? price.toNumber() : parseFloat(String(price));
  } else if (typeof price === 'string') {
    numericPrice = parseFloat(price);
  } else {
    numericPrice = price;
  }

  // Verificar se é um número válido
  if (isNaN(numericPrice)) {
    return 'R$ 0,00';
  }

  return numericPrice.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

/**
 * Converte qualquer valor para número
 */
export function toNumber(value: any): number {
  if (value === null || value === undefined) {
    return 0;
  }

  if (typeof value === 'object' && value !== null) {
    return typeof value.toNumber === 'function' ? value.toNumber() : parseFloat(String(value));
  }

  if (typeof value === 'string') {
    return parseFloat(value);
  }

  return value;
}
