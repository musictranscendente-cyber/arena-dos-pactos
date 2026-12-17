// Telas da coleção: escolha do signo inicial, coleção com fusão de cartas e pacotes.
import { baseCid, card, CARDS, cardsOfSign, comNivel, ECO_ID, NIVEL_MAX, nivelDe } from '../data/cards';
import { ARTE, artUrl } from '../data/arte';
import { RARITY } from '../data/raridades';
import type { Raridade, Signo } from '../data/schema';
import { ORDER, RACES } from '../data/signos';
import { T } from '../data/textos';
import { ic, sg as sgImg } from './icones';
import {
  CARTAS_PACOTE, CHANCES, copiasNoNivel, CUSTO_FUSAO, MAX_PACOTES, niveisQueTem, podeFundir, PRECO_PACOTE, PRECO_PACOTE_SIGNO, precoPacote, type Progresso,
} from '../meta/progresso';
import { cardHtml, habilidadesHtml } from './desenho';
import { ELEMENTO, nomeElemento } from '../data/signos';

function fecha(): string {
  return `<button class="m-fecha" data-act="hub" aria-label="${T.sair}" title="${T.sair}">✕</button>`;
}

/** Moedas do jogador (canto da tela). */
export function moedasHtml(p: Progresso): string {
  return `<span class="moedas"><span title="${T.poeira}">${ic('poeira')}<b>${p.poeira}</b></span><span title="${T.gemas}">${ic('gema')}<b>${p.gemas}</b></span></span>`;
}

/** Primeira vez: escolher o signo inicial (ganha as 30 cartas dele). */
export function inicialHtml(): string {
  const signs = ORDER.map(k => {
    const r = RACES[k];
    return `<button class="sign" data-act="inicial" data-r="${k}" style="--rc:${r.c}">`
      + `<span class="g">${sgImg(k)}</span><span class="sn">${r.n}</span><span class="sm">${nomeElemento(r.el)}, ${r.m}</span></button>`;
  }).join('');
  return `<div class="ov inicial"><div class="panel wide"><h2>${T.escolhaInicialTitulo}</h2><p>${T.escolhaInicialTexto}</p>`
    + `<div class="signs">${signs}</div></div></div>`;
}

export type OrdemColecao = 'padrao' | 'custo' | 'nome' | 'nivel' | 'rar' | 'atk' | 'hp';
export type MenuColecao = 'nivel' | 'rar' | 'tipo' | 'ordem';

export interface TelaColecao {
  /** 'deck': só as cartas do deck em uso. */
  filtro: Signo | 'todas' | 'deck';
  sel: string | null;
  msg: string;
  /** Filtros extras: nível (0 = todos), raridade e tipo. */
  nivel?: number;
  rar?: Raridade | 'todas';
  tipo?: 'todos' | 'unit' | 'spell';
  /** Busca pelo nome da carta. */
  busca?: string;
  /** Ordenação (padrão: as que dá para fundir primeiro). */
  ordem?: OrdemColecao;
  /** Menu suspenso aberto (Nível, Raridade, Tipo ou Ordenar). */
  menu?: MenuColecao;
  /** Explicação da fusão aberta (botão ⓘ). */
  ajuda?: boolean;
  /** Janela de confirmação da fusão aberta. */
  confirmar?: boolean;
  /** Carta que acabou de nascer de uma fusão (toca a animação uma vez). */
  fundiu?: string;
}

export const ORDEM_RAR: (Raridade | 'todas')[] = ['todas', 'c', 'r', 'e', 'l'];
const ORDEM_TIPO: ('todos' | 'unit' | 'spell')[] = ['todos', 'unit', 'spell'];
const ORDENS: OrdemColecao[] = ['padrao', 'custo', 'nome', 'nivel', 'rar', 'atk', 'hp'];
/** Próximo valor de cada filtro (cada toque no botão passa para o seguinte). */
export function proximoFiltro(t: TelaColecao, qual: 'nivel' | 'rar' | 'tipo'): TelaColecao {
  if (qual === 'nivel') return { ...t, nivel: ((t.nivel ?? 0) + 1) % (NIVEL_MAX + 1) };
  if (qual === 'rar') return { ...t, rar: ORDEM_RAR[(ORDEM_RAR.indexOf(t.rar ?? 'todas') + 1) % ORDEM_RAR.length] };
  return { ...t, tipo: ORDEM_TIPO[(ORDEM_TIPO.indexOf(t.tipo ?? 'todos') + 1) % ORDEM_TIPO.length] };
}

