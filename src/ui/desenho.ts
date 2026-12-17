// Funções que montam o HTML de cada parte da tela (sem estado próprio).
import { card, cardsOfSign, CARDS, nivelDe } from '../data/cards';
import { ANIM, animUrl, ARTE, artUrl, CENTRO, escalaCampo, porte, type Tira } from '../data/arte';
import { RARITY } from '../data/raridades';
import type { Card, Signo } from '../data/schema';
import { currentSign, ELEMENTO, nomeElemento, ORDER, RACES } from '../data/signos';
import { cardText, KW, T } from '../data/textos';
import { pronta } from './precarga';
import { isRanged } from './projetil';
import { ic, sg as sgImg, sgUrl } from './icones';
import { escalaPalco } from './orientacao';
import { iconeSom } from './som';
import { costOf, effAtk, isValidTarget, type GameState, type Side, type Target } from '../engine';

export interface View {
  s: GameState;
  sel: number | null;
  /** Jogador pode agir (planejamento, sem animação rodando). */
  canAct: boolean;
  msg: string;
  active: Target[] | null;
  striking: Target[] | null;
  /** Há jogadas nesta rodada que podem ser desfeitas. */
  canUndo?: boolean;
  /** Botão Queimar ativo (carta selecionada, ou uma única magia preparada). */
  canBurn?: boolean;
  /** Carta aberta grande no meio de uma das metades da arena, para ler os detalhes. */
  zoom?: Zoom | null;
  /** Magias sem alvo já preparadas (k = posição na lista de jogadas, para devolver à mão). */
  preparadas?: { cid: string; k: number }[];
  /** Mostrar a mensagem de ajuda (só quando o jogador toca no ícone de informação). */
  info?: boolean;
  /** Dificuldade do bot (Partida Rápida), mostrada embaixo do nome do rival. */
  nivel?: string;
  /** Nome do adversário (Ranqueada); sem ele aparece "Rival de <signos>". */
  rival?: string;
  /** Tempo que falta na rodada (ms), quando há relógio (Ranqueada). */
  relogio?: number;
  /** Avatares (HTML) no lugar do medalhão do signo: o seu e o do rival. */
  avatarP?: string;
  avatarE?: string;
  /** Fim de partida: o lado de quem perdeu afunda, treme e racha ('anim'); depois fica parado assim ('fixo'). */
  fim?: 'anim' | 'fixo' | null;
  /** Efeito de Vitória que cai no lado de quem perdeu (vídeo de fundo preto, misturado com "screen"). */
  fxFim?: { src: string; lado: 'p' | 'e'; atraso: number };
  /** Emoticon que cada lado acabou de mandar (HTML do balão; some sozinho). */
  emoP?: string;
  emoE?: string;
  /** Painel de emoticons aberto: os botões (HTML) dos escolhidos. */
  chat?: string;
  /** Perguntando se o jogador quer mesmo desistir. */
  confirmaDesistir?: boolean;
}

export interface Zoom {
  cid: string;
  /** Lado da arena onde a carta aparece (o outro fica livre para tocar). */
  lado: Side;
  cost?: number;
  atk?: number;
  hp?: number;
}

/** Carta grande com a descrição completa: nome, arte, raridade, atributos e cada habilidade explicada. */
/** Número acima do original da carta fica verde; abaixo, vermelho. */
function compara(atual: number, original: number): string {
  return atual > original ? ' up' : atual < original ? ' down' : '';
}

/** Habilidades da carta explicadas (criatura: cada palavra-chave e o efeito ao entrar; magia: o efeito). */
export function habilidadesHtml(cid: string): string {
  const c = card(cid);
  if (c.type !== 'unit') return `<p class="z-magia"><b>✨ ${T.magia}</b> ${cardText(c)}</p>`;
  const habs = c.kw.map(k => `<li><b>${KW[k].i} ${KW[k].n}</b> ${KW[k].d}</li>`);
  if (c.on) habs.push(`<li><b>⭐ ${T.aoEntrar}</b> ${cardText({ ...c, kw: [] })}</li>`);
  return `<ul class="z-hab">${habs.length ? habs.join('') : `<li>${T.semHabilidade}</li>`}</ul>`;
}

