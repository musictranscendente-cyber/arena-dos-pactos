// Progresso do jogador (fora da partida): moedas, coleção de cartas com nível, fusão e pacotes.
// Lógica pura (sem tela e sem salvar): recebe o progresso e devolve um novo. Quem salva é services/progresso.ts.
import { baseCid, CARDS, cardsOfSign, comNivel, ECO_ID, NIVEL_MAX, nivelDe } from '../data/cards';
import { ORDER } from '../data/signos';
import type { Raridade, Signo } from '../data/schema';
import { maxCopias } from '../engine/deck';
import type { Rng } from '../engine/rng';
import { ganharMedalhoes, normalizarVisual, reembolsoAntigo, visualPadrao, type EstadoVisual } from './cosmeticos';

/** Quantas cópias de uma carta o jogador tem em cada nível: [nv1, nv2, nv3, nv4, nv5]. */
export type Copias = [number, number, number, number, number];

export interface Progresso {
  v: 1;
  /** Signo escolhido no começo (ganha as 30 cartas dele). null = ainda não escolheu. */
  inicial: Signo | null;
  poeira: number;
  gemas: number;
  /** Coleção: id da carta (sem nível) → cópias por nível. */
  cartas: Record<string, Copias>;
  /** Modo teste: todas as cartas liberadas para montar deck (para testar o jogo). */
  teste: boolean;
  /** Campanha: "signo-fase" → estrelas (1 a 3) da melhor vitória. */
  campanha: Record<string, number>;
  /** Partida Rápida: vitórias com prêmio no dia (limite diário). */
  rapida: { dia: string; vitorias: number };
  /** Missões diárias (sorteadas a cada dia). */
  missoes: EstadoMissoes;
  /** Missões semanais (sorteadas toda segunda-feira). `semana` = a segunda-feira (AAAA-MM-DD). */
  semanais: { semana: string; lista: MissaoDia[]; bau: boolean };
  /** Convite de amigos: metas já resgatadas (índices de METAS_CONVITE), se usou um código, partidas depois dele e se já ganhou o prêmio de convidado. */
  convite: { metas: number[]; usou: boolean; partidas: number; ganhou: boolean };
  /** Último dia (AAAA-MM-DD) em que o jogo foi aberto: quem volta depois de 3 dias ou mais ganha um prêmio. */
  ultimoDia: string;
  /** Calendário de 7 dias: último dia em que coletou e qual o próximo prêmio (0..6). */
  login: { dia: string; passo: number };
  /** Cartas que acabaram de entrar na coleção e o jogador ainda não viu (mostram "NOVA" piscando). */
  novas: string[];
  /** Visuais (tabuleiro, avatar, campeão do duelo): o que tem e o que está usando. */
  visual: EstadoVisual;
}

export interface MissaoDia { id: string; prog: number; coletada: boolean }
export interface EstadoMissoes { dia: string; lista: MissaoDia[]; trocou: boolean; bau: boolean }

export function novoProgresso(): Progresso {
  return {
    v: 1, inicial: null, poeira: 0, gemas: 0, cartas: {}, teste: false, campanha: {},
    rapida: { dia: '', vitorias: 0 },
    missoes: { dia: '', lista: [], trocou: false, bau: false },
    semanais: { semana: '', lista: [], bau: false },
    convite: { metas: [], usou: false, partidas: 0, ganhou: false },
    ultimoDia: '',
    login: { dia: '', passo: 0 },
    novas: [],
    visual: visualPadrao(),
  };
}

const num = (x: unknown, d = 0) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.floor(x) : d);