/** Escolhe um valor num menu suspenso (o valor vem do HTML como texto). */
export function escolherOpcao(t: TelaColecao, menu: MenuColecao, v: string): TelaColecao {
  const fecha = { ...t, menu: undefined };
  if (menu === 'nivel') { const n = Number(v); return n >= 0 && n <= NIVEL_MAX ? { ...fecha, nivel: n } : fecha; }
  if (menu === 'rar') return (ORDEM_RAR as string[]).includes(v) ? { ...fecha, rar: v as Raridade | 'todas' } : fecha;
  if (menu === 'tipo') return (ORDEM_TIPO as string[]).includes(v) ? { ...fecha, tipo: v as 'todos' | 'unit' | 'spell' } : fecha;
  return (ORDENS as string[]).includes(v) ? { ...fecha, ordem: v as OrdemColecao } : fecha;
}

/** Algum filtro além do signo está ligado (mostra o "Limpar filtros"). */
export function temFiltro(t: TelaColecao): boolean {
  return !!(t.nivel || (t.rar && t.rar !== 'todas') || (t.tipo && t.tipo !== 'todos') || t.busca?.trim() || (t.ordem && t.ordem !== 'padrao') || t.filtro !== 'todas');
}

export function limparFiltros(t: TelaColecao): TelaColecao {
  return { ...t, filtro: 'todas', nivel: 0, rar: 'todas', tipo: 'todos', busca: '', ordem: 'padrao', menu: undefined, sel: null, msg: '' };
}

/** Sem acento e em minúsculas (a busca acha "aries" em "Áries"). */
export const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const PESO_RAR: Record<Raridade, number> = { l: 0, e: 1, r: 2, c: 3 };

/** Cartas que aparecem na coleção com os filtros, a busca e a ordem escolhidos (cada nível que o jogador tem é uma entrada). */
export function entradasColecao(p: Progresso, t: TelaColecao, deck: readonly string[] = []): { id: string; n: number }[] {
  const nvF = t.nivel ?? 0, rarF = t.rar ?? 'todas', tipoF = t.tipo ?? 'todos', busca = semAcento(t.busca?.trim() ?? '');
  const doDeck = new Set(deck);
  const lista = t.filtro === 'todas' ? Object.keys(CARDS).filter(k => k !== ECO_ID)
    : t.filtro === 'deck' ? [...new Set(deck.map(baseCid))] : cardsOfSign(t.filtro);
  const bases = lista.filter(k => (rarF === 'todas' || CARDS[k].r === rarF) && (tipoF === 'todos' || CARDS[k].type === tipoF)
    && (!busca || semAcento(CARDS[k].name).includes(busca)));
  // cada nível que o jogador tem é uma carta separada (Basilisco Nv1 ×3 e Basilisco Nv2 ×1 são duas)
  const entradas: { id: string; n: number }[] = [];
  const mostra = (id: string) => (!nvF || nivelDe(id) === nvF) && (t.filtro !== 'deck' || doDeck.has(id));
  for (const k of bases) {
    const ids = niveisQueTem(p, k);
    if (ids.length) { for (const id of ids) if (mostra(id)) entradas.push({ id, n: copiasNoNivel(p, id) }); }
    else if (mostra(k)) entradas.push({ id: k, n: 0 });
  }
  // padrão: as que dá para fundir agora primeiro, depois as que têm par, as que tem e as que faltam
  const peso = (e: { id: string; n: number }) => (!e.n ? 3 : !podeFundir(p, e.id, nivelDe(e.id)) ? 0 : e.n >= 2 && nivelDe(e.id) < NIVEL_MAX ? 1 : 2);
  const padrao = (x: { id: string; n: number }, y: { id: string; n: number }) => ORDER.indexOf(card(x.id).race) - ORDER.indexOf(card(y.id).race)
    || card(x.id).cost - card(y.id).cost || baseCid(x.id).localeCompare(baseCid(y.id)) || nivelDe(y.id) - nivelDe(x.id);
  const atk = (id: string) => { const c = card(id); return c.type === 'unit' ? c.atk : -1; };
  const hp = (id: string) => { const c = card(id); return c.type === 'unit' ? c.hp : -1; };
  const ordem = t.ordem ?? 'padrao';
  const cmp: Record<OrdemColecao, (x: { id: string; n: number }, y: { id: string; n: number }) => number> = {
    padrao: (x, y) => peso(x) - peso(y) || padrao(x, y),
    custo: (x, y) => card(x.id).cost - card(y.id).cost || padrao(x, y),
    nome: (x, y) => card(x.id).name.localeCompare(card(y.id).name, 'pt-BR') || nivelDe(y.id) - nivelDe(x.id),
    nivel: (x, y) => nivelDe(y.id) - nivelDe(x.id) || padrao(x, y),
    rar: (x, y) => PESO_RAR[card(x.id).r] - PESO_RAR[card(y.id).r] || padrao(x, y),
    atk: (x, y) => atk(y.id) - atk(x.id) || padrao(x, y),
    hp: (x, y) => hp(y.id) - hp(x.id) || padrao(x, y),
  };
  return entradas.sort(cmp[ordem]);
}

