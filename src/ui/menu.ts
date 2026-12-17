// Tela inicial (ilhas flutuantes com os modos de jogo) e a montagem de deck com 2 signos.
import { baseCid, card, CARDS, nivelDe } from '../data/cards';
import { ARTE, artUrl } from '../data/arte';
import type { Signo } from '../data/schema';
import { currentSign, nomeElemento, ORDER, RACES } from '../data/signos';
import { ic, sg as sgImg } from './icones';
import { estrelasDoMundo, MUNDOS } from '../meta/campanha';
import { iconeSom } from './som';
import icColecao from './img/hub/colecao-ic.webp';
import icPacotes from './img/hub/pacotes-ic.webp';
import icMissoes from './img/hub/missoes-ic.webp';
import icRegras from './img/hub/regras-ic.webp';
import arteConhecer from './img/hub/conhecer-arte.webp';
import arteCampanha from './img/hub/campanha-arte.webp';
import arteTorneio from './img/hub/torneio-arte.webp';
import arteMontar from './img/hub/montar-arte.webp';
import arteRapida from './img/hub/rapida-arte.webp';
import arteRanqueada from './img/hub/ranqueada-arte.webp';
import icVisual from './img/hub/loja-ic.webp';
import { avatarHtml } from './visual';
import { temporadaDe } from '../meta/ranking';

/** Ilustrações das ilhas da tela inicial (sem texto: o nome fica na placa, traduzível). */
const ARTES: Record<string, string> = {
  conhecer: arteConhecer, campanha: arteCampanha, torneio: arteTorneio,
  montar: arteMontar, rapida: arteRapida, ranqueada: arteRanqueada,
};
import { T } from '../data/textos';
import { cartasDisponiveis, contarCopias, DECK_SIZE, maxCopias, type DeckMontado, type Nivel } from '../engine';
import { cardHtml, zoomHtml } from './desenho';
import { moedasHtml, NOMES_R } from './colecao';
import { copiasNoNivel, copiasParaDeck, niveisQueTem, type Progresso } from '../meta/progresso';

/** Criatura de pé numa ilha (arte parada); `vira` espelha para ela olhar para a esquerda. */
/**
 * Atraso negativo de uma animação em loop calculado pelo relógio: o menu é redesenhado a cada janela que abre ou
 * fecha, e com um atraso fixo o movimento recomeçava (as ilhas e o céu davam um pulinho). Assim continua do ponto certo.
 */
const fase = (periodo: number, extra = 0): string => `-${((Date.now() / 1000 + extra) % periodo).toFixed(2)}s`;

/** Animações de apresentação dos campeões na tela de VS (img/campeoes/<id-da-carta>.webm: vídeo com fundo transparente). */
const APRESENTACAO = Object.fromEntries(Object.entries(import.meta.glob('./img/campeoes/*.webm', { eager: true, import: 'default', query: '?url' }) as Record<string, string>)
  .map(([k, v]) => [k.replace(/^.*\/|\.webm$/g, ''), v]));
/** O Safari não mostra o fundo transparente desse vídeo: lá o campeão fica parado. */
const SEM_VIDEO_TRANSPARENTE = typeof navigator !== 'undefined' && /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
/** Figura do campeão no VS: a animação de apresentação, se a carta tiver; senão, a criatura parada. */
export function campeaoFig(cid: string, cls = '', vira = false): string {
  const a = APRESENTACAO[cid];
  if (a && CARDS[cid] && !SEM_VIDEO_TRANSPARENTE) {
    // poster: a figura parada aparece na hora, enquanto o vídeo carrega (sem espaço vazio piscando)
    return `<video class="ilha-fig camp-anim ${cls}${vira ? ' vira' : ''}" src="${a}" poster="${artUrl(cid, CARDS[cid].race, 'parado')}" autoplay muted loop playsinline disablepictureinpicture preload="auto" aria-hidden="true"></video>`;
  }
  return criatura(cid, cls, vira);
}

export function criatura(cid: string, cls = '', vira = false): string {
  const c = CARDS[cid];
  if (!c || !ARTE[cid]) return '';
  return `<img class="ilha-fig ${cls}${vira ? ' vira' : ''}" src="${artUrl(cid, c.race, 'parado')}" alt="" draggable="false">`;
}

