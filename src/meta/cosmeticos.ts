// Visuais (cosméticos): tabuleiros, avatares (foto do perfil) e campeões do duelo (quem representa você na tela de VS).
// Não mudam nada na partida: só a aparência. Alguns são grátis; os outros custam Poeira ou Gemas.
// Lógica pura (sem tela): comprar e usar devolvem um progresso novo.
import { ORDER } from '../data/signos';
import type { Signo } from '../data/schema';
import type { Progresso } from './progresso';

export type TipoVisual = 'tabuleiro' | 'avatar' | 'duelo' | 'final' | 'emote';
export type Moeda = 'poeira' | 'gemas';
export type RaridadeVisual = 'c' | 'r' | 'e' | 'l';

/** Cores de um tabuleiro: tinta das casas (e como ela mistura com o mármore), bloco, borda, brilho e filtro do cenário. */
export interface TemaTabuleiro {
  tinta: string;
  modo: 'multiply' | 'color' | 'overlay' | 'hard-light' | 'soft-light';
  plat: [string, string, string];
  borda: string;
  brilho: string;
  cena: string;
  friso: string;
}

export interface ItemVisual {
  id: string;
  tipo: TipoVisual;
  /** Nome em português e em inglês. */
  n: [string, string];
  r: RaridadeVisual;
  /** null = grátis. */
  preco: { m: Moeda; v: number } | null;
  tab?: TemaTabuleiro;
  /** Emoticon básico: o emoji que aparece no balão da arena. */
  emoji?: string;
  /** Efeito de Vitória: quanto tempo (ms) depois do começo do vídeo ele "acerta" o tabuleiro (aí o lado de quem perdeu desce e racha). */
  atraso?: number;
  /** Avatar ou campeão: criatura (id da carta); avatar sem criatura = medalhão do signo. */
  cid?: string;
  signo?: Signo;
  /** Exclusivo (não está à venda): só se ganha completando a 1ª sequência de 7 dias ou convidando 3 amigos. */
  exclusivo?: 'seq7' | 'convite3';
}

const g = (v: number) => ({ m: 'gemas' as const, v });
const p = (v: number) => ({ m: 'poeira' as const, v });

