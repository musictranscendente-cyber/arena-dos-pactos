// Código de convite que veio junto com a instalação (link da Play Store com "referrer=convite=XXXXXX"):
// o app lê uma vez, na primeira abertura, e guarda até o jogador entrar com a conta para usar sozinho.
import { Capacitor } from '@capacitor/core';

const CHAVE = 'arena-dos-pactos:convite-pendente';
const LIDO = 'arena-dos-pactos:referrer-lido';

export function convitePendente(): string {
  try { return localStorage.getItem(CHAVE) ?? ''; } catch { return ''; }
}
export function limparConvitePendente(): void {
  try { localStorage.removeItem(CHAVE); } catch { /* sem armazenamento */ }
}

/** Tira o código do texto do referrer (aceita "convite=ABC123" em qualquer parte, codificado ou não). */
export function codigoDoReferrer(referrer: string): string {
  let r = referrer;
  try { r = decodeURIComponent(referrer); } catch { /* fica como veio */ }
  return /convite=([A-Z2-9]{6})\b/i.exec(r)?.[1]?.toUpperCase() ?? '';
}

/** Lê o referrer da Play Store (só uma vez por aparelho). */
export async function lerConviteDaInstalacao(): Promise<string> {
  if (!Capacitor.isNativePlatform()) return '';
  try { if (localStorage.getItem(LIDO)) return convitePendente(); localStorage.setItem(LIDO, '1'); } catch { return ''; }
  try {
    const { InstallReferrer } = await import('@capgo/capacitor-install-referrer');
    const r = await InstallReferrer.getReferrer();
    const c = codigoDoReferrer(r.referrer ?? '');
    if (c) localStorage.setItem(CHAVE, c);
    return c;
  } catch { return ''; }
}