interface Ilha {
  act: string;
  nome: string;
  /** Posição do centro da ilha na tela (%) e largura relativa. */
  x: number; y: number; w: number;
  figs: string;
  breve?: boolean;
  cls?: string;
  sub?: string;
}

function ilhaHtml(i: Ilha, k: number): string {
  const arte = ARTES[i.act];
  if (arte) {
    return `<button class="ilha ilha-arte ${i.cls ?? ''}${i.breve ? ' breve' : ''}" data-act="${i.act}" style="--x:${i.x}%;--y:${i.y}%;--d:${fase(6, k * 1.3)}" aria-label="${i.nome}${i.sub ? `: ${i.sub}` : ''}${i.breve ? ` (${T.emBreve})` : ''}">`
      + `<img src="${arte}" alt="" draggable="false">`
      + `<span class="placa"><i class="pl-gema c" aria-hidden="true"></i><i class="pl-gema b" aria-hidden="true"></i><b>${i.nome}</b>${i.sub ? `<small>${i.sub}</small>` : ''}</span>`
      + (i.breve ? `<span class="cadeado" aria-hidden="true">${ic('cadeado')}<small>${T.emBreve}</small></span>` : '')
      + '</button>';
  }
  return `<button class="ilha ${i.cls ?? ''}${i.breve ? ' breve' : ''}" data-act="${i.act}" style="--x:${i.x}%;--y:${i.y}%;--w:${i.w};--d:${fase(6, k * 1.3)}" aria-label="${i.nome}${i.breve ? ` (${T.emBreve})` : ''}">`
    + `<span class="ilha-figs">${i.figs}</span><span class="ilha-rocha"><i></i></span>`
    + `<span class="placa"><i class="pl-gema c" aria-hidden="true"></i><i class="pl-gema b" aria-hidden="true"></i><b>${i.nome}</b>${i.sub ? `<small>${i.sub}</small>` : ''}</span>`
    + (i.breve ? `<span class="cadeado" aria-hidden="true">${ic('cadeado')}<small>${T.emBreve}</small></span>` : '')
    + '</button>';
}

/** Texto do jogador dentro do HTML (nome do deck): sem tags. */
export function esc(t: string): string {
  return t.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);
}

/** Nome curto de um deck montado: medalhão + "Áries + Leão". */
export function nomeDeckMontado(d: DeckMontado): string {
  if (d.nome?.trim()) return esc(d.nome.trim());
  return [...new Set(d.signos)].map(s => `${sgImg(s)} ${RACES[s].n}`).join(' + ');
}

