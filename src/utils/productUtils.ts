import { Product } from '../data/initialProducts.ts';

/**
 * Extracts the product model (AT, XT, XT2, RT, RT+, MT, GTS, etc.)
 * based on the code or description.
 */
export function extractModelo(codigo: string, descricao: string): string {
  const upper = `${codigo} ${descricao}`.toUpperCase();
  if (upper.includes('XT2')) return 'XT2';
  if (upper.includes('RT+')) return 'RT+';
  if (upper.includes('XT')) return 'XT';
  if (upper.includes('AT')) return 'AT';
  if (upper.includes('RT')) return 'RT';
  if (upper.includes('MT')) return 'MT';
  if (upper.includes('GTS')) return 'GTS';
  return 'Outros';
}

/**
 * Extracts the tire Rim (Aro) size (e.g. R15, R16, R17, etc.)
 */
export function extractAro(codigo: string): string {
  const match = codigo.match(/R(\d+)/i);
  return match ? `R${match[1]}` : 'Outros';
}

/**
 * Extracts the tire measurement dimensional part before the Rim (e.g. 265/70, 35X12.50)
 */
export function extractMedida(codigo: string): string {
  const parts = codigo.split(/R/i);
  if (parts.length > 0) {
    return parts[0].trim();
  }
  return codigo;
}

/**
 * Formats a number as BRL currency (R$)
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
}
