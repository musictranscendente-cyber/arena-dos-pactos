// Missões diárias e calendário de 7 dias (recompensa por entrar).
// Todo dia (meia-noite do aparelho) saem 3 missões sorteadas + a missão de compartilhar o jogo.
// Completar as 3 libera o Baú Diário. Dá para trocar 1 missão por dia.
// Toda segunda-feira saem 4 missões semanais, maiores e com Gemas; completar as 4 libera o Baú Semanal.
import type { Signo } from '../data/schema';
import type { Rng } from '../engine/rng';
import { cartaDaRaridade, darCartas, sortearCarta, type MissaoDia, type Progresso } from './progresso';

/** O que conta para as missões, somado ao fim de cada partida (ou na hora, no caso de compartilhar). */
export type Contagem = 'vitoria' | 'partida' | 'invocar' | 'magia' | 'queimar' | 'danoHeroi' | 'abater' | 'fase' | 'compartilhar';

export interface Missao { id: string; tipo: Contagem; alvo: number; poeira: number }

export const MISSOES: readonly Missao[] = [
  { id: 'vencer2', tipo: 'vitoria', alvo: 2, poeira: 50 },
  { id: 'jogar3', tipo: 'partida', alvo: 3, poeira: 30 },
  { id: 'invocar10', tipo: 'invocar', alvo: 10, poeira: 30 },
  { id: 'magias4', tipo: 'magia', alvo: 4, poeira: 30 },
  { id: 'queimar3', tipo: 'queimar', alvo: 3, poeira: 30 },
  { id: 'dano30', tipo: 'danoHeroi', alvo: 30, poeira: 40 },
  { id: 'abater8', tipo: 'abater', alvo: 8, poeira: 40 },
  { id: 'fase1', tipo: 'fase', alvo: 1, poeira: 40 },
];
export const COMPARTILHAR: Missao = { id: 'compartilhar', tipo: 'compartilhar', alvo: 1, poeira: 20 };
export const POR_DIA = 3;
export const BAU_POEIRA = 50;
export const BAU_CARTAS = 3;

export const missao = (id: string): Missao | undefined => (id === COMPARTILHAR.id ? COMPARTILHAR : MISSOES.find(m => m.id === id));

function sortear(rng: Rng, fora: readonly string[], n: number): MissaoDia[] {
  const livres = MISSOES.filter(m => !fora.includes(m.id)).map(m => m.id);
  const out: MissaoDia[] = [];
  for (let i = 0; i < n && livres.length; i++) out.push({ id: livres.splice(rng.int(livres.length), 1)[0], prog: 0, coletada: false });
  return out;
}

/** Virou o dia: missões novas. */
export function garantirDia(p: Progresso, dia: string, rng: Rng): Progresso {
  if (p.missoes.dia === dia && p.missoes.lista.length) return p;
  const lista = [...sortear(rng, [], POR_DIA), { id: COMPARTILHAR.id, prog: 0, coletada: false }];
  return { ...p, missoes: { dia, lista, trocou: false, bau: false } };
}

/** Soma o que aconteceu (ex.: { invocar: 4, vitoria: 1 }) nas missões do dia e da semana. */
export function registrar(p: Progresso, cont: Partial<Record<Contagem, number>>): Progresso {
  const somar = (md: MissaoDia, m: Missao | undefined) => (!m || md.coletada ? md : { ...md, prog: Math.min(m.alvo, md.prog + (cont[m.tipo] ?? 0)) });
  const lista = p.missoes.lista.map(md => somar(md, missao(md.id)));
  const sem = p.semanais.lista.map(md => somar(md, missaoSemana(md.id)));
  return { ...p, missoes: { ...p.missoes, lista }, semanais: { ...p.semanais, lista: sem } };
}

export const pronta = (md: MissaoDia) => { const m = missao(md.id); return !!m && !md.coletada && md.prog >= m.alvo; };

/** Pega o prêmio de uma missão completa. */
export function coletar(p: Progresso, id: string): { p: Progresso; poeira: number } {
  const md = p.missoes.lista.find(x => x.id === id);
  const m = missao(id);
  if (!md || !m || !pronta(md)) return { p, poeira: 0 };
  const lista = p.missoes.lista.map(x => (x.id === id ? { ...x, coletada: true } : x));
  return { p: { ...p, poeira: p.poeira + m.poeira, missoes: { ...p.missoes, lista } }, poeira: m.poeira };
}