/** Cartas diferentes que o jogador tem (cópias repetidas e níveis da mesma carta contam uma vez). */
export function cartasDiferentes(p: Progresso): number {
  return Object.keys(p.cartas).filter(k => k !== ECO_ID && niveisQueTem(p, k).length > 0).length;
}

function menuHtml(t: TelaColecao, m: MenuColecao, rotulo: string, valor: string, ops: [string, string][], atual: string, ligado: boolean): string {
  const aberto = t.menu === m;
  return `<div class="c-sel${aberto ? ' aberto' : ''}"><button class="c-aba c-ciclo${ligado ? ' on' : ''}" data-act="cmenu" data-m="${m}" aria-haspopup="listbox" aria-expanded="${aberto}">`
    + `${rotulo}: <b>${valor}</b><i class="c-seta" aria-hidden="true">▾</i></button>`
    + (aberto ? `<div class="c-menu" role="listbox">${ops.map(([v, n]) => `<button class="c-op${v === atual ? ' on' : ''}" role="option" aria-selected="${v === atual}" data-act="cop" data-m="${m}" data-v="${v}">${n}</button>`).join('')}</div>` : '')
    + '</div>';
}

/** `deck`: cartas do deck em uso (com o nível de cada cópia), para o filtro "No deck". */
export function colecaoHtml(p: Progresso, t: TelaColecao, deck: readonly string[] = []): string {
  const nvF = t.nivel ?? 0, rarF = t.rar ?? 'todas', tipoF = t.tipo ?? 'todos', ordem = t.ordem ?? 'padrao';
  const entradas = entradasColecao(p, t, deck);
  const tem = cartasDiferentes(p);
  const abas = (deck.length ? [`<button class="c-aba c-aba-deck${t.filtro === 'deck' ? ' on' : ''}" data-act="cfiltro" data-r="deck" title="${T.noDeck}">${ic('carta')} Deck</button>`] : [])
    .concat(`<button class="c-aba c-aba-todas${t.filtro === 'todas' ? ' on' : ''}" data-act="cfiltro" data-r="todas">${T.todas}</button>`)
    .concat(ORDER.map(k => `<button class="c-aba c-aba-sg${t.filtro === k ? ' on' : ''}" data-act="cfiltro" data-r="${k}" style="--rc:${RACES[k].c}" title="${RACES[k].n}" aria-label="${RACES[k].n}">${sgImg(k)}</button>`)).join('');
  const nomeTipo = (v: string) => (v === 'todos' ? T.todos : v === 'unit' ? T.criaturas : T.magiasTipo);
  const filtros = menuHtml(t, 'nivel', T.filtroNivel, nvF ? `${T.nv}${nvF}` : T.todos,
    [['0', T.todos], ...Array.from({ length: NIVEL_MAX }, (_, i) => [String(i + 1), `${T.nv}${i + 1} ${'★'.repeat(i + 1)}`] as [string, string])], String(nvF), !!nvF)
    + menuHtml(t, 'rar', T.filtroRaridade, rarF === 'todas' ? T.todas : NOMES_R[rarF], ORDEM_RAR.map(r => [r, r === 'todas' ? T.todas : NOMES_R[r]]), rarF, rarF !== 'todas')
    + menuHtml(t, 'tipo', T.filtroTipo, nomeTipo(tipoF), ORDEM_TIPO.map(v => [v, nomeTipo(v)]), tipoF, tipoF !== 'todos')
    + menuHtml(t, 'ordem', T.ordenar, T.ordens[ordem], ORDENS.map(o => [o, T.ordens[o]]), ordem, ordem !== 'padrao')
    + `<label class="c-busca"><span aria-hidden="true">🔍</span><input id="c-busca" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="${T.buscarCarta}" aria-label="${T.buscarCarta}" value="${(t.busca ?? '').replace(/"/g, '&quot;')}"></label>`
    + (temFiltro(t) ? `<button class="c-aba c-limpar" data-act="climpar">✕ ${T.limparFiltros}</button>` : '')
    + `<button class="c-aba c-info${t.ajuda ? ' on' : ''}" data-act="cajuda" aria-label="${T.comoFundir}" title="${T.comoFundir}">i</button>`;
  const cards = entradas.map(({ id, n }) => {
    const pode = n > 0 && !podeFundir(p, id, nivelDe(id));
    const cls = [n ? 'tenho' : 'bloq', t.sel === id ? 'sel' : '', pode ? 'fundivel' : ''].join(' ');
    // além do brilho verde, as que dá para fundir levam a etiqueta "⚡ Fundir"
    const html = cardHtml(card(id), card(id).cost, `data-act="ccarta" data-k="${id}" data-n="${n}" tabindex="0" role="button"${pode ? ` aria-label="${card(id).name}: ${T.fundivelTag}"` : ''}`, cls, id)
      .replace(/<img /g, '<img loading="lazy" decoding="async" ');
    const nova = n > 0 && p.novas.includes(baseCid(id)) ? `<span class="tag-nova">${T.novaTag}</span>` : '';
    return pode || nova ? html.replace(/<\/div>$/, `${pode ? `<span class="c-tag-fundir">⚡ ${T.fundivelTag}</span>` : ''}${nova}</div>`) : html;
  }).join('') || `<p class="m-dica c-vazio">${T.nenhumaCarta}${temFiltro(t) ? ` <button class="c-aba c-limpar" data-act="climpar">✕ ${T.limparFiltros}</button>` : ''}</p>`;
  const sel = t.sel;
  const det = sel ? detalheHtml(p, sel, t) : '';
  const ajuda = t.ajuda ? `<div class="c-ajuda" data-act="cajuda"><p><b>${T.comoFundir}</b></p><p>${T.fusaoAjuda}</p><p>${T.bonusNivel}</p><p>${T.precisaCopias}</p></div>` : '';
  const fundoMenu = t.menu ? '<div class="c-menu-fundo" data-act="cmenu-fecha"></div>' : '';
  return `<div class="ov montar gal colecao colecao2 cosmo-fundo${sel ? ' com-sel' : ''}"><div class="panel wide painel-cosmico"><div class="c-esq"><div class="m-fixo">`
    + `<div class="gtop c-topo"><h2 class="titulo-faixa"><span class="c-ic" aria-hidden="true">${ic('carta')}</span>${T.colecao} <small>${tem}/360</small></h2><span class="m-topo-bts">${moedasHtml(p)}${sel ? '' : fecha()}</span></div>`
    + `<div class="c-abas c-signos">${abas}</div>${fundoMenu}<div class="c-abas c-filtros">${filtros}</div>`
    + (sel ? '' : `<p class="m-dica c-dica"><i aria-hidden="true">✦</i> ${t.msg || T.toqueColecao} <small class="c-qtd">${T.colecaoContagem(entradas.length)}</small></p>`) + '</div>'
    + `<div class="m-corpo"><div class="ggrid">${cards}</div></div></div>${det}${ajuda}</div></div>`;
}

