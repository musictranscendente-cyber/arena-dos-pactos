// Prêmio de volta: quem fica 3 dias ou mais sem abrir o jogo ganha um presente ao voltar.
import type { Progresso } from './progresso';
import type { PremioConvite } from './convites';

export const DIAS_VOLTA = 3;
export const PREMIO_VOLTA: PremioConvite = { poeira: 200, gemas: 10, cartas: 2 };

/** Dias inteiros de `a` até `b` (datas "AAAA-MM-DD"). */
export function diasEntre(a: string, b: string): number {
  const t = (d: string) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd); };
  return Math.round((t(b) - t(a)) / 86400_000);
}

/** Anota o dia de hoje; `volta` = ficou fora DIAS_VOLTA dias ou mais (e já tinha jogado antes). */
export function registrarAcesso(p: Progresso, dia: string): { p: Progresso; volta: boolean } {
  if (p.ultimoDia === dia) return { p, volta: false };
  const volta = !!p.ultimoDia && diasEntre(p.ultimoDia, dia) >= DIAS_VOLTA;
  return { p: { ...p, ultimoDia: dia }, volta };
}