/** Troca uma missão (ainda não coletada, e não a de compartilhar) por outra. Uma vez por dia. */
export function trocar(p: Progresso, id: string, rng: Rng): Progresso {
  const i = p.missoes.lista.findIndex(x => x.id === id);
  if (p.missoes.trocou || i < 0 || id === COMPARTILHAR.id || p.missoes.lista[i].coletada) return p;
  const nova = sortear(rng, p.missoes.lista.map(x => x.id), 1)[0];
  if (!nova) return p;
  const lista = p.missoes.lista.map((x, j) => (j === i ? nova : x));
  return { ...p, missoes: { ...p.missoes, lista, trocou: true } };
}

/** As 3 missões principais (sem a de compartilhar) foram coletadas e o baú ainda não foi aberto. */
export function bauPronto(p: Progresso): boolean {
  const principais = p.missoes.lista.filter(x => x.id !== COMPARTILHAR.id);
  return !p.missoes.bau && principais.length > 0 && principais.every(x => x.coletada);
}

export function abrirBau(p: Progresso, rng: Rng): { p: Progresso; cartas: string[]; novas: string[] } | null {
  if (!bauPronto(p)) return null;
  const cartas = Array.from({ length: BAU_CARTAS }, () => sortearCarta(rng));
  const r = darCartas({ ...p, poeira: p.poeira + BAU_POEIRA, missoes: { ...p.missoes, bau: true } }, cartas);
  return { p: r.p, cartas, novas: r.novas };
}

/* ---------- calendário de 7 dias ---------- */

export interface PremioLogin { poeira?: number; gemas?: number; cartas?: { r: 'c' | 'r' | 'e' | 'qualquer'; n: number } }

/** Dia 1..7, cada dia melhor que o anterior. Se faltar um dia, a sequência volta ao Dia 1. */
export const CALENDARIO: readonly PremioLogin[] = [
  { poeira: 50 },
  { poeira: 80, cartas: { r: 'c', n: 1 } },
  { poeira: 120, cartas: { r: 'qualquer', n: 2 } },
  { poeira: 150, gemas: 3 },
  { poeira: 200, cartas: { r: 'r', n: 1 } },
  { poeira: 250, gemas: 5, cartas: { r: 'qualquer', n: 3 } },
  { poeira: 400, gemas: 15, cartas: { r: 'e', n: 1 } },
];

export const loginDisponivel = (p: Progresso, dia: string) => p.login.dia !== dia;

/** O dia anterior a `dia` ("AAAA-MM-DD"). */
export function diaAnterior(dia: string): string {
  const [a, m, d] = dia.split('-').map(Number);
  const t = new Date(Date.UTC(a, m - 1, d - 1));
  return t.toISOString().slice(0, 10);
}

/** Sequência quebrada: o último resgate não foi ontem nem hoje (a próxima volta ao Dia 1). */
export const sequenciaQuebrada = (p: Progresso, dia: string) =>
  !!p.login.dia && p.login.passo > 0 && p.login.dia !== dia && p.login.dia !== diaAnterior(dia);

/** Índice (0..6) do próximo dia do calendário a resgatar. */
export const passoLogin = (p: Progresso, dia: string) => (sequenciaQuebrada(p, dia) ? 0 : p.login.passo);

/** Dias seguidos de resgate (0 se a sequência quebrou). */
export function diasSeguidos(p: Progresso, dia: string): number {
  if (!p.login.dia || sequenciaQuebrada(p, dia)) return 0;
  if (p.login.dia === dia) return p.login.passo === 0 ? CALENDARIO.length : p.login.passo;
  return p.login.passo;
}

export function coletarLogin(p: Progresso, dia: string, rng: Rng, signo?: Signo): { p: Progresso; premio: PremioLogin; cartas: string[]; novas: string[] } | null {
  if (!loginDisponivel(p, dia)) return null;
  const passo = passoLogin(p, dia);
  const premio = CALENDARIO[passo % CALENDARIO.length];
  const cartas: string[] = [];
  if (premio.cartas) {
    for (let i = 0; i < premio.cartas.n; i++) {
      cartas.push(premio.cartas.r === 'qualquer' ? sortearCarta(rng) : cartaDaRaridade(rng, premio.cartas.r, signo && rng.float() < 0.5 ? signo : undefined));
    }
  }
  const q: Progresso = {
    ...p,
    poeira: p.poeira + (premio.poeira ?? 0),
    gemas: p.gemas + (premio.gemas ?? 0),
    login: { dia, passo: (passo + 1) % CALENDARIO.length },
  };
  const r = darCartas(q, cartas);
  return { p: r.p, premio, cartas, novas: r.novas };
}