/** Atributos que mudam entre dois níveis da mesma carta (ataque/vida da criatura ou o valor da magia). */
function atributosHtml(id: string): string {
  const c = card(id);
  if (c.type === 'unit') return `<span class="c-at"><i>${ic('ataque')}</i>${c.atk}</span><span class="c-at"><i>${ic('vida')}</i>${c.hp}</span>`;
  // magia: mostra o que muda com o nível (efeito, bônus do fortalecer ou o custo)
  const custo = `<span class="c-at"><i>${ic('mana')}</i>${c.cost}</span>`;
  if (c.sp === 'buff') return `<span class="c-at"><i>${ic('ataque')}</i>+${c.a}</span><span class="c-at"><i>${ic('vida')}</i>+${c.h}</span>`;
  if (c.sp === 'shield' || c.sp === 'poison' || c.sp === 'draw') return custo;
  return 'v' in c && typeof c.v === 'number' ? `<span class="c-at"><i>✨</i>${c.v}</span>` : custo;
}

/** Topo do painel: a criatura em pé respirando (como no tabuleiro) com custo, ataque e vida; sem arte, a carta. */
function figuraDetalhe(id: string): string {
  const c = card(id);
  if (!ARTE[baseCid(id)]) return `<div class="cd-carta">${cardHtml(c, c.cost, '', '', id)}</div>`;
  return `<div class="cd-carta cd-fig"><img class="cd-bicho" src="${artUrl(id, c.race, 'parado')}" alt="${c.name}" draggable="false"></div>`;
}

