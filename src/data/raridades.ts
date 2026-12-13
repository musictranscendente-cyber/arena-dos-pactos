import type { Raridade } from './schema';
import { IDIOMA } from './idioma';
import { RARIDADES_I18N } from './extras';

const nome = (r: Raridade, pt: string) => (IDIOMA === 'pt' ? pt : RARIDADES_I18N[IDIOMA][r]);

export const RARITY: Record<Raridade, { n: string; col: string }> = {
  c: { n: nome('c', 'Comum'), col: '#9aa6bd' },
  r: { n: nome('r', 'Rara'), col: '#4f9be8' },
  e: { n: nome('e', 'Épica'), col: '#a86be0' },
  l: { n: nome('l', 'Lendária'), col: '#e0aa45' },
};
/** Raridade em minúsculas, para o meio de frases ("uma carta rara"). */
export const rarMinusc = (r: Raridade): string => RARITY[r].n.toLocaleLowerCase();