/** Confere um progresso lido do aparelho (pode estar velho ou mexido): o que não fizer sentido volta ao padrão. */
export function normalizar(raw: unknown): Progresso {
  const p = novoProgresso();
  if (!raw || typeof raw !== 'object') return p;
  const r = raw as Partial<Progresso>;
  p.inicial = r.inicial && ORDER.includes(r.inicial) ? r.inicial : null;
  p.poeira = num(r.poeira);
  p.gemas = num(r.gemas);
  p.teste = r.teste === true;
  if (r.cartas && typeof r.cartas === 'object') {
    for (const [k, v] of Object.entries(r.cartas)) {
      if (!CARDS[k] || k === ECO_ID || !Array.isArray(v)) continue;
      const c = [0, 1, 2, 3, 4].map(i => num(v[i])) as Copias;
      if (c.some(n => n > 0)) p.cartas[k] = c;
    }
  }
  if (r.campanha && typeof r.campanha === 'object') {
    for (const [k, v] of Object.entries(r.campanha)) { const e = num(v); if (e >= 1 && e <= 3) p.campanha[k] = e; }
  }
  if (r.rapida && typeof r.rapida.dia === 'string') p.rapida = { dia: r.rapida.dia, vitorias: num(r.rapida.vitorias) };
  if (r.missoes && typeof r.missoes.dia === 'string' && Array.isArray(r.missoes.lista)) {
    p.missoes = {
      dia: r.missoes.dia,
      lista: r.missoes.lista.filter(m => m && typeof m.id === 'string').map(m => ({ id: m.id, prog: num(m.prog), coletada: m.coletada === true })),
      trocou: r.missoes.trocou === true,
      bau: r.missoes.bau === true,
    };
  }
  if (r.semanais && typeof r.semanais.semana === 'string' && Array.isArray(r.semanais.lista)) {
    p.semanais = {
      semana: r.semanais.semana,
      lista: r.semanais.lista.filter(m => m && typeof m.id === 'string').map(m => ({ id: m.id, prog: num(m.prog), coletada: m.coletada === true })),
      bau: r.semanais.bau === true,
    };
  }
  if (r.convite && typeof r.convite === 'object') {
    p.convite = {
      metas: Array.isArray(r.convite.metas) ? r.convite.metas.filter((x: unknown) => typeof x === 'number') : [],
      usou: r.convite.usou === true, partidas: num(r.convite.partidas), ganhou: r.convite.ganhou === true,
    };
  }
  if (typeof r.ultimoDia === 'string') p.ultimoDia = r.ultimoDia;
  if (r.login && typeof r.login.dia === 'string') p.login = { dia: r.login.dia, passo: num(r.login.passo) % 7 };
  p.visual = normalizarVisual(r.visual);
  // cenários de duelo da primeira versão foram retirados: devolve o que foi pago
  const volta = reembolsoAntigo(r.visual);
  p.poeira += volta.poeira; p.gemas += volta.gemas;
  if (Array.isArray(r.novas)) p.novas = [...new Set(r.novas.filter(k => typeof k === 'string' && p.cartas[k]))];
  // o medalhão do signo do começo é sempre seu
  return ganharMedalhoes(p, [p.inicial]);
}

/* ---------- coleção ---------- */

const copiasDe = (p: Progresso, cid: string): Copias => p.cartas[baseCid(cid)] ?? [0, 0, 0, 0, 0];

/** Total de cópias de uma carta (qualquer nível). */
export function totalCopias(p: Progresso, cid: string): number {
  return copiasDe(p, cid).reduce((t, n) => t + n, 0);
}

/** Maior nível que o jogador tem dessa carta (0 = não tem). */
export function melhorNivel(p: Progresso, cid: string): number {
  const c = copiasDe(p, cid);
  for (let i = NIVEL_MAX - 1; i >= 0; i--) if (c[i] > 0) return i + 1;
  return 0;
}

export function copias(p: Progresso, cid: string): Copias { return [...copiasDe(p, cid)] as Copias; }

/** Cópias que o jogador tem exatamente nesse nível ("aries01*3" = nível 3; "aries01" = nível 1). */
export function copiasNoNivel(p: Progresso, id: string): number {
  return copiasDe(p, id)[nivelDe(id) - 1];
}

/** As versões dessa carta que o jogador tem (uma por nível), do maior nível para o menor. */
export function niveisQueTem(p: Progresso, cid: string): string[] {
  const c = copiasDe(p, cid), out: string[] = [];
  for (let i = NIVEL_MAX - 1; i >= 0; i--) if (c[i] > 0) out.push(comNivel(cid, i + 1));
  return out;
}

/**
 * Quantas cópias dessa versão (carta + nível) podem ir para um deck: as que tem nesse nível,
 * até o limite da raridade. No modo teste, o nível 1 fica liberado até o limite.
 */