export const TABULEIROS: readonly ItemVisual[] = [
  { id: 'tab-classico', tipo: 'tabuleiro', n: ['Mármore Celestial', 'Celestial Marble'], r: 'c', preco: null },
  { id: 'tab-ouro', tipo: 'tabuleiro', n: ['Trono Solar', 'Solar Throne'], r: 'e', preco: p(2500),
    tab: { tinta: '#ffc94a', modo: 'multiply', plat: ['#fff1c2', '#f0c560', '#c08a2a'], borda: '#fff2b0', brilho: '#ffb52e', cena: 'sepia(.35) saturate(1.3) hue-rotate(-12deg) brightness(.95)', friso: 'sepia(.6) saturate(1.6) hue-rotate(-10deg)' } },
  { id: 'tab-jardim', tipo: 'tabuleiro', n: ['Jardim de Virgem', 'Virgo Garden'], r: 'e', preco: p(2500),
    tab: { tinta: '#8fdc7a', modo: 'multiply', plat: ['#e4f7d4', '#a9d98c', '#6aa257'], borda: '#d9f5a8', brilho: '#7be06a', cena: 'hue-rotate(-80deg) saturate(1.1)', friso: 'hue-rotate(-90deg) saturate(1.2)' } },
  { id: 'tab-gelo', tipo: 'tabuleiro', n: ['Geleira Eterna', 'Eternal Glacier'], r: 'l', preco: g(120),
    tab: { tinta: '#9fe4ff', modo: 'multiply', plat: ['#f2fbff', '#bfe6f7', '#86c2e0'], borda: '#e8fbff', brilho: '#6fd8ff', cena: 'hue-rotate(-40deg) saturate(.8) brightness(1.05)', friso: 'hue-rotate(-50deg) saturate(.6) brightness(1.1)' } },
  { id: 'tab-fogo', tipo: 'tabuleiro', n: ['Forja de Áries', 'Aries Forge'], r: 'l', preco: g(120),
    tab: { tinta: '#ff8a5a', modo: 'multiply', plat: ['#ffd6b8', '#f0875a', '#a8422a'], borda: '#ffcf7a', brilho: '#ff5a2a', cena: 'hue-rotate(-115deg) saturate(1.5) brightness(.9)', friso: 'hue-rotate(-120deg) saturate(1.8) brightness(.9)' } },
  { id: 'tab-rosa', tipo: 'tabuleiro', n: ['Quartzo de Libra', 'Libra Quartz'], r: 'l', preco: g(120),
    tab: { tinta: '#ffa8d8', modo: 'multiply', plat: ['#ffe6f4', '#f2b4d8', '#c77aa8'], borda: '#fff0f8', brilho: '#ff7ac8', cena: 'hue-rotate(50deg) saturate(1.2)', friso: 'hue-rotate(40deg) saturate(1.3)' } },
  { id: 'tab-abismo', tipo: 'tabuleiro', n: ['Abismo de Peixes', 'Pisces Abyss'], r: 'l', preco: g(150),
    tab: { tinta: '#4f7cff', modo: 'multiply', plat: ['#6d8fe0', '#3a56b0', '#1e2c6a'], borda: '#9fd0ff', brilho: '#4fb0ff', cena: 'hue-rotate(-20deg) saturate(1.3) brightness(.75)', friso: 'hue-rotate(-30deg) saturate(1.5) brightness(.7)' } },
  { id: 'tab-obsidiana', tipo: 'tabuleiro', n: ['Obsidiana Abissal', 'Abyssal Obsidian'], r: 'l', preco: g(150),
    tab: { tinta: '#6a4a9a', modo: 'multiply', plat: ['#5a4680', '#36285a', '#1c1430'], borda: '#c79cff', brilho: '#a45cff', cena: 'saturate(1.2) brightness(.6) contrast(1.1)', friso: 'brightness(.45) saturate(1.4) hue-rotate(20deg)' } },
  // exclusivo: primeira sequência de 7 dias seguidos
  { id: 'tab-aurora', tipo: 'tabuleiro', n: ['Aurora Eterna', 'Eternal Aurora'], r: 'l', preco: null, exclusivo: 'seq7',
    tab: { tinta: '#a8f5e4', modo: 'multiply', plat: ['#f2fffb', '#b4ece6', '#7ab8d8'], borda: '#ecfff8', brilho: '#7affd8', cena: 'hue-rotate(-30deg) saturate(1.25) brightness(1.02)', friso: 'saturate(.45) brightness(1.3) hue-rotate(-30deg)' } },
];

/**
 * Campeões do duelo: quem representa você na tela de VS antes da partida (Campanha e Ranqueada), com animação de apresentação.
 * "Automático" (grátis) = a criatura mais forte do seu deck. Os outros: 2 por signo, a lendária do signo (25) e mais uma.
 */
export const CAMPEAO_AUTO = 'camp-auto';
/** O segundo campeão de cada signo (o primeiro é sempre a carta 25). */
export const SEGUNDO_CAMPEAO: Readonly<Record<Signo, '24' | '22'>> = {
  aries: '22', touro: '22', gemeos: '24', cancer: '24', leao: '24', virgem: '24',
  libra: '24', escorpiao: '22', sagitario: '24', capricornio: '22', aquario: '24', peixes: '24',
};
export const CAMPEOES: readonly ItemVisual[] = [
  { id: CAMPEAO_AUTO, tipo: 'duelo', n: ['Automático', 'Automatic'], r: 'c', preco: null },
  ...ORDER.flatMap((s): ItemVisual[] => [
    { id: `camp-${s}25`, tipo: 'duelo', n: ['', ''], r: 'l', preco: g(60), cid: `${s}25`, signo: s },
    { id: `camp-${s}${SEGUNDO_CAMPEAO[s]}`, tipo: 'duelo', n: ['', ''], r: 'e', preco: g(35), cid: `${s}${SEGUNDO_CAMPEAO[s]}`, signo: s },
  ]),
];