/** Painel da carta escolhida: detalhes completos e a fusão (Atual → Resultado → Cópias). */
function detalheHtml(p: Progresso, id: string, t: TelaColecao): string {
  const c = card(id), nv = nivelDe(id), n = copiasNoNivel(p, id), r = RACES[c.race];
  const outros = niveisQueTem(p, id).filter(x => x !== id).map(x => `<span class="c-nv"><b>${T.nv}${nivelDe(x)}</b>×${copiasNoNivel(p, x)}</span>`).join('');
  const info = `<div class="cd-info">`
    + `<p><span>${T.rotTipo}:</span> ${c.type === 'unit' ? T.tipoCriatura : T.tipoMagia}</p>`
    + `<p><span>${T.rotSigno}:</span> ${sgImg(c.race)} ${r.n} · ${ELEMENTO[r.el].i} ${nomeElemento(r.el)}</p>`
    + `<p><span>${T.rotAtributos}:</span> <b>${T.custo} ${c.cost}</b>${c.type === 'unit' ? ` · <b>⚔️ ${c.atk}</b> · <b>❤️ ${c.hp}</b>` : 'v' in c && typeof c.v === 'number' ? ` · <b>✨ ${c.v}</b>` : ''}</p>`
    + `<p><span>${T.rotRaridade}:</span> <b class="cd-rar" style="--rr:${RARITY[c.r].col}">${RARITY[c.r].n}</b> <b class="cd-nv">${T.nv}${nv} ${'★'.repeat(nv)}</b></p>`
    + `<p><span>${T.rotCopias}:</span> <b>${n ? `×${n}` : T.naoTem}</b>${outros ? ` <small>${T.outrosNiveis}</small> ${outros}` : ''}</p></div>`;
  const hab = `<div class="cd-hab"><h4>${c.type === 'unit' ? T.habilidades : T.tipoMagia}</h4>${habilidadesHtml(id)}</div>`;
  // fusão: regras reais (2 cópias do mesmo nível + Poeira; até o nível máximo)
  let fusao: string;
  if (n > 0) {
    let corpo: string;
    if (nv >= NIVEL_MAX) corpo = `<p class="cd-motivo">${T.nivelMaximo}</p>`;
    else {
      const prox = comNivel(id, nv + 1), custo = CUSTO_FUSAO[nv + 1], motivo = podeFundir(p, id, nv);
      const porque = motivo === 'copias' ? T.faltamCopias(2 - n) : motivo === 'poeira' ? T.faltaPoeira(custo - p.poeira) : '';
      corpo = `<div class="cd-fusao-linha">`
        + `<div class="cd-col"><small>${T.fusaoAtual}</small>${cardHtml(c, c.cost, '', '', id)}<span class="cd-ats">${atributosHtml(id)}</span></div>`
        + `<span class="cd-seta" aria-hidden="true">❯❯❯</span>`
        + `<div class="cd-col"><small>${T.fusaoResultado}</small>${cardHtml(card(prox), card(prox).cost, '', `depois${t.fundiu === prox ? ' nasceu' : ''}`, prox)}<span class="cd-ats sobe">${atributosHtml(prox)}</span></div>`
        + `<div class="cd-col cd-req"><small>${T.fusaoCopias}</small><b class="cd-qtd${n >= 2 ? ' ok' : ''}">${n} / 2</b>`
        + `<span class="cd-custo${p.poeira >= custo ? ' ok' : ''}">${T.fusaoCusto}: ✨ ${custo}</span>`
        + `<button class="btn go cd-fundir" data-act="cfundir" data-nv="${nv}" ${motivo ? 'disabled aria-disabled="true"' : ''}>${T.fusaoBotao}</button></div></div>`
        + `<p class="cd-motivo">${porque || '&nbsp;'}</p>`;
    }
    fusao = `<div class="cd-fusao"><h4>${T.fusaoTitulo}</h4>${corpo}</div>`;
  } else fusao = `<p class="cd-motivo">${T.precisaCopias}</p>`;
  const confirmar = t.confirmar && nv < NIVEL_MAX
    ? `<div class="cd-confirma" role="dialog" aria-modal="true"><div class="cd-confirma-caixa"><p>${T.confirmarFusao(c.name, nv, CUSTO_FUSAO[nv + 1])}</p>`
      + `<div class="cd-confirma-bts"><button class="btn rc" data-act="cfundir-nao">${T.cancelar}</button><button class="btn go" data-act="cfundir-ok" data-nv="${nv}">${T.confirmar}</button></div></div></div>`
    : '';
  return `<aside class="c-det" style="--rc:${r.c}" aria-label="${c.name}"><div class="c-det-in">`
    + `<div class="cd-topo"><h3>${c.name}</h3><button class="m-fecha" data-act="cfechar" aria-label="${T.fechar}" title="${T.fechar}">✕</button></div>`
    + (t.msg ? `<p class="cd-msg">${t.msg}</p>` : '')
    + `<div class="cd-cima">${figuraDetalhe(id)}<div class="cd-txt">${info}${hab}</div></div>`
    + fusao + '</div>' + confirmar + '</aside>';
}