export function zoomHtml(z: Zoom): string {
  const c = card(z.cid);
  const r = RACES[c.race];
  const img = ARTE[z.cid]
    ? `<img src="${artUrl(z.cid, c.race, 'parado')}" alt="">`
    : c.art ? `<img src="${c.art}" alt="">` : `<span class="z-emo">${c.e}</span>`;
  const corpo = c.type === 'unit'
    ? `<div class="z-st"><span class="z-a"><b class="a${compara(z.atk ?? c.atk, c.atk)}">${z.atk ?? c.atk}</b> ${T.ataque}</span><span class="z-h"><b class="h${compara(z.hp ?? c.hp, c.hp)}">${z.hp ?? c.hp}</b> ${T.vida}</span></div>`
      + habilidadesHtml(z.cid)
    : habilidadesHtml(z.cid);
  return `<div class="zoom lado-${z.lado} r-${c.r}" style="--rc:${r.c};--rr:${RARITY[c.r].col}" aria-live="polite">`
    + `<div class="z-topo"><span class="cost">${z.cost ?? c.cost}</span><span class="z-nome">${c.name}</span></div>`
    + elemHtml(c)
    + `<div class="z-arte">${img}${sgImg(c.race, 'z-sg')}</div>`
    + `<div class="z-rar">${gemaHtml(c)}${RARITY[c.r].n} · ${ELEMENTO[r.el].i} ${nomeElemento(r.el)}${z.cid !== 'eco' ? ` · <span class="z-nv">${T.nivelN(nivelDe(z.cid))} ${'★'.repeat(nivelDe(z.cid))}</span>` : ''}</div>${corpo}</div>`;
}

/** Diminui a variável de fonte `v` (1 → mínimo) enquanto `passou()` for verdade. */
function encolher(z: HTMLElement, v: string, passou: () => boolean, min = 0.55): void {
  let f = 1;
  z.style.setProperty(v, '1');
  while (passou() && f > min) { f = Math.round((f - 0.05) * 100) / 100; z.style.setProperty(v, String(f)); }
}

/**
 * Ajusta as cartas grandes depois de desenhar: o desenho é fixo (200×280) e
 * 1) as fontes do nome, da raridade e do texto diminuem até caber (sem cortar e sem rolar);
 * 2) a carta inteira muda de escala para caber no lugar (painel do lado ou meio da arena).
 */
export function ajustarZooms(root: ParentNode = document): void {
  // painel da carta na Coleção: desenho de largura fixa, escala inteira para caber no espaço
  root.querySelectorAll<HTMLElement>('.c-det-in').forEach(d => {
    d.style.removeProperty('zoom');
    const box = d.parentElement!;
    const k = Math.min(box.clientWidth / d.offsetWidth, box.clientHeight / d.offsetHeight, 1.5);
    d.style.setProperty('zoom', String(Math.max(0.4, Math.floor(k * 1000) / 1000)));
  });
  root.querySelectorAll<HTMLElement>('.zoom').forEach(z => {
    z.style.removeProperty('zoom');
    const nome = z.querySelector<HTMLElement>('.z-nome'), rar = z.querySelector<HTMLElement>('.z-rar');
    const corpo = z.querySelector<HTMLElement>('.z-hab, .z-magia');
    if (nome) encolher(z, '--zn', () => nome.offsetHeight > 36, 0.7);
    if (rar) encolher(z, '--zr', () => rar.scrollWidth > rar.clientWidth + 1, 0.6);
    if (corpo) encolher(z, '--zt', () => corpo.scrollHeight > corpo.clientHeight + 1, 0.5);
    const painel = z.closest<HTMLElement>('.m-detalhe');
    if (painel) {
      const cs = getComputedStyle(painel);
      const w = painel.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const h = painel.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const k = Math.max(0.3, Math.min(w / 200, h > 40 ? h / 280 : w / 200, 1.7));
      z.style.setProperty('zoom', String(Math.round(k * 1000) / 1000));
    } else {
      const box = z.closest<HTMLElement>('#app') ?? document.body;
      const k = Math.min(1, (box.clientWidth * 0.24) / 200, (box.clientHeight * 0.62) / 280);
      z.style.setProperty('--zk', String(Math.round(k * 1000) / 1000));
    }
  });
}

function artOrEmoji(c: Card, cid?: string): string {
  if (cid && ARTE[cid]) return `<img class="art" src="${artUrl(cid, c.race, 'parado')}" alt="">`;
  return c.art ? `<img class="art" src="${c.art}" alt="">` : `<span class="emo">${c.e}</span>`;
}

/** Figura da criatura no campo: arte com pose parada/ataque, ou o emoji enquanto não houver arte. */
/** Fase da animação parada, contínua entre redesenhos (cada criatura numa fase diferente). */
const IDLE_S = 3.6;
const BOB_S = 2.3;
function idlePhase(uid: number): string {
  const t = Date.now() / 1000;
  return `--ph:-${((t + uid * 0.77) % IDLE_S).toFixed(2)}s;--pb:-${((t + uid * 0.41) % BOB_S).toFixed(2)}s`;
}

