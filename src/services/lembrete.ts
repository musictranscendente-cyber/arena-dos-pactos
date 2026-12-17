// Lembrete diário (só no app Android): uma notificação no aparelho avisando que o prêmio do dia está pronto.
// O jogador liga ou desliga; a escolha fica guardada no aparelho. Nada sai do celular.
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const CHAVE = 'arena-dos-pactos:lembrete';
/** Hora do lembrete (horário do aparelho). */
const HORA = 19;
/** Ids das notificações agendadas (os próximos 3 dias). */
const IDS = [701, 702, 703];

/** O lembrete só existe no app (no navegador não há como avisar com o jogo fechado). */
export const lembreteDisponivel = () => Capacitor.isNativePlatform();

export function lembreteLigado(): boolean {
  try { return localStorage.getItem(CHAVE) === '1'; } catch { return false; }
}

function guardar(on: boolean): void {
  try { if (on) localStorage.setItem(CHAVE, '1'); else localStorage.removeItem(CHAVE); } catch { /* sem armazenamento: fica só nesta sessão */ }
}

/** Pede a permissão do celular e liga. Devolve false se o jogador não permitiu. */
export async function ligarLembrete(): Promise<boolean> {
  if (!lembreteDisponivel()) return false;
  try {
    const p = await LocalNotifications.requestPermissions();
    if (p.display !== 'granted') return false;
  } catch { return false; }
  guardar(true);
  return true;
}

export async function desligarLembrete(): Promise<void> {
  guardar(false);
  if (!lembreteDisponivel()) return;
  try { await LocalNotifications.cancel({ notifications: IDS.map(id => ({ id })) }); } catch { /* nada agendado */ }
}

/**
 * Agenda os avisos dos próximos dias às 19h. `coletouHoje`: o prêmio de hoje já foi pego (o primeiro aviso é amanhã).
 * `texto(n)` dá título e corpo do aviso do n-ésimo dia a partir do próximo prêmio (0 = o próximo).
 */
export async function agendarLembretes(coletouHoje: boolean, texto: (n: number) => { titulo: string; corpo: string }, agora = new Date()): Promise<void> {
  if (!lembreteDisponivel() || !lembreteLigado()) return;
  try {
    await LocalNotifications.cancel({ notifications: IDS.map(id => ({ id })) });
    const primeiro = new Date(agora); primeiro.setHours(HORA, 0, 0, 0);
    if (coletouHoje || primeiro.getTime() <= agora.getTime()) primeiro.setDate(primeiro.getDate() + 1);
    await LocalNotifications.schedule({
      notifications: IDS.map((id, n) => {
        const at = new Date(primeiro); at.setDate(at.getDate() + n);
        const t = texto(n);
        return { id, title: t.titulo, body: t.corpo, schedule: { at } };
      }),
    });
  } catch { /* sem permissão ou sem suporte: o jogo segue normal */ }
}