export const NOMES_R: Record<Raridade, string> = { c: RARITY.c.n, r: RARITY.r.n, e: RARITY.e.n, l: RARITY.l.n };

/** Loja de pacotes: vitrine que corre para os lados; tocar abre os detalhes; comprar pede confirmação. */
export interface TelaPacotes { aberto: Signo | 'estelar' | null; qtd: number; confirmar: boolean }

const signoDe = (id: Signo | 'estelar') => (id === 'estelar' ? undefined : id);

/** Arte do pacote: o signo usa a figura da lendária dele; o Estelar, uma estrela. */
function arteDoPacote(id: Signo | 'estelar'): string {
  if (id === 'estelar') return '<span class="pk-estrela">✦</span>';
  const cid = `${id}25`;
  return ARTE[cid] ? `<img src="${artUrl(cid, id, 'parado')}" alt="" draggable="false">` : sgImg(id, 'pk-estrela');
}

function nomePacote(id: Signo | 'estelar'): string {
  return id === 'estelar' ? T.pacoteEstelar : T.pacoteDe(RACES[id].n);
}

export function pacotesHtml(p: Progresso, tp: TelaPacotes): string {
  // Estelar em destaque no alto (faixa larga); os 12 de signo em quadradinhos, todos à vista
  const estelar = `<button class="pk-faixa" data-act="pver" data-r="estelar">`
    + `<span class="pk-faixa-img">${arteDoPacote('estelar')}</span>`
    + `<span class="pk-faixa-txt"><b>${T.pacoteEstelar}</b><small>${T.pacoteDesc(CARTAS_PACOTE)}</small></span>`
    + '<span class="pk-leque" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'
    + `<span class="pk-faixa-preco">✨ ${PRECO_PACOTE}</span><span class="btn go pk-faixa-bt">${T.comprar}</span></button>`;
  const quadros = ORDER.map(id => `<button class="pk-quad" data-act="pver" data-r="${id}" style="--rc:${RACES[id].c}" aria-label="${T.pacoteDe(RACES[id].n)}: ✨ ${PRECO_PACOTE_SIGNO}">`
    + `<span class="pk-quad-nome">${sgImg(id, 'pk-sg')}${RACES[id].n}</span><span class="pk-img">${arteDoPacote(id)}</span>`
    + `<span class="pk-quad-preco">✨ ${PRECO_PACOTE_SIGNO}</span></button>`).join('');
  const detalhe = tp.aberto ? pacoteDetalheHtml(p, tp) : '';
  return `<div class="ov tela-pacotes loja pacotes2 cosmo-fundo"><div class="panel wide pacotes painel-cosmico"><div class="gtop"><h2 class="titulo-faixa"><span class="pk-tit-ic" aria-hidden="true"><i></i><i></i><i></i></span>${T.pacotes}</h2><span class="m-topo-bts">${moedasHtml(p)}${fecha()}</span></div>`
    + estelar + `<p class="pk-sub pk-sub-signo"><i aria-hidden="true">◆</i>${T.pacotesSigno}: ${T.pacotesSignoDesc(CARTAS_PACOTE)}<i aria-hidden="true">◆</i></p>`
    + `<div class="pk-grade">${quadros}</div></div>${detalhe}</div>`;
}