/** Duração do ataque animado: os dois quadros da Batalha (avanço + golpe), ver PAUSE em app.ts. */
export const ATK_MS = { start: 900, strike: 900 };

function tiraHtml(src: string, t: Tira, base: number, extra: string, cls: string): string {
  // data-fk: cada pose é sempre o mesmo elemento (o redesenho nunca troca a imagem de uma pela da outra)
  return `<span class="spr ${cls}" data-fk="${cls.split(' ')[0]}" style="--n:${t.n};--fw:${t.w / base};--fh:${t.h / base};--ax:${t.ax};--by:${t.by};${extra}">`
    + `<img src="${src}" decoding="sync" alt=""></span>`;
}

/** Fator de tamanho (--s) da figura no campo, para cartas com arte; null = emoji. */
/** No computador (tela ampliada) as tiras animadas (120px) ficam borradas: usa a imagem parada, que tem o dobro de resolução. */
const tiraAnimada = (cid: string): boolean => !!ANIM[cid] && !(escalaPalco() > 1.25 && ARTE[cid]);

function escalaFig(c: Card, cid: string): number | null {
  const an = tiraAnimada(cid) ? ANIM[cid] : undefined, ar = ARTE[cid];
  if (an) return escalaCampo((an.s ?? 1) * porte(cid, c.cost, c.r));
  if (ar) return escalaCampo((ar[2] ?? 1) * porte(cid, c.cost, c.r));
  return null;
}

function figHtml(c: Card, cid: string, cell: { atk: boolean; strike: boolean }, uid: number): string {
  const an = tiraAnimada(cid) ? ANIM[cid] : undefined;
  if (an) {
    const base = an.idle.h;
    // centro visível do desenho no meio da casa (na horizontal); os pés ficam logo acima dos números
    const ox = CENTRO[cid]?.[0] ?? 0;
    const sz = `--s:${escalaFig(c, cid)};--ox:${ox}`;
    const urlAtk = animUrl(cid, c.race, 'ataque');
    // as duas tiras (respirando e golpe) ficam sempre dentro da figura e só a visível muda: trocar uma imagem
    // por outra no celular deixa a criatura em branco por um instante (piscava, principalmente na virada da rodada)
    const pronto = pronta(urlAtk);
    const atacando = pronto && (cell.atk || cell.strike);
    const ph = ((Date.now() / 1000 + uid * 0.77) % 3).toFixed(2);
    const idle = tiraHtml(animUrl(cid, c.race, 'idle'), an.idle, base, `--pa:-${ph}s`, atacando ? (cell.strike ? 'idle oculta volta' : 'idle oculta') : 'idle');
    // o golpe continua do ponto certo quando a tela é redesenhada no quadro do golpe
    // (a tira do golpe entra na figura mesmo antes de carregar, escondida: assim a figura nunca precisa ser trocada)
    const golpe = tiraHtml(urlAtk, an.ataque, base, `--pa:${cell.strike ? -ATK_MS.start : 0}ms`, atacando ? 'ataque' : 'ataque espera');
    return `<span class="fig has-anim" data-fk="${uid}:${cid}" style="${sz}">${idle}${golpe}</span>`;
  }
  const ar = ARTE[cid];
  if (!ar) return `<span class="fig" data-fk="${uid}:${cid}:e" style="${idlePhase(uid)};--s:${porte(cid, c.cost, c.r)}">${artOrEmoji(c)}</span>`;
  // a pose parada define o lugar da figura; a de ataque (mais larga, o golpe vai para a frente)
  // fica por cima, deslocada para o corpo não sair do lugar
  const podeGolpear = pronta(artUrl(cid, c.race, 'ataque'));
  if (!podeGolpear) cell = { atk: false, strike: false };
  const mode = cell.strike ? 'gone volta' : cell.atk ? 'wind' : '';
  let h = `<img class="art parado ${mode}" decoding="sync" src="${artUrl(cid, c.race, 'parado')}" style="--rw:${ar[0]};${idlePhase(uid)}" alt="">`;
  // a pose de golpe fica sempre na figura (escondida quando não ataca, ou enquanto ainda carrega): trocar imagens pisca no celular
  h += `<img class="art ataque ${cell.strike ? '' : cell.atk ? 'late' : 'oculta'}" decoding="sync" src="${artUrl(cid, c.race, 'ataque')}" style="--rw:${ar[1]};--dx:${(ar[1] - ar[0]) / 2}" alt="">`;
  return `<span class="fig has-art" data-fk="${uid}:${cid}" style="${idlePhase(uid)};--s:${escalaFig(c, cid)}">${h}</span>`;
}