/** Cenários de duelo da primeira versão (retirados): quem comprou recebe a moeda de volta. */
const DUELOS_ANTIGOS: Record<string, { m: Moeda; v: number }> = {
  'duelo-supernova': p(1500), 'duelo-nebulosa': p(1500), 'duelo-aurora': g(80), 'duelo-eclipse': g(80), 'duelo-lua-sangue': g(100), 'duelo-abismo': g(100),
};
/** Avatares da primeira versão (a arte das cartas), trocados pelos Retratos Celestiais: quem comprou recebe a moeda de volta. */
for (const sg of ORDER) Object.assign(DUELOS_ANTIGOS, { [`av-${sg}25`]: g(40), [`av-${sg}24`]: g(25), [`av-${sg}23`]: p(700) });
/** Campeões que saíram da Loja (ficaram 2 por signo): o 24 custava 35 Gemas e o 22, 900 de Poeira. */
for (const sg of ORDER) {
  if (SEGUNDO_CAMPEAO[sg] === '22') DUELOS_ANTIGOS[`camp-${sg}24`] = g(35);
  else DUELOS_ANTIGOS[`camp-${sg}22`] = p(900);
}
/** Moedas a devolver pelos cenários e avatares antigos que estão no salvo. */
export function reembolsoAntigo(raw: unknown): { poeira: number; gemas: number } {
  const r = { poeira: 0, gemas: 0 };
  const tem = (raw as { tem?: unknown } | null)?.tem;
  if (Array.isArray(tem)) for (const id of new Set(tem)) { const x = typeof id === 'string' ? DUELOS_ANTIGOS[id] : undefined; if (x) r[x.m] += x.v; }
  return r;
}

/**
 * Avatares: o Retrato Celestial de cada signo (arte própria, por Gemas) e, no fim, o medalhão de cada signo.
 * Medalhão: grátis só o dos signos que você já joga (o do começo e os dos seus decks); os outros, por Poeira.
 */
export const PRECO_MEDALHAO = 300;
/** Retratos Celestiais (avatar com arte própria, não a da carta): arte em ui/img/avatares/av-ret-<signo>.webp. */
export const RETRATOS_PRONTOS: readonly Signo[] = ORDER;
export const PRECO_RETRATO = 40;
export const AVATARES: readonly ItemVisual[] = [
  ...RETRATOS_PRONTOS.map((s): ItemVisual => ({ id: `av-ret-${s}`, tipo: 'avatar', n: ['Retrato Celestial', 'Celestial Portrait'], r: 'l', preco: g(PRECO_RETRATO), signo: s })),
  ...ORDER.map((s): ItemVisual => ({ id: `av-sg-${s}`, tipo: 'avatar', n: ['Medalhão', 'Medallion'], r: 'c', preco: p(PRECO_MEDALHAO), signo: s })),
  // exclusivo: convidar 3 amigos (com moldura animada)
  { id: 'av-embaixador', tipo: 'avatar', n: ['Embaixador Cósmico', 'Cosmic Ambassador'], r: 'l', preco: null, exclusivo: 'convite3' },
];

/**
 * Efeitos de Vitória: o que cai sobre o lado de quem perdeu no fim da partida (o do vencedor).
 * O Racho (grátis) é o efeito de sempre; os outros são vídeos (img/efeitos/<id>.webm) e custam Gemas.
 */
export const EFEITO_PADRAO = 'fx-racha';
export const EFEITOS: readonly ItemVisual[] = [
  { id: EFEITO_PADRAO, tipo: 'final', n: ['Racho Clássico', 'Classic Crack'], r: 'c', preco: null },
  { id: 'fx-meteoro', tipo: 'final', n: ['Meteoro Estelar', 'Star Meteor'], r: 'e', preco: g(100), atraso: 3000 },
  { id: 'fx-gelo', tipo: 'final', n: ['Prisão de Gelo', 'Ice Prison'], r: 'e', preco: g(100), atraso: 1300 },
  { id: 'fx-julgamento', tipo: 'final', n: ['Julgamento Celeste', 'Celestial Judgment'], r: 'l', preco: g(150), atraso: 4200 },
  { id: 'fx-buraco', tipo: 'final', n: ['Buraco Negro', 'Black Hole'], r: 'l', preco: g(150), atraso: 1200 },
];

/**
 * Emoticons da arena (o balão de chat da partida). Todo mundo começa com os 6 básicos; os outros (memes animados com
 * personagens) são comprados na Loja. O jogador deixa até 6 escolhidos para usar na partida.
 */