export function copiasParaDeck(p: Progresso, id: string): number {
  const mx = maxCopias(id);
  if (p.teste && nivelDe(id) === 1) return mx;
  return Math.min(mx, copiasNoNivel(p, id));
}

export function darCarta(p: Progresso, cid: string, nivel = 1): Progresso {
  const q = structuredClone(p);
  const k = baseCid(cid);
  const c = copiasDe(q, k);
  if (c.every(n => n === 0) && !q.novas.includes(k)) q.novas.push(k);
  c[Math.max(1, Math.min(NIVEL_MAX, nivel)) - 1]++;
  q.cartas[k] = [...c] as Copias;
  return q;
}

/** O jogador viu essas cartas (na coleção ou montando deck): tira o "NOVA". */
export function marcarVistas(p: Progresso, cids: readonly string[]): Progresso {
  const fora = new Set(cids.map(baseCid));
  if (!p.novas.some(k => fora.has(k))) return p;
  return { ...p, novas: p.novas.filter(k => !fora.has(k)) };
}

/** Começo do jogo: escolhe o signo e ganha as 30 cartas dele (nível 1) e um pouco de Poeira. */
export const POEIRA_INICIAL = 100;
export function escolherInicial(p: Progresso, signo: Signo): Progresso {
  if (p.inicial) return p;
  let q: Progresso = { ...structuredClone(p), inicial: signo };
  for (const cid of cardsOfSign(signo)) q = darCarta(q, cid);
  q.novas = [];
  q.poeira += POEIRA_INICIAL;
  return ganharMedalhoes(q, [signo]);
}

/** Cartas do deck (ids sem nível) → ids com o nível de cada cópia, usando as de maior nível primeiro. */
export function deckComNiveis(p: Progresso, cartas: readonly string[]): string[] {
  const usadas = new Map<string, Copias>();
  return cartas.map(cid => {
    const k = baseCid(cid);
    if (!usadas.has(k)) usadas.set(k, copias(p, k));
    const c = usadas.get(k)!;
    for (let i = NIVEL_MAX - 1; i >= 0; i--) {
      if (c[i] > 0) { c[i]--; return comNivel(k, i + 1); }
    }
    return k; // modo teste (ou carta que não tem mais): nível 1
  });
}

/**
 * Acerta um deck com a coleção atual (ex.: depois de fundir, as 2 cópias Nv1 viraram 1 Nv2).
 * Cada cópia que o jogador não tem mais naquele nível troca por outro nível da mesma carta que sobrou
 * (o mais alto primeiro); se não sobrar nenhum, sai do deck. A ordem das outras cartas não muda.
 */
export function ajustarDeck(p: Progresso, cartas: readonly string[]): string[] {
  const usadas = new Map<string, number>();
  const usa = (id: string) => usadas.set(id, (usadas.get(id) ?? 0) + 1);
  const sobra = (id: string) => copiasParaDeck(p, id) - (usadas.get(id) ?? 0);
  // primeiro guarda as cópias que ainda existem, para não serem tomadas pelas trocas
  const ok = cartas.map(id => { if (sobra(id) > 0) { usa(id); return true; } return false; });
  const out: string[] = [];
  cartas.forEach((id, i) => {
    if (ok[i]) { out.push(id); return; }
    const outro = [...niveisQueTem(p, id), ...(p.teste ? [baseCid(id)] : [])].find(x => sobra(x) > 0);
    if (outro) { usa(outro); out.push(outro); }
  });
  return out;
}

/** Cartas do deck (cada uma com o seu nível) que o jogador não tem cópias suficientes. Vazio = pode jogar. */
export function faltando(p: Progresso, cartas: readonly string[]): string[] {
  const pedidas = new Map<string, number>();
  for (const c of cartas) pedidas.set(c, (pedidas.get(c) ?? 0) + 1);
  return [...pedidas].filter(([k, n]) => !(p.teste && nivelDe(k) === 1) && copiasNoNivel(p, k) < n).map(([k]) => k);
}

/* ---------- fusão ---------- */

/** Custo em Poeira para fundir duas cartas do nível n e criar uma do nível n+1 (índice = nível de destino). */
export const CUSTO_FUSAO: Record<number, number> = { 2: 50, 3: 150, 4: 400, 5: 1000 };