const HEART_MAX = 30;

function cellHtml(v: View, side: Side, l: number, d: number): string {
  const { s } = v;
  const raw = s[side].board[l][d];
  const u = raw && !(side === 'e' && raw.hidden) ? raw : null; // invocação secreta do rival não aparece
  const cls = ['cell', side === 'p' ? 'mine' : 'theirs'];
  if (d === 0) cls.push('front');
  if (v.canAct && v.sel !== null && isValidTarget(s, 'p', v.sel, { side, l, d })) cls.push('ok');
  const here = (ts: Target[] | null) => !!ts?.some(x => x.side === side && x.l === l && x.d === d);
  const pose = { atk: here(v.active), strike: here(v.striking) };
  if (pose.atk) cls.push('atk');
  if ((pose.atk || pose.strike) && u && isRanged(u.cid)) cls.push('ranged');
  if ((pose.atk || pose.strike) && u && tiraAnimada(u.cid)) cls.push('animated');
  if (pose.strike) cls.push('strike');
  // Ícone das magias que o jogador já preparou neste alvo (magia de fileira marca a fileira toda).
  const pend = s.p.queue
    .filter(q => {
      const c = card(q.cid);
      if (c.type === 'spell' && ['heal', 'draw', 'face'].includes(c.sp)) return false; // ficam no canto (preparadas)
      return q.tg.side === side && q.tg.l === l && ((c.type === 'spell' && c.sp === 'lane') || q.tg.d === d);
    })
    .map(q => card(q.cid).e).join('');
  let inner = '';
  if (u) {
    const c = card(u.cid);
    const atk = effAtk(s[side].board, l, u);
    const esc = escalaFig(c, u.cid);
    // habilidades e estados em fichas pequenas no canto de cima da casa, longe dos pés da criatura
    const fichas = [
      ...(u.shield ? ['<i class="f-escudo" title="${KW.escudo.n}">🛡️</i>'] : []),
      ...u.kw.filter(k => k !== 'escudo').map(k => `<i title="${KW[k].n}">${KW[k].i}</i>`),
      ...(c.type === 'unit' && c.on ? ['<i title="${T.efeitoChegada}">⭐</i>'] : []),
      ...(u.poison ? ['<i class="f-veneno" title="${T.envenenada}">🤢</i>'] : []),
    ];
    inner = `<div class="unit ${side === 'e' ? 'foe' : ''} r-${c.r}${esc ? ' com-arte' : ''}" style="--rc:${RACES[c.race].c}${esc ? `;--s:${esc}` : ''}">`
      + '<span class="aura"></span>'
      + (u.pending ? '<span class="pnd">⏳</span>' : '')
      // só a figura avança no ataque (o golpe): ataque, vida e habilidades ficam parados no lugar
      + `<span class="golpe">${figHtml(c, u.cid, pose, u.uid)}</span>`
      + (fichas.length ? `<span class="kws">${fichas.join('')}</span>` : '')
      + `<b class="a${compara(atk, c.type === 'unit' ? c.atk : atk)}">${atk}</b><b class="h${compara(u.hp, c.type === 'unit' ? c.hp : u.hp)}">${u.hp}</b></div>`;
  }
  const col = side === 'p' ? 3 - d : 5 + d;
  return `<div class="${cls.join(' ')}" style="grid-row:${l + 1};grid-column:${col};--z:${l + 1};--zd:${d}" id="c-${side}-${l}-${d}" data-act="cell" data-side="${side}" data-l="${l}" data-d="${d}">${inner}${pend ? `<span class="spell-mark">${pend}</span>` : ''}</div>`;
}

/** Imagem transparente de 1 ponto: o vídeo mostra isso enquanto carrega (sem o "play" cinza do Android). */
const POSTER_VAZIO = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