export const MAX_EMOTES = 6;
export const EMOTES: readonly ItemVisual[] = [
  { id: 'em-ola', tipo: 'emote', n: ['Olá!', 'Hi!'], r: 'c', preco: null, emoji: '👋' },
  { id: 'em-boa', tipo: 'emote', n: ['Boa jogada!', 'Nice play!'], r: 'c', preco: null, emoji: '👍' },
  { id: 'em-haha', tipo: 'emote', n: ['Haha!', 'Haha!'], r: 'c', preco: null, emoji: '😂' },
  { id: 'em-uau', tipo: 'emote', n: ['Uau!', 'Wow!'], r: 'c', preco: null, emoji: '😮' },
  { id: 'em-grr', tipo: 'emote', n: ['Grrr!', 'Grrr!'], r: 'c', preco: null, emoji: '😤' },
  { id: 'em-gg', tipo: 'emote', n: ['Bom jogo!', 'Good game!'], r: 'c', preco: null, emoji: '🤝' },
  // animados (vídeo em img/emotes/<id>.webm), com personagens do jogo
  { id: 'em-carneiro', tipo: 'emote', n: ['Vitória!', 'Victory!'], r: 'e', preco: g(50), emoji: '🐏' },
  { id: 'em-caranguejo', tipo: 'emote', n: ['Buááá!', 'Waaah!'], r: 'e', preco: g(50), emoji: '😭' },
  { id: 'em-leao', tipo: 'emote', n: ['Tranquilo', 'Too cool'], r: 'e', preco: g(50), emoji: '😎' },
  { id: 'em-tempestade', tipo: 'emote', n: ['Que raiva!', 'So mad!'], r: 'e', preco: g(50), emoji: '😡' },
  { id: 'em-peixes', tipo: 'emote', n: ['Amei!', 'Love it!'], r: 'e', preco: g(50), emoji: '😍' },
  { id: 'em-escorpiao', tipo: 'emote', n: ['Muahaha!', 'Mwahaha!'], r: 'e', preco: g(50), emoji: '😈' },
];
export const EMOTES_BASICOS: readonly string[] = EMOTES.filter(e => !e.preco).map(e => e.id);

export const VISUAIS: readonly ItemVisual[] = [...TABULEIROS, ...AVATARES, ...CAMPEOES, ...EFEITOS, ...EMOTES];
const POR_ID = new Map(VISUAIS.map(i => [i.id, i]));
export const itemVisual = (id: string): ItemVisual | undefined => POR_ID.get(id);

export const PADRAO: Record<Exclude<TipoVisual, 'emote'>, string> = { tabuleiro: 'tab-classico', avatar: '', duelo: CAMPEAO_AUTO, final: EFEITO_PADRAO };

/** O que o jogador tem e está usando. avatar '' = medalhão do signo do deck. */
export interface EstadoVisual { tem: string[]; tabuleiro: string; avatar: string; duelo: string; final: string; emotes: string[] }
export const visualPadrao = (): EstadoVisual => ({ tem: [], ...PADRAO, emotes: [...EMOTES_BASICOS] });

/** Confere o que veio salvo (itens que não existem mais saem). */
export function normalizarVisual(raw: unknown): EstadoVisual {
  const v = visualPadrao();
  if (!raw || typeof raw !== 'object') return v;
  const r = raw as Partial<EstadoVisual>;
  // guarda o que foi comprado e os exclusivos ganhos (os grátis não precisam ficar na lista)
  if (Array.isArray(r.tem)) v.tem = [...new Set(r.tem.filter(id => typeof id === 'string' && (POR_ID.get(id)?.preco || POR_ID.get(id)?.exclusivo)))];
  const ok = (id: unknown, t: TipoVisual) => typeof id === 'string' && POR_ID.get(id)?.tipo === t && ((!POR_ID.get(id)!.preco && !POR_ID.get(id)!.exclusivo) || v.tem.includes(id));
  // medalhão que já estava em uso quando todos eram grátis: continua seu
  if (typeof r.avatar === 'string' && r.avatar.startsWith('av-sg-') && POR_ID.has(r.avatar) && !v.tem.includes(r.avatar)) v.tem.push(r.avatar);
  if (ok(r.tabuleiro, 'tabuleiro')) v.tabuleiro = r.tabuleiro!;
  if (ok(r.duelo, 'duelo')) v.duelo = r.duelo!;
  if (ok(r.final, 'final')) v.final = r.final!;
  // emoticons escolhidos: só os que são seus, sem repetir, até 6 (nenhum válido = os básicos)
  if (Array.isArray(r.emotes)) {
    const e = [...new Set(r.emotes.filter(id => ok(id, 'emote')))].slice(0, MAX_EMOTES);
    if (e.length) v.emotes = e;
  }
  if (r.avatar === '' || ok(r.avatar, 'avatar')) v.avatar = r.avatar ?? '';
  return v;
}