/* ---------- missões semanais ---------- */

export interface MissaoSemana extends Missao { gemas: number }

export const MISSOES_SEMANA: readonly MissaoSemana[] = [
  { id: 'sem-vencer', tipo: 'vitoria', alvo: 12, poeira: 250, gemas: 10 },
  { id: 'sem-jogar', tipo: 'partida', alvo: 20, poeira: 200, gemas: 5 },
  { id: 'sem-invocar', tipo: 'invocar', alvo: 60, poeira: 150, gemas: 5 },
  { id: 'sem-magias', tipo: 'magia', alvo: 25, poeira: 150, gemas: 5 },
  { id: 'sem-dano', tipo: 'danoHeroi', alvo: 250, poeira: 200, gemas: 5 },
  { id: 'sem-abater', tipo: 'abater', alvo: 50, poeira: 200, gemas: 5 },
];
export const POR_SEMANA = 4;
/** Baú Semanal (as 4 semanais coletadas): Poeira + 1 carta épica. */
export const BAU_SEMANA_POEIRA = 300;

export const missaoSemana = (id: string): MissaoSemana | undefined => MISSOES_SEMANA.find(m => m.id === id);

/** A segunda-feira da semana de `dia` ("AAAA-MM-DD"). */
export function semanaDe(dia: string): string {
  const [a, m, d] = dia.split('-').map(Number);
  const t = new Date(Date.UTC(a, m - 1, d));
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  return t.toISOString().slice(0, 10);
}

/** Virou a semana: missões semanais novas. */
export function garantirSemana(p: Progresso, dia: string, rng: Rng): Progresso {
  const semana = semanaDe(dia);
  if (p.semanais.semana === semana && p.semanais.lista.length) return p;
  const livres = MISSOES_SEMANA.map(m => m.id);
  const lista: MissaoDia[] = [];
  for (let i = 0; i < POR_SEMANA && livres.length; i++) lista.push({ id: livres.splice(rng.int(livres.length), 1)[0], prog: 0, coletada: false });
  return { ...p, semanais: { semana, lista, bau: false } };
}

export const prontaSemana = (md: MissaoDia) => { const m = missaoSemana(md.id); return !!m && !md.coletada && md.prog >= m.alvo; };

/** Pega o prêmio de uma missão semanal completa. */
export function coletarSemana(p: Progresso, id: string): { p: Progresso; poeira: number; gemas: number } {
  const md = p.semanais.lista.find(x => x.id === id);
  const m = missaoSemana(id);
  if (!md || !m || !prontaSemana(md)) return { p, poeira: 0, gemas: 0 };
  const lista = p.semanais.lista.map(x => (x.id === id ? { ...x, coletada: true } : x));
  return { p: { ...p, poeira: p.poeira + m.poeira, gemas: p.gemas + m.gemas, semanais: { ...p.semanais, lista } }, poeira: m.poeira, gemas: m.gemas };
}

export const bauSemanaPronto = (p: Progresso) => !p.semanais.bau && p.semanais.lista.length > 0 && p.semanais.lista.every(x => x.coletada);

/** Abre o Baú Semanal: Poeira + 1 carta épica. */
export function abrirBauSemana(p: Progresso, rng: Rng, signo?: Signo): { p: Progresso; cartas: string[]; novas: string[] } | null {
  if (!bauSemanaPronto(p)) return null;
  const cartas = [cartaDaRaridade(rng, 'e', signo && rng.float() < 0.5 ? signo : undefined)];
  const r = darCartas({ ...p, poeira: p.poeira + BAU_SEMANA_POEIRA, semanais: { ...p.semanais, bau: true } }, cartas);
  return { p: r.p, cartas, novas: r.novas };
}

/** Tempo até a próxima segunda-feira 0h do aparelho (quando as semanais trocam), em minutos. */
export function minutosAteSegunda(agora: Date): number {
  const seg = new Date(agora); seg.setHours(0, 0, 0, 0);
  seg.setDate(seg.getDate() + (((8 - seg.getDay()) % 7) || 7));
  return Math.max(1, Math.ceil((seg.getTime() - agora.getTime()) / 60000));
}