/** Motivo de não poder fundir 2 cartas do nível `nivel`, ou null se pode. */
export function podeFundir(p: Progresso, cid: string, nivel: number): 'nivel' | 'copias' | 'poeira' | null {
  if (nivel < 1 || nivel >= NIVEL_MAX) return 'nivel';
  if (copiasDe(p, cid)[nivel - 1] < 2) return 'copias';
  if (p.poeira < CUSTO_FUSAO[nivel + 1]) return 'poeira';
  return null;
}

export function fundir(p: Progresso, cid: string, nivel: number): Progresso {
  if (podeFundir(p, cid, nivel)) return p;
  const q = structuredClone(p);
  const k = baseCid(cid);
  const c = copiasDe(q, k);
  c[nivel - 1] -= 2;
  c[nivel]++;
  q.cartas[k] = [...c] as Copias;
  q.poeira -= CUSTO_FUSAO[nivel + 1];
  return q;
}

/* ---------- pacotes ---------- */

export const PRECO_PACOTE = 200;
export const CARTAS_PACOTE = 5;
/** Chance de cada raridade por carta do pacote (mostrada ao jogador). */
export const CHANCES: Record<Raridade, number> = { c: 0.70, r: 0.22, e: 0.07, l: 0.01 };

const PORRARIDADE: Record<Raridade, string[]> = { c: [], r: [], e: [], l: [] };
for (const k of Object.keys(CARDS)) if (k !== ECO_ID) PORRARIDADE[CARDS[k].r].push(k);

/** Sorteia uma carta (de qualquer signo, ou de um signo só) pelas chances de raridade. */
export function sortearCarta(rng: Rng, signo?: Signo, minimo: Raridade = 'c'): string {
  const ordem: Raridade[] = ['l', 'e', 'r', 'c'];
  let x = rng.float(), r: Raridade = 'c';
  for (const q of ordem) { if (x < CHANCES[q]) { r = q; break; } x -= CHANCES[q]; }
  const nivelR = { c: 0, r: 1, e: 2, l: 3 };
  if (nivelR[r] < nivelR[minimo]) r = minimo;
  const lista = signo ? PORRARIDADE[r].filter(k => CARDS[k].race === signo) : PORRARIDADE[r];
  return lista[rng.int(lista.length)];
}

/** Sorteia uma carta de uma raridade exata (de um signo, se dado). */
export function cartaDaRaridade(rng: Rng, r: Raridade, signo?: Signo): string {
  const lista = signo ? PORRARIDADE[r].filter(k => CARDS[k].race === signo) : PORRARIDADE[r];
  return lista[rng.int(lista.length)];
}

/** Dá várias cartas e conta quais eram novas na coleção. */
export function darCartas(p: Progresso, cids: readonly string[]): { p: Progresso; novas: string[] } {
  let q = p;
  const novas: string[] = [];
  for (const c of cids) {
    if (totalCopias(q, c) === 0 && !novas.includes(c)) novas.push(c);
    q = darCarta(q, c);
  }
  return { p: q, novas };
}

/** Pacote de um signo: as 5 cartas vêm só do deck daquele signo (mesmas chances de raridade). */
export const PRECO_PACOTE_SIGNO = 350;

export function abrirPacote(p: Progresso, rng: Rng, signo?: Signo): { p: Progresso; cartas: string[]; novas: string[] } | null {
  const preco = signo ? PRECO_PACOTE_SIGNO : PRECO_PACOTE;
  if (p.poeira < preco) return null;
  const cartas = Array.from({ length: CARTAS_PACOTE }, () => sortearCarta(rng, signo));
  const pago = { ...p, poeira: p.poeira - preco };
  const r = darCartas(pago, cartas);
  return { p: r.p, cartas, novas: r.novas };
}

/** Preço de um pacote (Estelar ou de signo). */
export const precoPacote = (signo?: Signo) => (signo ? PRECO_PACOTE_SIGNO : PRECO_PACOTE);
export const MAX_PACOTES = 10;