export function temVisual(p: Progresso, id: string): boolean {
  const i = POR_ID.get(id);
  return !!i && ((!i.preco && !i.exclusivo) || p.visual.tem.includes(id));
}

export type MotivoCompra = 'tem' | 'poeira' | 'gemas' | 'invalido';

export function podeComprar(p: Progresso, id: string): MotivoCompra | null {
  const i = POR_ID.get(id);
  if (!i) return 'invalido';
  if (temVisual(p, id)) return 'tem';
  if (i.exclusivo) return 'invalido';
  if (i.preco && p[i.preco.m] < i.preco.v) return i.preco.m;
  return null;
}

/** Compra (desconta a moeda) e já passa a usar o item. Devolve o mesmo progresso se não puder. */
export function comprarVisual(p0: Progresso, id: string): Progresso {
  if (podeComprar(p0, id)) return p0;
  const i = POR_ID.get(id)!;
  const p = structuredClone(p0);
  if (i.preco) p[i.preco.m] -= i.preco.v;
  p.visual.tem.push(id);
  return usarVisual(p, id);
}

/** Ganha (de graça) o medalhão dos signos que o jogador passou a jogar. Devolve o mesmo progresso se já tinha todos. */
export function ganharMedalhoes(p: Progresso, signos: readonly (Signo | null | undefined)[]): Progresso {
  const novos = [...new Set(signos)].filter((s): s is Signo => !!s && ORDER.includes(s)).map(s => `av-sg-${s}`).filter(id => !p.visual.tem.includes(id));
  if (!novos.length) return p;
  return { ...p, visual: { ...p.visual, tem: [...p.visual.tem, ...novos] } };
}

export function usarVisual(p0: Progresso, id: string): Progresso {
  const i = POR_ID.get(id);
  if (!i || !temVisual(p0, id)) return p0;
  // emoticon: entra na lista dos escolhidos (até 6); se já está, sai (fica pelo menos 1)
  if (i.tipo === 'emote') {
    const e = p0.visual.emotes;
    if (e.includes(id)) return e.length > 1 ? { ...p0, visual: { ...p0.visual, emotes: e.filter(x => x !== id) } } : p0;
    if (e.length >= MAX_EMOTES) return p0;
    return { ...p0, visual: { ...p0.visual, emotes: [...e, id] } };
  }
  return { ...p0, visual: { ...p0.visual, [i.tipo]: id } };
}

/** Tabuleiro de um jogador da arena (bot): quase metade usa o clássico; os outros, um dos que estão à venda. */
/** Efeito de Vitória de um jogador da arena (bot): metade usa o Racho; os outros, um dos que estão à venda. */
export function efeitoDoBot(sorte: number): string {
  const pagos = EFEITOS.filter(e => e.preco);
  return sorte < 0.5 ? EFEITO_PADRAO : pagos[Math.floor(((sorte - 0.5) / 0.5) * pagos.length) % pagos.length].id;
}

export function tabuleiroDoBot(sorte: number): string {
  const pagos = TABULEIROS.filter(t => t.preco);
  return sorte < 0.45 ? 'tab-classico' : pagos[Math.floor(((sorte - 0.45) / 0.55) * pagos.length) % pagos.length].id;
}

/** Avatar de um jogador da arena (bot): uns usam o medalhão, outros o Retrato Celestial do signo (sempre o mesmo para o mesmo bot). */
export function avatarDoBot(signo: Signo, sorte: number): string {
  return sorte < 0.6 ? `av-sg-${signo}` : `av-ret-${signo}`;
}

/** Itens exclusivos de uma conquista. */
export const exclusivosDe = (motivo: 'seq7' | 'convite3') => [...TABULEIROS, ...AVATARES].filter(i => i.exclusivo === motivo);

/** Dá os exclusivos de uma conquista (uma vez só). Devolve os itens novos (vazio se já tinha). */
export function ganharExclusivo(p0: Progresso, motivo: 'seq7' | 'convite3'): { p: Progresso; novos: ItemVisual[] } {
  const novos = exclusivosDe(motivo).filter(i => !p0.visual.tem.includes(i.id));
  if (!novos.length) return { p: p0, novos };
  const p = structuredClone(p0);
  p.visual.tem.push(...novos.map(i => i.id));
  return { p, novos };
}