/** Janela de compra: a mesma para os 12 signos e o Estelar; tudo vem do pacote escolhido. */
function pacoteDetalheHtml(p: Progresso, tp: TelaPacotes): string {
  const id = tp.aberto!, sg = signoDe(id), preco = precoPacote(sg);
  const max = Math.max(1, Math.min(MAX_PACOTES, Math.floor(p.poeira / preco)));
  const qtd = Math.max(1, Math.min(tp.qtd, max));
  const total = preco * qtd, pode = p.poeira >= total;
  const cor = sg ? RACES[sg].c : '#8a6ad8', glifo = sg ? RACES[sg].g : '✦';
  const lista = sg ? cardsOfSign(sg) : Object.keys(CARDS).filter(k => k !== ECO_ID);
  const chances = (['l', 'e', 'r', 'c'] as Raridade[]).map(r => {
    const n = lista.filter(k => CARDS[k].r === r).length;
    return `<div class="pk-ch-q" style="--rr:${RARITY[r].col}"><b>${(CHANCES[r] * 100).toFixed(0)}%</b><span>${NOMES_R[r]}</span><small>${T.cartasPossiveis(n)}</small></div>`;
  }).join('');
  const sobre = (sg ? T.sobreSigno(CARTAS_PACOTE, RACES[sg].n) : T.sobreEstelar(CARTAS_PACOTE)).map(x => `<li>${x}</li>`).join('');
  const conf = tp.confirmar
    ? `<div class="ov pk-conf"><div class="panel painel-cosmico" style="--rc:${cor}"><h3>${T.notificacao}</h3>`
      + `<div class="pk-conf-arte"><span class="pkj-glifo" aria-hidden="true">${glifo}</span>${arteDoPacote(id)}</div>`
      + `<p class="pk-conf-nome">${sg ? sgImg(sg) : ''}<b>${qtd}× ${nomePacote(id)}</b></p>`
      + `<p class="pk-sub">${T.nCartas(qtd * CARTAS_PACOTE)}</p>`
      + `<p class="pk-custa">${T.custa} <b>✨ ${total}</b> ${T.continuarPergunta}</p>`
      + `<p class="pk-conf-saldo"><span>${T.seuSaldo}: <b>✨ ${p.poeira}</b></span><span>${T.saldoDepois}: <b>✨ ${p.poeira - total}</b></span></p>`
      + `<div class="acts2 pk-conf-bts"><button class="btn rc" data-act="pcancela">${T.cancelar}</button><button class="btn go" data-act="pconfirma">${T.confirmar}</button></div></div></div>`
    : '';
  return `<div class="ov pk-det"><div class="panel wide pk-janela" style="--rc:${cor}">`
    + `<div class="pkj-topo"><span class="pkj-selo">${sg ? sgImg(sg) : glifo}</span><div class="pkj-tit"><h2>${nomePacote(id)}</h2><p>${sg ? T.pacotesSignoDesc(CARTAS_PACOTE) : T.pacoteDesc(CARTAS_PACOTE)}</p></div>`
    + `<button class="m-fecha" data-act="pfecha" aria-label="${T.sair}">✕</button></div>`
    + `<div class="pkj-meio"><div class="pkj-arte"><span class="pkj-glifo" aria-hidden="true">${glifo}</span>${arteDoPacote(id)}</div>`
    + `<div class="pkj-info"><section class="pkj-bloco"><h4>${T.chancesRaridade}</h4><div class="pk-chances">${chances}</div></section>`
    + `<section class="pkj-bloco pkj-sobre"><h4>ⓘ ${T.sobrePacote}</h4><ul>${sobre}</ul></section>`
    + '</div></div>'
    + `<div class="pkj-baixo">`
    + `<section class="pkj-bloco pkj-compra"><div class="pkj-qtd"><small>${T.quantidade}</small><div class="pk-qtd-linha">`
    + `<button class="btn rc pk-q" data-act="pmenos" ${qtd <= 1 ? 'disabled' : ''} aria-label="−">−</button><span class="pk-qn">${qtd}</span>`
    + `<button class="btn rc pk-q" data-act="pmais" ${qtd >= max ? 'disabled' : ''} aria-label="+">+</button><button class="btn rc pk-max" data-act="pmax" ${qtd >= max ? 'disabled' : ''}>${T.maximo}</button></div>`
    + `<div class="pkj-custos"><span><small>${T.custoUnitario}</small><b>✨ ${preco}</b></span><span><small>${T.custoTotal}</small><b class="pkj-total">✨ ${total}</b></span></div></div>`
    + `<div class="pkj-acao"><span class="pkj-saldo"><small>${T.seuSaldo}</small><b>✨ ${p.poeira}</b></span>`
    + `<button class="btn go pk-total" data-act="ppedir" ${pode ? '' : 'disabled'}>${T.comprar}</button>`
    + (pode ? '' : `<small class="pkj-falta">${T.semPoeira}</small>`) + '</div></section></div>'
    + `</div></div>${conf}`;
}

