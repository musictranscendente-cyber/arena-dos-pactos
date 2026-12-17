// Convite de amigos: prêmios de quem convida, do amigo convidado e das metas (1, 3, 5 e 10 amigos).
// Lógica pura: quem confere no servidor quem convidou quem é services/convites.ts (supabase/convites.sql).
import type { Signo } from '../data/schema';
import type { Rng } from '../engine/rng';
import { cartaDaRaridade, darCartas, sortearCarta, type Progresso } from './progresso';

export interface PremioConvite { poeira?: number; gemas?: number; cartas?: number; epicas?: number }

/** Quantas partidas o amigo precisa jogar (com a conta) para o convite valer. */
export const PARTIDAS_CONVITE = 3;
/** Quem convida ganha, por amigo confirmado. */
export const PREMIO_PADRINHO: PremioConvite = { poeira: 200, gemas: 30 };
/** O amigo convidado ganha, ao confirmar. */
export const PREMIO_CONVIDADO: PremioConvite = { poeira: 300, gemas: 20, cartas: 2 };
/** Metas por número de amigos confirmados (cada uma resgata uma vez). */
export const METAS_CONVITE: readonly { amigos: number; premio: PremioConvite }[] = [
  { amigos: 1, premio: { poeira: 300 } },
  { amigos: 3, premio: { poeira: 500, gemas: 50 } },
  { amigos: 5, premio: { gemas: 100, epicas: 1 } },
  { amigos: 10, premio: { gemas: 200, epicas: 2 } },
];

/** Soma um prêmio ao progresso (cartas sorteadas; épicas puxam para o signo do jogador). */
export function darPremio(p: Progresso, pr: PremioConvite, rng: Rng, signo?: Signo): { p: Progresso; cartas: string[]; novas: string[] } {
  const cartas: string[] = [];
  for (let i = 0; i < (pr.cartas ?? 0); i++) cartas.push(sortearCarta(rng));
  for (let i = 0; i < (pr.epicas ?? 0); i++) cartas.push(cartaDaRaridade(rng, 'e', signo && rng.float() < 0.5 ? signo : undefined));
  const r = darCartas({ ...p, poeira: p.poeira + (pr.poeira ?? 0), gemas: p.gemas + (pr.gemas ?? 0) }, cartas);
  return { p: r.p, cartas, novas: r.novas };
}

/** Metas alcançadas com `confirmados` amigos e ainda não resgatadas. */
export const metasProntas = (p: Progresso, confirmados: number) =>
  METAS_CONVITE.map((_, i) => i).filter(i => confirmados >= METAS_CONVITE[i].amigos && !p.convite.metas.includes(i));

/** Resgata as metas prontas. */
export function pegarMetas(p: Progresso, confirmados: number, rng: Rng, signo?: Signo): { p: Progresso; cartas: string[]; novas: string[]; premio: PremioConvite } {
  const prontas = metasProntas(p, confirmados);
  const total: PremioConvite = {};
  for (const i of prontas) {
    const pr = METAS_CONVITE[i].premio;
    total.poeira = (total.poeira ?? 0) + (pr.poeira ?? 0);
    total.gemas = (total.gemas ?? 0) + (pr.gemas ?? 0);
    total.epicas = (total.epicas ?? 0) + (pr.epicas ?? 0);
  }
  const r = darPremio({ ...p, convite: { ...p.convite, metas: [...p.convite.metas, ...prontas] } }, total, rng, signo);
  return { ...r, premio: total };
}

/** Prêmio de quem convidou por `n` amigos confirmados. */
export const premioPadrinho = (n: number): PremioConvite => ({ poeira: (PREMIO_PADRINHO.poeira ?? 0) * n, gemas: (PREMIO_PADRINHO.gemas ?? 0) * n });

/** Conta as partidas do amigo convidado (só depois de usar o código e enquanto não confirmou). */
export function contarPartidaConvite(p: Progresso, n: number): Progresso {
  if (!p.convite.usou || p.convite.ganhou || n <= 0) return p;
  return { ...p, convite: { ...p.convite, partidas: p.convite.partidas + n } };
}

export const conviteProntoParaConfirmar = (p: Progresso) => p.convite.usou && !p.convite.ganhou && p.convite.partidas >= PARTIDAS_CONVITE;