/** Abre vários pacotes iguais de uma vez (até 10, e só os que a Poeira paga). */
export function abrirPacotes(p: Progresso, rng: Rng, qtd: number, signo?: Signo): { p: Progresso; cartas: string[]; novas: string[] } | null {
  const n = Math.min(qtd, MAX_PACOTES, Math.floor(p.poeira / precoPacote(signo)));
  if (n < 1) return null;
  let q = p;
  const cartas: string[] = [], novas: string[] = [];
  for (let i = 0; i < n; i++) {
    const r = abrirPacote(q, rng, signo)!;
    q = r.p; cartas.push(...r.cartas);
    for (const c of r.novas) if (!novas.includes(c)) novas.push(c);
  }
  return { p: q, cartas, novas };
}

/* ---------- Partida Rápida ---------- */

export const RAPIDA_VITORIA = 20;
export const RAPIDA_DERROTA = 5;
export const RAPIDA_LIMITE = 10;

/** Prêmio de uma Partida Rápida (as 10 primeiras vitórias do dia dão prêmio; derrota dá um pouco sempre que ainda há vitórias no dia). */
export function premioRapida(p: Progresso, venceu: boolean, dia: string): { p: Progresso; poeira: number } {
  const q = structuredClone(p);
  if (q.rapida.dia !== dia) q.rapida = { dia, vitorias: 0 };
  if (q.rapida.vitorias >= RAPIDA_LIMITE) return { p: q, poeira: 0 };
  const poeira = venceu ? RAPIDA_VITORIA : RAPIDA_DERROTA;
  if (venceu) q.rapida.vitorias++;
  q.poeira += poeira;
  return { p: q, poeira };
}

/** Dia local no formato AAAA-MM-DD (as missões e o calendário viram à meia-noite do aparelho). */
export function diaDe(d: Date): string {
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

/* ---------- montar deck com a coleção ---------- */

/**
 * Completa um deck até 30 cartas usando só o que o jogador pode pôr (cópias da coleção, até o limite da raridade),
 * com uma curva de mana parecida com a de um deck normal. Pode ficar com menos de 30 se a coleção não tiver cartas suficientes.
 */
export function completarDeck(p: Progresso, a: Signo, b: Signo, base: readonly string[], rng: Rng, tamanho = 30): string[] {
  const ok = new Set(a === b ? cardsOfSign(a) : [...cardsOfSign(a), ...cardsOfSign(b)]);
  const deck = base.filter(c => ok.has(baseCid(c))).slice(0, tamanho);
  const porBase = new Map<string, number>(), porId = new Map<string, number>();
  const contar = (c: string) => { porBase.set(baseCid(c), (porBase.get(baseCid(c)) ?? 0) + 1); porId.set(c, (porId.get(c) ?? 0) + 1); };
  deck.forEach(contar);
  // cada cópia que ainda pode entrar vira uma ficha (as de nível maior primeiro); embaralha por carta e escolhe pelas faixas de custo
  const grupos: string[][] = [];
  for (const c of ok) {
    const g: string[] = [];
    const ids = p.teste ? [...new Set([...niveisQueTem(p, c), c])] : niveisQueTem(p, c);
    for (const id of ids) for (let i = porId.get(id) ?? 0; i < copiasParaDeck(p, id); i++) g.push(id);
    if (g.length) grupos.push(g);
  }
  for (let i = grupos.length - 1; i > 0; i--) { const j = rng.int(i + 1); [grupos[i], grupos[j]] = [grupos[j], grupos[i]]; }
  const faixa = (c: string) => Math.min(4, Math.floor(CARDS[baseCid(c)].cost / 2));
  const alvo = [0, 0, 0, 0, 0];
  for (const c of cardsOfSign(a)) alvo[faixa(c)]++;
  const tem = [0, 0, 0, 0, 0];
  for (const c of deck) tem[faixa(c)]++;
  const cabe = (c: string) => (porBase.get(baseCid(c)) ?? 0) < maxCopias(c);
  const por = (c: string) => { deck.push(c); tem[faixa(c)]++; contar(c); };
  // 1ª passada: respeita a curva; 2ª: completa com o que sobrou
  for (const fiel of [true, false]) {
    for (const g of grupos) {
      for (const c of g) {
        if (deck.length >= tamanho) break;
        if (!cabe(c) || (porId.get(c) ?? 0) >= copiasParaDeck(p, c)) continue;
        if (fiel && tem[faixa(c)] >= alvo[faixa(c)]) continue;
        por(c);
      }
    }
  }
  return deck;
}
