// Pede a avaliação da Play Store (a janelinha oficial de estrelas, sem sair do jogo) num momento feliz:
// depois de 3 vitórias seguidas ou de subir de liga. No máximo uma vez a cada 60 dias, e só depois de
// algumas partidas. A própria Google ainda decide se mostra (ela limita quantas vezes aparece).
import { Capacitor } from '@capacitor/core';

const CHAVE = 'arena-dos-pactos:avaliacao';
const SEQ = 'arena-dos-pactos:vitorias-seguidas';
const PARTIDAS = 'arena-dos-pactos:partidas-total';
const INTERVALO = 60 * 86400_000;
const MIN_PARTIDAS = 5;

function ler(k: string): number { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } }
function gravar(k: string, v: number): void { try { localStorage.setItem(k, String(v)); } catch { /* sem armazenamento */ } }

/** Conta o resultado de uma partida. Devolve true se é um bom momento para pedir a avaliação. */
export function contarParaAvaliacao(venceu: boolean, subiuDeLiga = false): boolean {
  gravar(PARTIDAS, ler(PARTIDAS) + 1);
  const seq = venceu ? ler(SEQ) + 1 : 0;
  gravar(SEQ, seq);
  if (!Capacitor.isNativePlatform() || ler(PARTIDAS) < MIN_PARTIDAS) return false;
  if (Date.now() - ler(CHAVE) < INTERVALO) return false;
  return subiuDeLiga || seq >= 3;
}

/** Abre a avaliação da Play Store (se a Google deixar). */
export async function pedirAvaliacao(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  gravar(CHAVE, Date.now());
  try {
    const { InAppReview } = await import('@capacitor-community/in-app-review');
    await InAppReview.requestReview();
    return true;
  } catch { return false; }
}