/** Último dia da temporada do signo atual (dd/mm), para o painel do evento. */
function fimTemporada(now: Date): string {
  const fim = new Date(temporadaDe(now.getTime()).fim - 86400_000);
  return `${String(fim.getUTCDate()).padStart(2, '0')}/${String(fim.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function hubHtml(now: Date, deck: DeckMontado | null, prog: Progresso, alerta = false, nome = ''): string {
  const tem = currentSign(now);
  const avatar = deck ? deck.signos[0] : tem;
  // a ilha de montar deck usa um signo que não aparece em outra ilha nem no evento da temporada
  // disposição: 3 ilhas em cima (Conhecer, Campanha, Torneio) e 3 embaixo (Montar, Partida Rápida, Ranqueada)
  const ilhas: Ilha[] = [
    { act: 'conhecer', nome: T.conhecerDecks, sub: T.conhecerSub, x: 26, y: 40, w: .64, figs: criatura('peixes25') + criatura('gemeos25', 'peq', true) },
    { act: 'campanha', nome: T.campanha, sub: T.campSub, x: 50, y: 40, w: .64, figs: criatura('capricornio25') + criatura('capricornio22', 'peq', true) },
    { act: 'torneio', nome: T.torneio, sub: T.torneioSub, x: 74, y: 40, w: .58, breve: true, figs: criatura('sagitario25') },
    { act: 'montar', nome: T.montarDeck, sub: T.montarSubHub, x: 26, y: 75, w: .64, cls: 'deck', figs: '<span class="leque"><i></i><i></i><i></i></span>' + criatura(tem === 'aquario' ? 'cancer25' : 'aquario25', 'peq frente') },
    // Ranqueada no centro, em destaque (o modo principal); Partida Rápida à direita
    { act: 'ranqueada', nome: T.ranqueada, sub: T.ranqueadaSub, x: 50, y: 75, w: .86, cls: 'principal', figs: criatura('touro25') + criatura('escorpiao25', '', true) },
    { act: 'rapida', nome: T.partidaRapida, sub: T.rapidaSub, x: 74, y: 75, w: .6, figs: criatura('aries25') + criatura('leao25', '', true) },
  ];
  const r = RACES[avatar];
  const estrelasTotais = MUNDOS.reduce((t, sg) => t + estrelasDoMundo(prog, sg), 0), cartasTem = Object.keys(prog.cartas).length;
  return `<div class="hub hub-v2" style="--rc:${r.c}">`
    + `<div class="hub-ceu" style="animation-delay:${fase(80)}"></div><div class="hub-brilho"></div>`
    // portal de luz no chão, no centro (decoração, atrás dos modos)
    + '<div class="hub-portal" aria-hidden="true"><i></i></div>'
    // lateral direita: os 5 acessos secundários, um embaixo do outro (cada função tem um único acesso no menu)
    + `<nav class="hub-atalhos" aria-label="${T.menuPrincipal}">`
    + `<button class="hub-bt hub-bt-arte" data-act="colecao"><img src="${icColecao}" alt="" draggable="false"><b>${T.colecao}</b></button>`
    + `<button class="hub-bt hub-bt-arte" data-act="pacotes"><img src="${icPacotes}" alt="" draggable="false"><b>${T.pacotes}</b></button>`
    + `<button class="hub-bt hub-bt-arte hub-loja" data-act="loja"><img src="${icVisual}" alt="" draggable="false"><b>${T.vis.botao}</b></button>`
    + `<button class="hub-bt hub-bt-arte${alerta ? ' alerta' : ''}" data-act="missoes"><img src="${icMissoes}" alt="" draggable="false"><b>${T.missoes}</b>${alerta ? `<i class="hub-alerta" aria-label="${T.temPremio}">!</i>` : ''}</button>`
    + `<button class="hub-bt hub-bt-arte" data-act="regras"><img src="${icRegras}" alt="" draggable="false"><b>${T.comoJogar}</b></button></nav>`
    + `<div class="hub-titulo" role="img" aria-label="${T.titulo}"></div>`
    // canto de cima à direita: perfil, evento da temporada e o som
    + `<div class="hub-col dir"><div class="hub-perfil perfil-v3"><button class="medal medal-bt" data-act="config" aria-label="${T.config}" title="${T.config}">${avatarHtml(prog.visual.avatar, avatar, '', true)}<i class="medal-eng" aria-hidden="true"><svg viewBox="0 0 24 24"><defs><linearGradient id="eng-ouro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#f2c75a"/><stop offset="1" stop-color="#b9801f"/></linearGradient></defs><path fill="url(#eng-ouro)" stroke="#4a2c0a" stroke-width=".8" d="M13.7 2.6l.5 2.3a7.5 7.5 0 0 1 1.8.8l2-1.3 2.4 2.4-1.3 2a7.5 7.5 0 0 1 .8 1.8l2.3.5v3.4l-2.3.5a7.5 7.5 0 0 1-.8 1.8l1.3 2-2.4 2.4-2-1.3a7.5 7.5 0 0 1-1.8.8l-.5 2.3h-3.4l-.5-2.3a7.5 7.5 0 0 1-1.8-.8l-2 1.3-2.4-2.4 1.3-2a7.5 7.5 0 0 1-.8-1.8l-2.3-.5v-3.4l2.3-.5a7.5 7.5 0 0 1 .8-1.8l-1.3-2 2.4-2.4 2 1.3a7.5 7.5 0 0 1 1.8-.8l.5-2.3z"/><circle cx="12" cy="12" r="3.2" fill="#2a1660" stroke="#4a2c0a" stroke-width=".8"/></svg></i></button>`
    + `<div class="hub-nome"><span class="hub-nome-linha"><b>${nome ? esc(nome) : T.invocador}</b><button class="hub-edit" data-act="personalizar" aria-label="${T.vis.personalizar}" title="${T.vis.personalizar}">${ic('editar', 'ic-bt')}${T.vis.personalizar}</button></span><small>${deck ? nomeDeckMontado(deck) : T.semDeck}</small>`
    + `<span class="hub-linha"><span class="hub-stats"><span title="${T.estrelasCampanha}">${ic('trofeu')}<b>${estrelasTotais}★</b></span><span title="${T.cartasNaColecao}">${ic('carta')}<b>${cartasTem}/360</b></span></span>`
    + `${moedasHtml(prog)}</span></div></div>`
    + `<button class="hub-som" data-act="som" aria-label="${T.som}" title="${T.som}">${iconeSom()}</button></div>`
    // lateral esquerda: evento da temporada (a lendária do signo da vez, até quando vai a temporada)
    + `<button class="hub-evento hub-ev3 breve" data-act="evento" style="--rc:${RACES[tem].c}" aria-label="${T.eventoTemporada}: ${RACES[tem].n} (${T.emBreve})">`
    + `<span class="ev-fig">${criatura(tem + '25', 'mini')}</span><b>${T.eventoTemporada}</b>`
    + `<small class="ev-sg">${sgImg(tem)}<span>${RACES[tem].n}</span></small>`
    + `<small class="ev-quando">${T.ateData(fimTemporada(now))}</small><span class="ev-breve">${ic('cadeado')} ${T.emBreve}</span></button>`
    + ilhas.map(ilhaHtml).join('')
    + '</div>';
}

/** Aviso rápido no meio da tela (ex.: "Em breve!"). */
export function avisoHtml(txt: string): string {
  return `<div class="hub-aviso" role="status">${txt}</div>`;
}

/** Partida Rápida: escolhe a dificuldade do bot; mostra com qual deck você vai jogar. */
export function dificuldadeHtml(deck: DeckMontado | null, ultimo: Nivel): string {
  // cartão de cada dificuldade: cena com o ícone no pedestal, nome, filete e descrição; a última escolhida fica destacada
  const nv = (n: Nivel, icone: string) => `<button class="nivel n-${n}${n === ultimo ? ' ultimo' : ''}" data-act="nivel" data-n="${n}" aria-pressed="${n === ultimo}">`
    + `<span class="nv-cena"><span class="nv-ic">${icone}</span></span><span class="nv-part" aria-hidden="true"></span><b>${T.nivelNome[n]}</b><i class="nv-div" aria-hidden="true"></i><small>${T.nivelDesc[n]}</small>`
    + `<span class="nv-emb" aria-hidden="true">${icone}</span></button>`;
  const seu = deck
    ? `<p class="nv-deck"><span class="nv-deck-ic" aria-hidden="true"></span><span class="nv-deck-txt">${T.seuDeck}: <b>${nomeDeckMontado(deck)}</b></span><button class="btn rc mini" data-act="montar">${T.trocar}</button></p>`
    : `<p class="nv-deck"><span class="nv-deck-ic" aria-hidden="true"></span><span class="nv-deck-txt">${T.semDeckAviso}</span><button class="btn rc mini" data-act="montar">${T.montarAgora}</button></p>`;
  return `<div class="ov rapida cosmo-fundo"><div class="panel wide nivel-painel"><div class="gtop nv-topo"><h2>${T.partidaRapida}</h2>`
    + `<button class="m-fecha" data-act="fechar" aria-label="${T.sair}">✕</button></div>`
    + seu + `<p class="nv-escolha">${T.escolhaDificuldade}</p>`
    + `<div class="niveis">${nv('facil', '🌱')}${nv('normal', '⚔️')}${nv('dificil', '🔥')}</div></div></div>`;
}

/** Ilustração do campo: seu lado (esquerda) e o do rival (direita), 3×3 cada, com a coluna da frente no centro. */
function tabuleiroExplicado(): string {
  const lado = (q: 'p' | 'e') => `<span class="rg-lado rg-${q}">${Array.from({ length: 9 }, (_, i) => {
    const col = i % 3, frente = q === 'p' ? col === 2 : col === 0;
    return `<i class="${frente ? 'frente' : ''}"></i>`;
  }).join('')}</span>`;
  return `<figure class="rg-campo" aria-label="${T.regrasGrade}">`
    + `<div class="rg-rotulos"><span>${T.regrasSuaArea}<small>${T.regrasLadoEsq}</small></span><span>${T.regrasAreaRival}<small>${T.regrasLadoDir}</small></span></div>`
    + `<div class="rg-mesa"><span class="rg-fileiras" aria-hidden="true"><b>1</b><b>2</b><b>3</b><i>↓</i></span>${lado('p')}<span class="rg-meio" aria-hidden="true"></span>${lado('e')}`
    + `<span class="rg-frente">${T.regrasFrente}</span></div>`
    + `<figcaption class="rg-grade">${T.regrasGrade}</figcaption></figure>`;
}

export function regrasHtml(teste: boolean, dev = false): string {
  const ICONES = ['⚔️', '🃏', '↕️', '💥', '💧', '❤️'];
  const regras = T.regras.slice(1).map((x, i) => `<li class="rg-regra"><span class="rg-ic" aria-hidden="true">${ICONES[i] ?? '✦'}</span><p><b>${T.regrasTitulos[i] ?? ''}:</b> ${x}</p></li>`).join('');
  return `<div class="ov regras regras2 cosmo-fundo"><div class="panel wide painel-cosmico"><div class="gtop rg-topo"><h2 class="titulo-faixa"><span class="rg-tit-ic" aria-hidden="true">${ic('regras')}</span>${T.comoJogar}</h2>`
    + `<span class="rg-topo-bts"><button class="btn rc rg-tut" data-act="rever-tut">${T.reverTutorial}</button><button class="btn rc rg-voltar" data-act="fechar">⬅ ${T.voltar}</button></span></div>`
    + `<div class="acts2 regras-bts">`
    // Modo teste só para o desenvolvedor (jogadores não veem)
    + (dev ? `<button class="btn rc teste${teste ? ' on' : ''}" data-act="teste" aria-pressed="${teste}">${T.modoTeste}: ${teste ? T.ligado : T.desligado}</button>` : '')
    + (dev && teste ? `<button class="btn rc" data-act="teste-poeira">${T.maisPoeira}</button>` : '')
    // desenvolvedor: liberar os prêmios exclusivos para testar (sem fazer os desafios)
    + (dev && teste ? '<button class="btn rc" data-act="teste-exclusivos">✦ Exclusivos</button>' : '')
    + '</div>'
    + `<div class="rg-corpo"><div class="rg-esq">${tabuleiroExplicado()}`
    + `<div class="rg-dica"><span class="rg-lampada" aria-hidden="true">💡</span><div><b>${T.dicaRapida}</b><p>${T.regras[0]}</p></div></div></div>`
    + `<ul class="rg-lista">${regras}</ul></div></div></div>`;
}

export interface Montagem {
  /** 0 = meus decks (3 espaços); 1 = escolher os 2 signos; 2 = escolher as cartas. */
  passo: 0 | 1 | 2;
  /** Espaço (0..2) que está sendo editado. */
  espaco: number;
  signos: Signo[];
  cartas: string[];
  /** Carta aberta no painel de detalhes. */
  info: string | null;
  msg: string;
  /** Espaço esperando confirmar para apagar. */
  apagar: number | null;
  /** Nome do deck (vazio = usa os signos). */
  nome: string;
  /** Filtros da lista de cartas: nível (0 = todos), raridade e custo de mana (-1 = todos; 7 = 7 ou mais). */
  fNv?: number;
  fRar?: 'todas' | 'c' | 'r' | 'e' | 'l';
  fMana?: number;
  /** Filtro por signo (deck de 2 signos): null = os dois. */
  fSg?: Signo | null;
  /** Mostrar também as cartas que o jogador ainda não tem (apagadas). */
  fTodas?: boolean;
}


function fechaHtml(): string {
  return `<button class="m-fecha" data-act="hub" aria-label="${T.sair}" title="${T.sair}">✕</button>`;
}

/** Lista dos 3 espaços de deck: editar, usar (o deck da Partida Rápida) ou apagar. */
/** Leque com as artes das criaturas mais fortes do deck (cartas reais do jogador; até 5). */
function lequeDeck(d: DeckMontado): string {
  const ids = [...new Set(d.cartas.map(baseCid))].filter(k => CARDS[k]?.type === 'unit' && ARTE[k]);
  ids.sort((x, y) => CARDS[y].cost - CARDS[x].cost);
  const cinco = ids.slice(0, 5);
  return `<span class="md-leque" aria-hidden="true">${cinco.map((k, i) => `<span class="md-carta" style="--k:${i - (cinco.length - 1) / 2};--a:${Math.abs(i - (cinco.length - 1) / 2)};--rc:${RACES[CARDS[k].race].c}"><img src="${artUrl(k, CARDS[k].race, 'parado')}" alt="" draggable="false" loading="lazy"></span>`).join('')}</span>`;
}

function meusDecksHtml(m: Montagem, decks: (DeckMontado | null)[], ativo: number): string {
  const slots = decks.map((d, i) => {
    if (!d) {
      return `<div class="md-slot vazio" style="--i:${i}"><b class="md-titulo">${T.deckN(i + 1)}</b>`
        + `<span class="md-vazio-ic" aria-hidden="true">＋</span><span class="md-vazio-txt">${T.espacoVazio}</span>`
        + `<button class="btn go" data-act="mespaco" data-i="${i}">＋ ${T.novoDeck}</button></div>`;
    }
    const [a, b] = d.signos;
    const em = i === ativo;
    const nomeTxt = d.nome?.trim() ? esc(d.nome.trim()) : (a === b ? RACES[a].n : `${RACES[a].n} + ${RACES[b].n}`);
    const confirma = m.apagar === i
      ? `<div class="md-confirma" role="alertdialog"><p>${T.excluirDeck(T.deckN(i + 1), nomeTxt)}</p>`
        + `<span class="md-bts"><button class="btn rc apaga" data-act="mapagar" data-i="${i}">${ic('descartar', 'ic-bt')}${T.excluir}</button><button class="btn rc" data-act="mcancelar">${T.vis.nao}</button></span></div>`
      : '';
    return `<div class="md-slot${em ? ' ativo' : ''}" style="--rc:${RACES[a].c};--rc2:${RACES[b].c};--i:${i}">`
      + `<b class="md-titulo">${T.deckN(i + 1)}</b>`
      + `<span class="md-sgs"><i>${sgImg(a)}</i>${a === b ? '' : `<b>+</b><i>${sgImg(b)}</i>`}</span>`
      + `<span class="md-nome">${nomeTxt}</span>`
      + `<small class="md-sub">${a === b ? RACES[a].n : `${RACES[a].n} + ${RACES[b].n}`} · ${T.nCartas(d.cartas.length)}</small>`
      + lequeDeck(d)
      + (confirma || `<span class="md-bts">`
        + (em ? `<button class="btn rc md-emuso" disabled>✓ ${T.emUso}</button>` : `<button class="btn go" data-act="musar" data-i="${i}">▶ ${T.usarDeck}</button>`)
        + `<button class="btn rc" data-act="mespaco" data-i="${i}">${ic('editar', 'ic-bt')}${T.editar}</button>`
        + `<button class="btn rc apaga md-lixo" data-act="mapagar" data-i="${i}" aria-label="${T.excluir} ${T.deckN(i + 1)}" title="${T.excluir}">🗑️</button></span>`)
      + '</div>';
  }).join('');
  return `<div class="ov montar meus-decks cosmo-fundo"><div class="panel wide painel-cosmico">`
    + `<div class="md-topo"><h2 class="titulo-faixa"><span class="cn-ic" aria-hidden="true">${ic('carta')}</span>${T.meusDecks}</h2>${fechaHtml()}</div>`
    + `<p class="cn-instr"><i aria-hidden="true">✦</i>${T.meusDecksAjuda}<i aria-hidden="true">✦</i></p>`
    + `<div class="md-rolar"><div class="md-slots">${slots}</div></div></div></div>`;
}

export function montarHtml(m: Montagem, decks: (DeckMontado | null)[], ativo: number, prog: Progresso): string {
  if (m.passo === 0) return meusDecksHtml(m, decks, ativo);
  if (m.passo === 1) {
    const signs = ORDER.map(k => {
      const r = RACES[k], on = m.signos.includes(k);
      return `<button class="sign${on ? ' on' : ''}" data-act="msigno" data-r="${k}" style="--rc:${r.c}" aria-pressed="${on}">`
        + (on ? `<span class="tag">${m.signos.indexOf(k) + 1}º</span>` : '')
        + `<span class="g">${sgImg(k)}</span><span class="sn">${r.n}</span><span class="sm">${nomeElemento(r.el)}, ${r.m}</span></button>`;
    }).join('');
    return `<div class="ov montar m-signos"><div class="panel wide">`
      + `<div class="gtop"><h2>${T.deckN(m.espaco + 1)}: ${T.escolhaOsSignos}</h2><span class="m-topo-bts"><button class="btn rc" data-act="mdecks">${T.voltar}</button>${fechaHtml()}</span></div>`
      + `<p>${T.escolha2Signos} <b>${m.signos.length}/2</b></p><div class="signs">${signs}</div>`
      + `<button class="btn go" data-act="mseguir" ${m.signos.length ? '' : 'disabled'} style="width:100%">${T.escolherCartas}</button>`
      + '</div></div>';
  }
  const a = m.signos[0], b = m.signos[1] ?? m.signos[0];
  const um = a === b;
  // cada nível de uma carta é uma entrada separada (ex.: Basilisco Nv1 e Basilisco Nv2);
  // as que o jogador tem vêm primeiro, as que não tem aparecem apagadas no fim
  const qtd = contarCopias(m.cartas);
  const porBase = contarCopias(m.cartas.map(baseCid));
  const pode = (id: string) => Math.max(0, Math.min(copiasParaDeck(prog, id), maxCopias(id) - ((porBase.get(baseCid(id)) ?? 0) - (qtd.get(id) ?? 0))));
  const entradas: { id: string; tem: boolean }[] = [];
  for (const k of cartasDisponiveis(a, b)) {
    const ids = niveisQueTem(prog, k);
    if (prog.teste && !ids.includes(k)) ids.push(k);
    if (ids.length) for (const id of ids) entradas.push({ id, tem: true });
    else entradas.push({ id: k, tem: false });
  }
  entradas.sort((x, y) => (x.tem ? 0 : 1) - (y.tem ? 0 : 1) || card(x.id).cost - card(y.id).cost
    || (card(x.id).race === a ? 0 : 1) - (card(y.id).race === a ? 0 : 1) || baseCid(x.id).localeCompare(baseCid(y.id)) || nivelDe(y.id) - nivelDe(x.id));
  const fNv = m.fNv ?? 0, fRar = m.fRar ?? 'todas', fMana = m.fMana ?? -1;
  const fSg = m.fSg ?? null, fTodas = m.fTodas ?? false;
  const visiveis = entradas.filter(({ id, tem }) => (tem || fTodas) && (!fSg || card(id).race === fSg) && (!fNv || (tem && nivelDe(id) === fNv))
    && (fRar === 'todas' || card(id).r === fRar)
    && (fMana < 0 || (fMana >= 7 ? card(id).cost >= 7 : card(id).cost === fMana)));
  const filtros = (um ? '' : `<button class="c-aba c-ciclo m-fsg${fSg ? ' on' : ''}" data-act="mfsigno">${T.filtroSigno}: <b>${fSg ? `${sgImg(fSg)} ${RACES[fSg].n}` : T.todos}</b></button>`)
    + `<button class="c-aba c-ciclo${fTodas ? ' on' : ''}" data-act="mftodas">${T.filtroMostrar}: <b>${fTodas ? T.todas : T.soMinhas}</b></button>`
    + `<button class="c-aba c-ciclo${fNv ? ' on' : ''}" data-act="mfnivel">${T.filtroNivel}: <b>${fNv ? `${T.nv}${fNv}` : T.todos}</b></button>`
    + `<button class="c-aba c-ciclo${fRar !== 'todas' ? ' on' : ''}" data-act="mfrar">${T.filtroRaridade}: <b>${fRar === 'todas' ? T.todas : NOMES_R[fRar]}</b></button>`
    + `<button class="c-aba c-ciclo${fMana >= 0 ? ' on' : ''}" data-act="mfmana">${T.filtroMana}: <b>${fMana < 0 ? T.todos : fMana >= 7 ? '7+' : fMana}</b></button>`;
  const cards = visiveis.map(({ id, tem }) => {
    const n = qtd.get(id) ?? 0;
    const cls = [n ? 'no-deck' : 'fora-deck', tem ? '' : 'bloq', m.info === id ? 'sel' : ''].join(' ');
    const html = cardHtml(card(id), card(id).cost, `data-act="mcarta" data-k="${id}" data-n="${n}" tabindex="0" role="button" aria-label="${card(id).name} ${T.nivelN(nivelDe(id))}: ${n}"`, cls, id);
    return tem && prog.novas.includes(baseCid(id)) ? html.replace(/<\/div>$/, `<span class="tag-nova">${T.novaTag}</span></div>`) : html;
  }).join('') || `<p class="m-dica">${T.nenhumaCarta}</p>`;
  // curva de mana do deck: quantas cartas de cada custo (7+ juntas)
  const curva = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const k of m.cartas) curva[Math.min(7, card(k).cost)]++;
  const max = Math.max(1, ...curva);
  // tocar numa barra filtra a lista por esse custo (tocar de novo tira o filtro)
  const barras = curva.map((n, i) => `<button class="cv${fMana === i ? ' on' : ''}" data-act="mfmana" data-c="${i}" aria-label="${T.filtroMana} ${i === 7 ? '7+' : i}"><i style="height:${(n / max) * 100}%"></i><b>${n}</b><small>${i === 7 ? '7+' : i}</small></button>`).join('');
  const deA = m.cartas.filter(k => card(k).race === a).length;
  const cheio = m.cartas.length === DECK_SIZE;
  // painel da carta aberta: a carta grande com tudo, quantas cópias tem no deck e os botões de colocar/tirar
  let lado = `<p class="m-dica">${m.msg || T.toqueParaVer}</p>`;
  if (m.info) {
    const k = m.info, n = qtd.get(k) ?? 0, mx = pode(k);
    // quantidade e botões em cima (sempre à vista); a carta grande logo abaixo
    // tudo numa linha só (tirar · quantas no deck · colocar) para sobrar altura para a carta
    lado = `<div class="m-qtd"><button class="btn rc" data-act="mmenos" ${n ? '' : 'disabled'} aria-label="${T.tirar}">－ ${T.tirar}</button>`
      + `<p class="m-copias" title="${NOMES_R[card(k).r]}"><small>${T.noDeck}</small><span><b>${n}</b>/${mx}</span></p>`
      + `<button class="btn go" data-act="mmais" ${n < mx && !cheio ? '' : 'disabled'} aria-label="${T.colocar}">＋ ${T.colocar}</button></div>`
      + `<p class="m-dica m-tem">${m.msg || T.semCopiasNivel(prog.teste && nivelDe(k) === 1 ? maxCopias(k) : copiasNoNivel(prog, k), nivelDe(k))}</p>`
      + `<div class="m-detalhe">${zoomHtml({ cid: k, lado: 'p' })}</div>`;
  }
  return `<div class="ov montar gal"><div class="panel wide"><div class="m-fixo">`
    + `<div class="gtop"><div class="m-titulo"><span class="m-sg"><i style="--rc:${RACES[a].c}">${sgImg(a)}</i>${um ? '' : `<i style="--rc:${RACES[b].c}">${sgImg(b)}</i>`}</span>`
    + `<label class="m-nome"><small>${T.deckN(m.espaco + 1)} · ${T.nomeDoDeck}</small>`
    + `<input id="m-nome" type="text" maxlength="22" autocomplete="off" spellcheck="false" value="${esc(m.nome)}" placeholder="${um ? RACES[a].n : `${RACES[a].n} + ${RACES[b].n}`}"></label></div>`
    + `<span class="m-topo-bts"><button class="btn rc" data-act="mvoltar">${T.trocarSignos}</button>${fechaHtml()}</span></div>`
    + `<div class="m-barra"><div class="m-conta${cheio ? ' cheio' : ''}"><b>${m.cartas.length}</b>/${DECK_SIZE}<small>${um ? T.umSigno : `${sgImg(a)} ${deA} · ${sgImg(b)} ${m.cartas.length - deA}`}</small></div>`
    + `<div class="m-curva" aria-label="${T.curvaMana}">${barras}</div>`
    + `<div class="m-bts"><button class="btn rc" data-act="mcompletar" ${cheio ? 'disabled' : ''}>${T.completar}</button>`
    + `<button class="btn rc" data-act="mlimpar" ${m.cartas.length ? '' : 'disabled'}>${T.limpar}</button>`
    + `<button class="btn go" data-act="msalvar" ${cheio ? '' : 'disabled'}>${T.salvarDeck}</button></div></div></div>`
    + `<div class="m-corpo"><div class="m-lado">${lado}</div><div class="m-dir"><div class="c-abas c-filtros m-filtros">${filtros}</div><div class="ggrid">${cards}</div></div></div></div></div>`;
}