/** Cartas recebidas (pacote, prêmio): aparecem viradas e desviram uma a uma. */
const PESO_R: Record<Raridade, number> = { l: 0, e: 1, r: 2, c: 3 };

/** As cartas ganhas, da mais rara para a mais comum, com "NOVA!" na primeira vez que cada uma aparece. */
export function cartasGanhasHtml(cartas0: readonly string[], novas: readonly string[]): string {
  const cartas = [...cartas0].sort((a, b) => PESO_R[card(a).r] - PESO_R[card(b).r] || card(b).cost - card(a).cost);
  return cartas.map((k, i) => `<div class="rv-c rv-${card(k).r}" style="--i:${Math.min(i, 14)}" data-act="rv-zoom" data-k="${k}" role="button" tabindex="0" aria-label="${card(k).name}">${novas.includes(k) && cartas.indexOf(k) === i ? `<span class="rv-nova">${T.novaCarta}</span>` : ''}`
    + cardHtml(card(k), card(k).cost, '', '', k) + '</div>').join('');
}

/** Abertura do pacote antes de mostrar as cartas (só depois da compra confirmada). */
export function aberturaPacote(id: Signo | 'estelar'): string {
  const sg = signoDe(id), cor = sg ? RACES[sg].c : '#8a6ad8', glifo = sg ? RACES[sg].g : '✦';
  return `<div class="rv-abre" data-act="rv-pular" style="--rc:${cor}" aria-hidden="true"><span class="rv-abre-raios"></span>`
    + `<span class="rv-abre-pk"><span class="pkj-glifo">${glifo}</span>${arteDoPacote(id)}</span><span class="rv-abre-flash"></span></div>`;
}

export function revelarHtml(titulo: string, cartas: readonly string[], novas: readonly string[], extra = '', pacote?: Signo | 'estelar'): string {
  const lenda = cartas.find(c => CARDS[baseCid(c)]?.r === 'l' || CARDS[c]?.r === 'l');
  return `<div class="ov revela cosmo-fundo${pacote ? ' com-abertura' : ''}">${pacote ? aberturaPacote(pacote) : ''}<div class="panel wide painel-cosmico"><h2 class="titulo-faixa">${titulo}</h2>${extra ? `<p class="rv-extra">${extra}</p>` : ''}<div class="rv-cartas">${cartasGanhasHtml(cartas, novas)}</div>`
    + `<p class="rv-dica">${T.verCartaToque}</p>`
    // tirou uma lendária: botão para mostrar para os amigos (imagem com o código de convite)
    + `<div class="rv-bts">${lenda ? `<button class="btn rc rv-share" data-act="compartilhar-lenda" data-c="${lenda}">${ic('compartilhar', 'ic-bt')}${T.shareBt}</button>` : ''}<button class="btn go" data-act="rv-ok">${T.continuar}</button></div></div></div>`;
}

export { NIVEL_MAX };