function boardHtml(v: View): string {
  const { s } = v;
  const pr = RACES[s.p.sign], er = RACES[s.e.sign];
  // quem perdeu: o lado dele desce, treme e racha (empate: os dois)
  const caiu = (side: Side) => s.phase === 'over' && v.fim && (s.result === 'draw' || (s.result !== null && s.result !== side));
  const fim = (['p', 'e'] as const).filter(caiu).map(x => ` desaba-${x}`).join('') + (v.fim === 'fixo' ? ' desabado' : '');
  // efeito do vencedor: o lado de quem perdeu só desce e racha quando o efeito "acerta" (--fx-atraso)
  const fx = v.fim && v.fxFim ? v.fxFim : undefined;
  let h = `<div class="board${fim}${fx ? ' com-fx' : ''}" style="--prc:${pr.c};--erc:${er.c}${fx ? `;--fx-atraso:${fx.atraso}ms` : ''}">`
    + (fx ? `<video class="fx-fim fx-${fx.lado}" src="${fx.src}" poster="${POSTER_VAZIO}" autoplay muted playsinline disablepictureinpicture preload="auto" aria-hidden="true"></video>` : '')
    + `<div class="plat mine" style="--rc:${pr.c};--sgimg:url('${sgUrl(s.p.sign)}')"><i class="racha"></i></div>`
    + `<div class="chasm"></div><div class="plat theirs" style="--rc:${er.c};--sgimg:url('${sgUrl(s.e.sign)}')"><i class="racha"></i></div>`;
  for (let l = 0; l < 3; l++) {
    for (let d = 0; d < 3; d++) h += cellHtml(v, 'p', l, d) + cellHtml(v, 'e', l, d);
  }
  return h + '</div>';
}

/** Nome dos signos de um lado: "Áries" ou, com deck montado, "Áries + Leão". */
export function nomeLado(H: GameState['p']): string {
  return H.sign2 ? `${RACES[H.sign].n} + ${RACES[H.sign2].n}` : RACES[H.sign].n;
}

