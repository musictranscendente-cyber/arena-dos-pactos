// Lembrete diário (só no app Android): uma notificação no aparelho avisando que o prêmio do dia está pronto.
// O jogador liga ou desliga; a escolha fica guardada no aparelho. Nada sai do celular.
// Os avisos são de horário aproximado (isExactNotification: false): assim o Android não abre a tela de
// "Alarmes e lembretes" pedindo permissão de alarme exato (que o jogo não usa nem pede).
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const CHAVE = 'arena-dos-pactos:lembrete';
/** Hora do lembrete (horário do aparelho). */
const HORA = 19;
/** Ids das notificações agendadas (os próximos 3 dias). */
const IDS = [701, 702, 703];
/** Ids dos outros avisos: fim da temporada, missões semanais novas e "volte" (3 dias sem jogar). */
const ID_TEMPORADA = 711, ID_SEMANA = 712, ID_VOLTA = 713;
const EXTRAS = [ID_TEMPORADA, ID_SEMANA, ID_VOLTA];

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
  try { await LocalNotifications.cancel({ notifications: [...IDS, ...EXTRAS].map(id => ({ id })) }); } catch { /* nada agendado */ }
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
        return { id, title: t.titulo, body: t.corpo, schedule: { at }, isExactNotification: false };
      }),
    });
  } catch { /* sem permissão ou sem suporte: o jogo segue normal */ }
}

export interface AvisoExtra { titulo: string; corpo: string }

/**
 * Os outros avisos (só com o lembrete ligado): 2 dias antes do fim da temporada (19h), segunda-feira 10h
 * (missões semanais novas) e "volte", 3 dias depois de agora (19h) — reagendado toda vez que o jogo abre,
 * então só toca para quem ficou 3 dias sem jogar.
 */
export async function agendarExtras(o: { fimTemporada: number; temporada: AvisoExtra; semana: AvisoExtra; volta: AvisoExtra }, agora = new Date()): Promise<void> {
  if (!lembreteDisponivel() || !lembreteLigado()) return;
  try {
    await LocalNotifications.cancel({ notifications: EXTRAS.map(id => ({ id })) });
    const notifs: { id: number; title: string; body: string; schedule: { at: Date }; isExactNotification: false }[] = [];
    const temp = new Date(o.fimTemporada - 2 * 86400_000); temp.setHours(HORA, 0, 0, 0);
    if (temp.getTime() > agora.getTime()) notifs.push({ id: ID_TEMPORADA, title: o.temporada.titulo, body: o.temporada.corpo, schedule: { at: temp }, isExactNotification: false });
    const seg = new Date(agora); seg.setHours(10, 0, 0, 0);
    seg.setDate(seg.getDate() + (((8 - seg.getDay()) % 7) || 7));
    notifs.push({ id: ID_SEMANA, title: o.semana.titulo, body: o.semana.corpo, schedule: { at: seg }, isExactNotification: false });
    const volta = new Date(agora); volta.setDate(volta.getDate() + 3); volta.setHours(HORA, 0, 0, 0);
    notifs.push({ id: ID_VOLTA, title: o.volta.titulo, body: o.volta.corpo, schedule: { at: volta }, isExactNotification: false });
    await LocalNotifications.schedule({ notifications: notifs });
  } catch { /* sem permissão: o jogo segue normal */ }
}
