// Idioma do jogo. Escolhido pelo jogador (janela do primeiro acesso ou Configurações) ou, até lá, pelo idioma do aparelho.
// Trocar recarrega a página: os textos são escolhidos uma vez, quando o jogo abre.
export type Idioma = 'pt' | 'en' | 'es' | 'fr' | 'de' | 'ru' | 'it' | 'tr';

/** Idiomas na ordem da lista de escolha: nome no próprio idioma, bandeira e formato de números/datas. */
export const IDIOMAS: readonly { id: Idioma; nome: string; bandeira: string; locale: string }[] = [
  { id: 'pt', nome: 'Português (Brasil)', bandeira: '🇧🇷', locale: 'pt-BR' },
  { id: 'en', nome: 'English', bandeira: '🇺🇸', locale: 'en-US' },
  { id: 'es', nome: 'Español', bandeira: '🇪🇸', locale: 'es-ES' },
  { id: 'fr', nome: 'Français', bandeira: '🇫🇷', locale: 'fr-FR' },
  { id: 'de', nome: 'Deutsch', bandeira: '🇩🇪', locale: 'de-DE' },
  { id: 'it', nome: 'Italiano', bandeira: '🇮🇹', locale: 'it-IT' },
  { id: 'ru', nome: 'Русский', bandeira: '🇷🇺', locale: 'ru-RU' },
  { id: 'tr', nome: 'Türkçe', bandeira: '🇹🇷', locale: 'tr-TR' },
];

const CHAVE = 'arena-dos-pactos:idioma';
const valido = (x: unknown): x is Idioma => typeof x === 'string' && IDIOMAS.some(i => i.id === x);

/** Idioma do aparelho (o primeiro da lista do navegador que o jogo tem; senão, inglês). */
export function idiomaDoAparelho(): Idioma {
  if (typeof navigator === 'undefined') return 'pt';
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const l of langs) {
    const k = (l ?? '').toLowerCase().slice(0, 2);
    if (valido(k)) return k;
  }
  return 'en';
}

function salvo(): Idioma | null {
  try { const s = localStorage.getItem(CHAVE); return valido(s) ? s : null; } catch { return null; }
}

function detectar(): Idioma {
  // fora do navegador (testes, simulador): português, o idioma original do jogo
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'pt';
  const s = salvo();
  if (s) return s;
  const pedido = new URLSearchParams(location.search).get('lang');
  if (valido(pedido)) return pedido;
  return idiomaDoAparelho();
}

export const IDIOMA: Idioma = detectar();
export const EN = IDIOMA === 'en';
/** Formato de números e datas do idioma escolhido. */
export const LOCALE = IDIOMAS.find(i => i.id === IDIOMA)?.locale ?? 'en-US';

/** O jogador já escolheu um idioma (a janela do primeiro acesso não aparece mais). */
export function idiomaEscolhido(): boolean {
  if (typeof window === 'undefined') return true;
  return salvo() !== null || new URLSearchParams(location.search).has('lang');
}

/** Guarda a escolha; se for outro idioma, recarrega o jogo nele. */
export function trocarIdioma(l: Idioma): void {
  try { localStorage.setItem(CHAVE, l); } catch { /* sem armazenamento */ }
  if (l !== IDIOMA) location.reload();
}

export const ehIdioma = valido;