function heroCard(s: GameState, side: Side, nivel?: string, rival?: string, avatar?: string, emo?: string): string {
  const H = s[side], r = RACES[H.sign];
  const hp = Math.max(0, H.hp);
  const pct = Math.min(100, (hp / HEART_MAX) * 100);
  const name = side === 'p' ? T.voce : rival ? rival.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`) : T.rivalDe(nomeLado(H));
  const sub = T.deck(H.deck.length) + (side === 'e' && nivel ? ` · <b class="nv-tag">${nivel}</b>` : '');
  const extra = side === 'e' ? `<span class="gem" title="Mana">${H.max}</span>` : '';
  return `<div class="hcard ${side === 'p' ? 'mine' : 'theirs'}" style="--rc:${r.c}">`
    + `<div class="medal">${avatar ?? sgImg(H.sign)}${H.sign2 ? `<i class="medal2" style="--rc2:${RACES[H.sign2].c}">${sgImg(H.sign2)}</i>` : ''}</div>`
    + (side === 'e' ? `<span class="maorival" title="${T.cartasNaMao(H.hand.length)}" aria-label="${T.cartasNaMao(H.hand.length)}"><i class="verso"></i><i class="verso"></i><b>${H.hand.length}</b></span>` : '')
    + (side === 'p' && s.phase !== 'over' ? `<button class="flagbtn" data-act="desistir" aria-label="${T.desistir}" title="${T.desistir}">${BANDEIRA}<span>${T.desistirCurto}</span></button>` : '')
    + `<div class="hinfo"><div class="hname">${name}</div><div class="hpbar${pct <= 30 ? ' low' : ''}"><i style="width:${pct}%"></i></div><div class="hsub">${sub}${extra}</div></div>`
    + `<div class="heart" id="hero-${side}">${hp}</div>`
    + (emo ? `<div class="emo-balao ${side}" aria-live="polite">${emo}</div>` : '') + '</div>';
}

/** Bandeira branca (desistir): mastro dourado e pano que tremula. */
const BANDEIRA = ic('bandeira', 'ic-flag');

function hudHtml(s: GameState, nivel?: string, rival?: string, avP?: string, avE?: string, emoP?: string, emoE?: string, chat?: string): string {
  // balão de chat: abre o painel com os emoticons escolhidos (até 6)
  const chatBt = s.phase !== 'over' ? `<button class="rotbtn chatbtn${chat ? ' on' : ''}" data-act="chat" aria-label="${T.vis.chat}" title="${T.vis.chat}" aria-expanded="${!!chat}">💬</button>` : '';
  return `<div class="hud">${heroCard(s, 'p', undefined, undefined, avP, emoP)}`
    + `<div class="vs"><span class="vs-bts"><button class="rotbtn" data-act="som" aria-label="${T.som}" title="${T.som}">${iconeSom()}</button>${chatBt}</span>${chat ? `<div class="chat-painel" role="menu">${chat}</div>` : ''}<span class="vsb">VS</span><span class="rd">${T.rodadaN(s.round)}<button class="infobtn" data-act="info" aria-label="${T.info}">i</button></span></div>`
    + `${heroCard(s, 'e', nivel, rival, avE, emoE)}</div>`;
}

function manaHtml(v: View): string {
  const P = v.s.p, n = Math.max(P.max, P.mana);
  let pips = '';
  for (let i = 0; i < n; i++) pips += `<i class="${i < P.mana ? (i >= P.max ? 'bonus' : 'on') : ''}"></i>`;
  return `<div class="manaorb" aria-label="Mana ${P.mana}/${P.max}"><div class="orbc"><b>${P.mana}</b><small>/${P.max}</small></div><span class="pips">${pips}</span></div>`;
}

/** Tempo da rodada na Ranqueada (ms). */
export const TEMPO_RODADA_MS = 40_000;

/** Barra do relógio da rodada (acima do botão Batalha). */
export function relogioHtml(resta: number): string {
  const seg = Math.max(0, Math.ceil(resta / 1000));
  const pct = Math.max(0, Math.min(100, (resta / TEMPO_RODADA_MS) * 100));
  return `<div class="relogio${seg <= 10 ? ' fim' : ''}" id="relogio" role="timer" aria-label="${T.tempoRestante(seg)}"><i style="width:${pct.toFixed(1)}%"></i><b>⏱ ${seg}s</b></div>`;
}

function actsHtml(v: View): string {
  return `<div class="acts">${v.relogio !== undefined ? relogioHtml(v.relogio) : ''}<button class="btn go" data-act="punch" title="${T.atalhos}" ${v.canAct ? '' : 'disabled'}><span class="ico">${ic('lutar', 'ic-bt')}</span>${T.batalha}<kbd class="tecla">${T.teclaEspaco}</kbd></button></div>`;
}

/** Voltar e queimar: logo à direita da mana. */
function actsEsqHtml(v: View): string {
  return `<div class="acts-esq"><button class="btn rc" data-act="recharge" title="Q" ${v.canBurn ? '' : 'disabled'}>${ic('fogo', 'ic-bt')}${T.queimarCurto}</button>`
    + `<button class="btn un" data-act="undo" ${v.canUndo ? '' : 'disabled'} title="${T.desfazer} (Z)">↩</button></div>`;
}

export function cardHtml(c: Card, cost: number, attrs = '', cls = '', cid?: string): string {
  const body = c.type === 'unit'
    ? `<span class="ck">${c.kw.map(k => KW[k].i).join('')}${c.on ? '⭐' : ''}</span><span class="st"><b class="a">${c.atk}</b><b class="h">${c.hp}</b></span>`
    : `<span class="sp">${cardText(c)}</span>`;
  return `<div class="card ${c.type === 'spell' ? 'spell' : ''} r-${c.r}${cid && nivelDe(cid) >= 5 ? ' nivel5' : ''} ${cls}" style="--rc:${RACES[c.race].c};--rr:${RARITY[c.r].col}" ${attrs}><span class="cost">${cost}</span>`
    + elemHtml(c)
    + `<span class="cart">${artOrEmoji(c, cid)}${sgImg(c.race, 'sg')}${cid && cid !== 'eco' ? estrelasHtml(nivelDe(cid)) : ''}</span>`
    + `${gemaHtml(c)}<span class="cn">${c.name}</span>${body}</div>`;
}

/** Estrelinhas do nível da carta (só a partir do nível 2). */
export function estrelasHtml(nv: number): string {
  return `<span class="nv nv-${nv}" title="${T.nivelN(nv)}" aria-label="${T.nivelN(nv)}"><b>${T.nv}${nv}</b>${'★'.repeat(nv)}</span>`;
}

/** Medalhão do elemento no canto de cima da carta. */
function elemHtml(c: Card): string {
  const el = RACES[c.race].el, E = ELEMENTO[el];
  return `<span class="elem el-${E.k}" title="${T.elemento}: ${el}" aria-label="${T.elemento}: ${el}">${E.i}</span>`;
}

/** Gema da raridade, entre a arte e o nome (cinza, azul, roxa, dourada). */
function gemaHtml(c: Card): string {
  return `<span class="gema" title="${RARITY[c.r].n}" aria-label="${RARITY[c.r].n}"><i></i></span>`;
}

function handHtml(v: View): string {
  const P = v.s.p;
  if (!P.hand.length) return `<div class="hand"><div class="empty">${T.semCartas}</div></div>`;
  return '<div class="hand">' + P.hand.map((h, i) => {
    const c = card(h.cid), cost = costOf(P, h.cid);
    const cls: string[] = [];
    if (v.sel === i) cls.push('sel');
    if (cost > P.mana) cls.push('poor');
    return cardHtml(c, cost, `data-act="hand" data-i="${i}" data-fk="h${h.hid}" tabindex="0" role="button"`, cls.join(' '), h.cid);
  }).join('') + '</div>';
}

/** Magias sem alvo preparadas: cartinhas paradas no canto do seu lado, até a Batalha (tocar devolve à mão). */
function preparadasHtml(v: View): string {
  if (!v.preparadas?.length) return '';
  return `<div class="preparadas">${v.preparadas.map(({ cid, k }) => {
    const c = card(cid);
    return `<button class="prep" data-act="desprep" data-k="${k}" title="${T.tocarParaVoltar}" style="--rc:${RACES[c.race].c}">`
      + `<span class="prep-e">${artOrEmoji(c, cid)}</span><span class="prep-n">${c.name}</span></button>`;
  }).join('')}</div>`;
}

export function gameHtml(v: View): string {
  return hudHtml(v.s, v.nivel, v.rival, v.avatarP, v.avatarE, v.emoP, v.emoE, v.chat)
    + `<div class="table">${boardHtml(v)}<div class="mid${v.info ? ' aberta' : ''}" aria-live="polite">${v.msg}</div>${preparadasHtml(v)}</div>`
    + `<div class="bottom">${manaHtml(v)}${actsEsqHtml(v)}${handHtml(v)}${actsHtml(v)}</div>`
    + (v.zoom ? zoomHtml(v.zoom) : '');
}

export function galleryHtml(sign: Signo, selected: string | null): string {
  const r = RACES[sign];
  const tabs = ORDER.map(k => `<button class="gtab ${k === sign ? 'on' : ''}" data-act="gal" data-r="${k}" style="--rc:${RACES[k].c}" aria-label="${RACES[k].n}">${sgImg(k)}</button>`).join('');
  const list = cardsOfSign(sign).sort((a, b) => CARDS[a].cost - CARDS[b].cost || (CARDS[a].type > CARDS[b].type ? 1 : -1));
  const cards = list.map(k => cardHtml(CARDS[k], CARDS[k].cost, `data-act="gcard" data-k="${k}" tabindex="0" role="button"`, selected === k ? 'sel' : '', k)).join('');
  // carta tocada: aberta grande no painel do lado (igual à Coleção e à Montagem)
  const lado = selected ? `<div class="m-detalhe">${zoomHtml({ cid: selected, lado: 'p' })}</div>` : `<p class="m-dica">${T.toqueCartaGaleria}</p>`;
  return `<div class="ov montar gal galeria"><div class="panel wide"><div class="m-fixo">`
    + `<div class="gtop"><h2 style="color:${r.c}">${sgImg(sign)} ${r.n}</h2><button class="btn rc" data-act="galback">${T.voltar}</button></div>`
    + `<div class="gtabs">${tabs}</div></div>`
    + `<div class="m-corpo"><div class="m-lado">${lado}</div><div class="ggrid">${cards}</div></div></div></div>`;
}

/** Classe de luz do cartão pelo elemento do signo (Fogo, Terra, Ar, Água). */
const LUZ_ELEMENTO: Record<string, string> = { Fogo: 'el-fogo', Terra: 'el-terra', Ar: 'el-ar', 'Água': 'el-agua' };

/**
 * Conhecer os Decks: os 12 signos em cartões iluminados pela cor do elemento, com a lendária do signo,
 * o medalhão, o nome, o elemento e a mecânica. O signo da temporada atual ganha o selo TEMPORADA.
 * Tocar num signo começa a partida com o deck inteiro dele (30 cartas) contra um signo aleatório.
 */
export function startHtml(now: Date): string {
  const cur = currentSign(now);
  const signs = ORDER.map((k, i) => {
    const r = RACES[k];
    const lenda = `${k}25`;
    const arte = CARDS[lenda] && ARTE[lenda] ? `<img class="s2-arte" src="${artUrl(lenda, k, 'parado')}" alt="" draggable="false" loading="lazy">` : '';
    return `<button class="sign2 ${LUZ_ELEMENTO[r.el] ?? ''}${k === cur ? ' temporada' : ''}" data-act="pick" data-r="${k}" style="--rc:${r.c};--i:${i}" aria-label="${r.n}: ${nomeElemento(r.el)}, ${r.m}">`
      + '<span class="s2-luz" aria-hidden="true"></span><span class="s2-part" aria-hidden="true"></span>'
      + (k === cur ? `<span class="s2-selo">${T.temporada}</span>` : '')
      + `<span class="s2-med">${sgImg(k)}</span>${arte}`
      + `<span class="s2-txt"><b class="s2-nome">${r.n}</b><small class="s2-el">${ELEMENTO[r.el].i} ${nomeElemento(r.el)}, ${r.m}</small></span>`
      + '<span class="s2-reflexo" aria-hidden="true"></span></button>';
  }).join('');
  return `<div class="ov conhecer conhecer2 cosmo-fundo"><div class="panel wide painel-cosmico">`
    + `<div class="cn-topo"><h2 class="titulo-faixa"><span class="cn-ic" aria-hidden="true">${ic('carta')}</span>${T.conhecerDecks}</h2>`
    // tudo cabe numa tela só: as 360 cartas e Como jogar ficam no alto, os 12 signos ocupam o resto
    + `<span class="cn-acoes"><button class="btn cn-360" data-act="gal" data-r="${cur}"><span aria-hidden="true">${ic('carta')}</span>${T.verCartas}</button>`
    + `<button class="btn rc cn-como" data-act="regras">${ic('regras', 'ic-bt')}${T.comoJogar}</button>`
    + `<button class="btn rc cn-voltar" data-act="hub">↩ ${T.voltar}</button></span></div>`
    + `<p class="cn-instr"><i aria-hidden="true">✦</i>${T.escolhaSigno}<i aria-hidden="true">✦</i></p>`
    + `<div class="cn-rolar"><div class="signs2">${signs}</div></div></div></div>`;
}

/** Pergunta antes de desistir, para não sair da batalha por um toque sem querer. */
export function desistirHtml(): string {
  return `<div class="ov"><div class="panel"><h2>${T.desistirPergunta}</h2><p>${T.desistirAviso}</p>`
    + `<div class="acts2"><button class="btn rc desiste" data-act="desistir-sim">${BANDEIRA}${T.desistirCurto}</button><button class="btn go" data-act="desistir-nao">${T.desistirNao}</button></div></div></div>`;
}

/** Um lado do resultado: os signos do deck, o nome e se venceu ou perdeu. */
function ladoFim(H: GameState['p'], estado: 'venceu' | 'perdeu' | 'empate'): string {
  const sgs = [H.sign, ...(H.sign2 && H.sign2 !== H.sign ? [H.sign2] : [])]
    .map(k => `<span class="fim2-sg" style="--rc:${RACES[k].c}">${sgImg(k)}</span>`).join('<i class="fim2-mais" aria-hidden="true">+</i>');
  const rot = estado === 'venceu' ? `<span class="fim2-ok" aria-hidden="true">✓</span>${T.fimVenceram}`
    : estado === 'perdeu' ? `${T.fimDerrotados}<span class="fim2-x" aria-hidden="true">✕</span>` : T.fimEmpataram;
  return `<div class="fim2-lado ${estado}"><div class="fim2-sgs">${sgs}</div><b class="fim2-deck">${nomeLado(H)}</b><small class="fim2-estado">${rot}</small></div>`;
}

export function endHtml(s: GameState, premio?: string, botoes?: string, cartas?: string, extra = ''): string {
  const res = s.result === 'p' ? 'vit' : s.result === 'draw' ? 'emp' : 'der';
  const t = res === 'vit' ? T.vitoria : res === 'emp' ? T.empate : T.derrota;
  // a frase só aparece quando conta algo a mais que os dois lados (desistência ou empate)
  const p = s.surrendered === 'p' ? T.voceDesistiu : s.surrendered === 'e' ? T.rivalDesistiu : res === 'emp' ? T.caíramJuntos : '';
  const eu = res === 'vit' ? 'venceu' : res === 'emp' ? 'empate' : 'perdeu';
  return `<div class="ov fim fim2 fim-${res}${cartas ? ' com-cartas' : ''}"><div class="panel painel-cosmico">`
    + '<span class="fim2-logo" role="img" aria-label="Cosmic Citadel"></span><span class="fim2-part" aria-hidden="true"></span>'
    + `<h2 class="fim2-titulo"><i class="fim2-louro" aria-hidden="true"></i><span>${t}</span><i class="fim2-louro d" aria-hidden="true"></i></h2>`
    // o foco é o jogador: só o seu lado e o que você ganhou (ou perdeu) em destaque
    + `<div class="fim2-duelo fim2-so-eu">${ladoFim(s.p, eu)}</div>`
    + (p ? `<p class="fim2-msg">${p}</p>` : '')
    // prêmio em destaque; as rodadas ficam numa linha pequena dentro da mesma caixa
    + `<div class="fim2-ganho">${premio ? `<small>${T.premio}</small><b class="fim-premio">${premio}</b>` : ''}<em>⏳ ${T.rodadasJogadas(s.round)}</em></div>`
    + (cartas ? `<div class="rv-cartas fim-cartas">${cartas}</div>` : '')
    + extra
    + `<div class="acts2 fim2-bts">${botoes ?? `<button class="btn go" data-act="again">${T.revanche}</button><button class="btn rc" data-act="menu">${T.menuPrincipal}</button>`}</div></div></div>`;
}
