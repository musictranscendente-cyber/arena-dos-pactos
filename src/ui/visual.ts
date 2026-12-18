// Visuais: a loja/personalização (tabuleiros, avatares e campeões do duelo), o avatar desenhado em qualquer lugar,
// as cores do tabuleiro escolhido e a criatura que representa o jogador na tela de VS.
import { CARDS } from '../data/cards';
import { ARTE, artUrl } from '../data/arte';
import { IDIOMA, LOCALE } from '../data/idioma';
import { TABULEIROS_I18N } from '../data/extras';
import { RARITY } from '../data/raridades';
import { RACES } from '../data/signos';
import type { Signo } from '../data/schema';
import { T } from '../data/textos';
import { AVATARES, CAMPEOES, EFEITOS, EMOTES, MAX_EMOTES, itemVisual, podeComprar, TABULEIROS, temVisual, type ItemVisual, type TipoVisual } from '../meta/cosmeticos';
import type { Progresso } from '../meta/progresso';
import { moedasHtml } from './colecao';
import { pacoteDisponivel, PACOTES, precoDe, situacaoPagamento } from '../services/pagamento';
import { ic, sg as sgImg } from './icones';
import { conviteAtual } from '../services/convites';
import { diasSeguidos } from '../meta/missoes';
import { diaDe } from '../meta/progresso';
import { campoNomeHtml } from './nome';
import { campeaoFig } from './menu';
import type { Perfil } from '../services/perfil';
import lajeClassica from './img/laje.webp';
import racha from './img/racha.svg';
const IMG_GEMAS = Object.fromEntries(Object.entries(import.meta.glob('./img/gemas/*.webp', { eager: true, import: 'default' }) as Record<string, string>)
  .map(([k, v]) => [k.replace(/^.*\/|\.webp$/g, ''), v]));

export interface TelaVisual { modo: 'loja' | 'meus'; aba: TipoVisual | 'gemas'; sel: string | null; confirmar: boolean; msg: string; comprando?: boolean }


/** Nome do item no idioma do jogo (avatar de criatura usa o nome da carta). */
export function nomeVisual(i: ItemVisual): string {
  if (i.cid) return CARDS[i.cid]?.name ?? i.cid;
  if (i.tipo === 'avatar' && i.signo) return `${i.id.startsWith('av-ret-') ? T.vis.retrato : T.vis.medalhao} · ${RACES[i.signo].n}`;
  if (IDIOMA === 'pt' || IDIOMA === 'en') return i.n[IDIOMA === 'en' ? 1 : 0];
  return TABULEIROS_I18N[IDIOMA][i.id] ?? i.n[1];
}

/**
 * Avatar (foto do perfil). `id` vazio ou desconhecido = medalhão do `signo`.
 * Criatura: a arte dela num círculo com a cor do signo.
 */
export function avatarHtml(id: string | undefined, signo: Signo, cls = '', animado = false): string {
  const i = id ? itemVisual(id) : undefined;
  // avatar com vídeo (exclusivo): anima só nos lugares grandes; nos pequenos (ranking, partida) fica a imagem
  const video = i ? VIDEOS_AV[i.id] : undefined;
  if (animado && video && RETRATOS[i!.id]) return `<span class="av av-ret av-video${i!.exclusivo ? ' av-exclusivo' : ''} ${cls}"><video src="${video}" poster="${RETRATOS[i!.id]}" autoplay muted loop playsinline disablepictureinpicture preload="auto" aria-hidden="true"></video></span>`;
  if (i?.cid && CARDS[i.cid]) {
    const c = CARDS[i.cid];
    return `<span class="av av-cri ${cls}" style="--avc:${RACES[c.race].c}"><img src="${artUrl(i.cid, c.race, 'parado')}" alt="" draggable="false" loading="lazy"></span>`;
  }
  const arte = i ? RETRATOS[i.id] : undefined;
  if (arte) return `<span class="av av-ret${i?.exclusivo ? ' av-exclusivo' : ''} ${cls}"><img src="${arte}" alt="" draggable="false"></span>`;
  return sgImg(i?.signo ?? signo, cls);
}
/** Avatares animados (img/avatares/<id>.webm, em looping). */
const VIDEOS_AV = Object.fromEntries(Object.entries(import.meta.glob('./img/avatares/*.webm', { eager: true, import: 'default', query: '?url' }) as Record<string, string>)
  .map(([k, v]) => [k.replace(/^.*\/|\.webm$/g, ''), v]));
/** Arte própria dos Retratos Celestiais (img/avatares/<id>.webp). */
const RETRATOS = Object.fromEntries(Object.entries(import.meta.glob('./img/avatares/*.webp', { eager: true, import: 'default' }) as Record<string, string>)
  .map(([k, v]) => [k.replace(/^.*\/|\.webp$/g, ''), v]));

/* ---------- tabuleiro ---------- */

/** Arte própria da casa do tabuleiro (img/tabuleiros/<id>.webp). Sem arte, a casa é o mármore com a tinta do tema. */
const CASAS = Object.fromEntries(Object.entries(import.meta.glob('./img/tabuleiros/*.webp', { eager: true, import: 'default' }) as Record<string, string>)
  .map(([k, v]) => [k.replace(/^.*\/|\.webp$/g, ''), v]));
export const casaTabuleiro = (id: string): string | undefined => CASAS[id];
/** Arte própria da base (friso) do tabuleiro (img/frisos/<id>.webp). */
const FRISOS = Object.fromEntries(Object.entries(import.meta.glob('./img/frisos/*.webp', { eager: true, import: 'default' }) as Record<string, string>)
  .map(([k, v]) => [k.replace(/^.*\/|\.webp$/g, ''), v]));

/** O exclusivo já tem arte no jogo (sem arte, fica escondido até ela chegar). */
export const temArteExclusiva = (i: ItemVisual) => !!(i.tipo === 'avatar' ? RETRATOS[i.id] : i.tipo === 'tabuleiro' ? CASAS[i.id] : true);

/** Variáveis de cor do tabuleiro escolhido (vazio = o clássico). */
export function varsTabuleiro(id: string): string {
  const t = itemVisual(id)?.tab;
  if (!t) return '';
  return `--tab-tinta:${t.tinta};--tab-modo:${t.modo};--tab-p1:${t.plat[0]};--tab-p2:${t.plat[1]};--tab-p3:${t.plat[2]};`
    + `--tab-borda:${t.borda};--tab-brilho:${t.brilho};--tab-cena:${t.cena};--tab-friso:${t.friso}`;
}

/**
 * Põe o tabuleiro de um lado no <body> (as regras do CSS só valem durante a partida e só pintam aquele lado):
 * 'p' = o seu (o que você escolheu), 'e' = o do rival (Ranqueada; nos outros modos, o clássico).
 */
export function aplicarTabuleiro(id: string, lado: 'p' | 'e' = 'p'): void {
  const vars = varsTabuleiro(id);
  const pre = lado === 'p' ? '--tab-' : '--tabe-';
  document.body.classList.toggle(lado === 'p' ? 'tab-skin' : 'tabe-skin', !!vars);
  // tira as variáveis antigas deste lado e põe as novas (o resto do style do body fica)
  const st = document.body.style;
  for (const k of [...st]) if (k.startsWith(pre)) st.removeProperty(k);
  for (const par of vars.split(';')) { const [k, v] = par.split(':'); if (k && v) st.setProperty(pre + k.slice('--tab-'.length), v); }
  // casa com arte própria: a imagem substitui o mármore pintado
  const casa = vars ? casaTabuleiro(id) : undefined;
  document.body.classList.toggle(lado === 'p' ? 'tab-arte' : 'tabe-arte', !!casa);
  // Aurora Eterna (exclusivo): um brilho de aurora passa devagar pelas casas
  document.body.classList.toggle(lado === 'p' ? 'tab-aurora' : 'tabe-aurora', id === 'tab-aurora');
  if (casa) st.setProperty(pre + 'casa', `url("${casa}")`);
  // base (friso da frente) com arte própria do tabuleiro: substitui o mármore pintado
  const friso = vars ? FRISOS[id] : undefined;
  document.body.classList.toggle(lado === 'p' ? 'tab-friso' : 'tabe-friso', !!friso);
  if (friso) st.setProperty(pre + 'friso-img', `url("${friso}")`);
}

/* ---------- campeão do duelo ---------- */

/** Criatura que aparece como você na tela de VS: a do campeão escolhido (ou null = automático, a mais forte do deck). */
export function campeaoCid(id: string): string | null {
  const c = itemVisual(id)?.cid;
  return c && ARTE[c] ? c : null;
}

/* ---------- prévias ---------- */

let visuaisCarregados = false;
/** Ao abrir a Loja/Personalizar: já carrega as figuras de todas as abas (trocar de aba não pisca com imagens chegando). */
export function precarregarVisuais(): void {
  if (visuaisCarregados) return;
  visuaisCarregados = true;
  const urls = [
    ...CAMPEOES.flatMap(i => (i.cid && CARDS[i.cid] ? [artUrl(i.cid, CARDS[i.cid].race, 'parado')] : [])),
    ...AVATARES.flatMap(i => (RETRATOS[i.id] ? [RETRATOS[i.id]] : [])),
    ...TABULEIROS.flatMap(i => { const c = casaTabuleiro(i.id); return c ? [c] : []; }),
    ...EFEITOS.flatMap(i => { const f = fotoEfeito(i.id); return f ? [f] : []; }),
    ...Object.entries(ARQ_EMOTES).flatMap(([k, u]) => (k.endsWith('.webp') ? [u] : [])),
    ...Object.values(IMG_GEMAS),
  ];
  for (const u of urls) { const im = new Image(); im.src = u; void im.decode().catch(() => {}); }
}

function previaTabuleiro(i: ItemVisual, grande = false): string {
  // a arte da casa (o clássico usa o mármore): na grade, uma casa grande; na prévia, um lado inteiro 3×3 com a arte visível
  const casa = i.tab ? casaTabuleiro(i.id) : lajeClassica;
  if (casa) {
    const img = `<img src="${casa}" alt="" draggable="false" loading="lazy">`;
    return grande ? `<span class="pv-arte grande" style="--vb:${corBrilho(i)}">${img.repeat(9)}</span>`
      : `<span class="pv-arte" style="--vb:${corBrilho(i)}">${img}</span>`;
  }
  const casas = Array.from({ length: 9 }, () => '<i></i>').join('');
  return `<span class="pv-tab${grande ? ' grande' : ''}${i.tab ? ' tab-skin' : ''}" style="${varsTabuleiro(i.id)}"><span class="pv-plat">${casas}</span><span class="pv-plat">${casas}</span></span>`;
}

function previaCampeao(i: ItemVisual, grande = false): string {
  const c = i.cid ? CARDS[i.cid] : undefined;
  // na prévia grande: a animação de apresentação, do jeito que aparece no VS; na grade, a figura parada (leve)
  const fig = c && i.cid ? (grande ? campeaoFig(i.cid) : `<img src="${artUrl(i.cid, c.race, 'parado')}" alt="" draggable="false">`) : '<b class="pv-auto">✨</b>';
  return `<span class="pv-camp${grande ? ' grande' : ''}" style="--avc:${c ? RACES[c.race].c : '#7a5ad6'}">${fig}</span>`;
}

/** Efeitos de Vitória: vídeo (img/efeitos/<id>.webm) e a foto do momento do impacto (<id>.webp) para a grade. */
const ARQ_EFEITOS = Object.fromEntries(Object.entries(import.meta.glob('./img/efeitos/*.{webm,webp}', { eager: true, import: 'default', query: '?url' }) as Record<string, string>)
  .map(([k, v]) => [k.replace(/^.*\//, ''), v]));
export const videoEfeito = (id: string): string | undefined => ARQ_EFEITOS[`${id}.webm`];
const fotoEfeito = (id: string): string | undefined => ARQ_EFEITOS[`${id}.webp`];

function previaEfeito(i: ItemVisual, grande = false): string {
  const v = videoEfeito(i.id), f = fotoEfeito(i.id);
  // o Racho (grátis): a laje rachada; os outros: na prévia grande, o vídeo do efeito em loop; na grade, a foto do impacto
  const fig = !v ? `<span class="pv-racha"><img src="${lajeClassica}" alt="" draggable="false"><img class="r" src="${racha}" alt="" draggable="false"></span>`
    : grande ? `<video src="${v}" ${f ? `poster="${f}"` : ''} autoplay muted loop playsinline disablepictureinpicture preload="auto" aria-hidden="true"></video>`
      : f ? `<img src="${f}" alt="" draggable="false">` : '';
  return `<span class="pv-fx${grande ? ' grande' : ''}">${fig}</span>`;
}

/** Emoticons animados: vídeo com fundo transparente (img/emotes/<id>.webm) e a foto parada (<id>.webp). */
const ARQ_EMOTES = Object.fromEntries(Object.entries(import.meta.glob('./img/emotes/*.{webm,webp}', { eager: true, import: 'default', query: '?url' }) as Record<string, string>)
  .map(([k, v]) => [k.replace(/^.*\//, ''), v]));
/**
 * Emoticon: o personagem (foto parada; animado só onde pede `animado`: balão da arena e prévia grande) ou o emoji.
 * Vários vídeos tocando juntos (lista, painel do chat) faziam o celular piscar e mostrar o "play" cinza.
 */
export function emoteHtml(i: ItemVisual, cls = '', animado = false): string {
  const v = ARQ_EMOTES[`${i.id}.webm`], f = ARQ_EMOTES[`${i.id}.webp`];
  if (v && animado) return `<span class="emo anim ${cls}"><video src="${v}"${f ? ` poster="${f}"` : ''} autoplay muted loop playsinline disablepictureinpicture preload="auto" aria-hidden="true"></video></span>`;
  if (f) return `<span class="emo anim ${cls}"><img src="${f}" alt="" draggable="false"></span>`;
  return `<span class="emo ${cls}"><b aria-hidden="true">${i.emoji ?? '💬'}</b></span>`;
}

function previa(i: ItemVisual, grande = false): string {
  if (i.tipo === 'tabuleiro') return previaTabuleiro(i, grande);
  if (i.tipo === 'emote') return `<span class="pv-emo${grande ? ' grande' : ''}">${emoteHtml(i, '', grande)}</span>`;
  if (i.tipo === 'final') return previaEfeito(i, grande);
  if (i.tipo === 'duelo') return previaCampeao(i, grande);
  return `<span class="pv-av${grande ? ' grande' : ''}">${avatarHtml(i.id, i.signo ?? 'aries', '', grande)}</span>`;
}

const precoHtml = (i: ItemVisual) => !i.preco ? T.vis.gratis
  : `${ic(i.preco.m === 'gemas' ? 'gema' : 'poeira')}<b>${i.preco.v}</b>`;

/** Cor da aura do item: a do signo (avatar, campeão), a do tabuleiro, ou a da raridade. */
function corBrilho(i: ItemVisual): string {
  if (i.tab) return i.tab.brilho;
  const sg = i.cid && CARDS[i.cid] ? CARDS[i.cid].race : i.signo;
  if (sg && RACES[sg as Signo]) return RACES[sg as Signo].c;
  return i.tipo === 'duelo' ? '#b48aff' : RARITY[i.r].col;
}

/** Na confirmação: saldo agora e depois da compra, na moeda do item. */
function saldoHtml(p: Progresso, i: ItemVisual): string {
  if (!i.preco) return '';
  const tem = i.preco.m === 'gemas' ? p.gemas : p.poeira, moeda = ic(i.preco.m === 'gemas' ? 'gema' : 'poeira');
  return `<p class="vs-saldo"><span>${T.seuSaldo}: ${moeda}<b>${tem}</b></span><span>${T.saldoDepois}: ${moeda}<b>${Math.max(0, tem - i.preco.v)}</b></span></p>`;
}

/* ---------- a tela ---------- */

/**
 * Loja (modo 'loja'): os itens à venda; os que já são seus aparecem como "Comprado".
 * Personalizar (modo 'meus'): só o que é seu (inclusive os grátis), para trocar o visual, e o nome de invocador.
 * `signo` = signo do jogador (o avatar padrão é o medalhão dele); `nome` = nome de invocador.
 */
export function visualHtml(p: Progresso, t: TelaVisual, signo: Signo, perfil: Perfil = { nome: '' }, rascunho: string | null = null): string {
  const loja = t.modo === 'loja';
  if (t.aba === 'gemas' && !loja) t = { ...t, aba: 'avatar' };
  const aba = t.aba;
  if (aba === 'gemas') return molduraHtml(p, t, gemasHtml(t), true);
  const todos = aba === 'tabuleiro' ? TABULEIROS : aba === 'duelo' ? CAMPEOES : aba === 'final' ? EFEITOS : aba === 'emote' ? EMOTES : AVATARES;
  // exclusivos só aparecem quando a arte já está no jogo; na Loja aparecem (sem preço) para mostrar como ganhar
  const lista = [...todos].sort((a, b) => Number(!!b.exclusivo) - Number(!!a.exclusivo)).filter(i => (i.exclusivo && !temArteExclusiva(i) ? false : loja ? !!i.preco || !!i.exclusivo : temVisual(p, i.id)));
  // emoticons: vários ficam "em uso" ao mesmo tempo (os escolhidos, até 6)
  const emotes = aba === 'emote';
  const usando = emotes ? '' : p.visual[aba] || (aba === 'avatar' ? `av-sg-${signo}` : '');
  const emUso = (id: string) => (emotes ? p.visual.emotes.includes(id) : usando === id);
  const sel = (t.sel && lista.some(i => i.id === t.sel) ? itemVisual(t.sel) : undefined)
    ?? (lista.some(i => i.id === usando) ? itemVisual(usando) : undefined) ?? lista[0];
  const itens = lista.map(i => {
    const tem = temVisual(p, i.id), uso = emUso(i.id);
    // botão do próprio cartão (na Loja e no Personalizar): Usar no que já é seu; senão, Usando ou o preço
    // Loja: o que já é seu aparece só como Adquirido (usar e tirar ficam no Personalizar)
    const acao = tem && loja ? `<span class="vs-tag comprado">✓ ${T.vis.comprado}</span>`
      : uso ? `<span class="vs-tag usando">✓ ${T.vis.usando}</span>`
      : tem ? `<button class="vs-tag usar" data-act="vis-usar" data-id="${i.id}">${T.vis.usar}</button>`
      : i.exclusivo ? `<span class="vs-tag exclusivo">🔒 ${T.vis.exclusivo}</span>`
      : `<span class="vs-tag preco">${precoHtml(i)}</span>`;
    return `<div class="vs-item r-${i.r}${i.exclusivo ? ' exclusivo' : ''}${sel && i.id === sel.id ? ' sel' : ''}${uso && !loja ? ' usando' : ''}${tem && loja ? ' comprado' : ''}" data-act="vis-item" data-id="${i.id}" role="button" tabindex="0" aria-pressed="${!!sel && i.id === sel.id}" style="--rr:${RARITY[i.r].col};--vb:${corBrilho(i)}">`

      + `<span class="vs-prev">${previa(i)}</span><small class="vs-nome">${nomeVisual(i)}</small>${acao}</div>`;
  }).join('');
  // detalhes do item escolhido
  let det = '';
  if (sel) {
    const tem = temVisual(p, sel.id), uso = emUso(sel.id);
    const falta = podeComprar(p, sel.id);
    const cheio = emotes && !uso && p.visual.emotes.length >= MAX_EMOTES;
    let botao: string;
    // emoticon escolhido: o botão tira da lista (sempre fica pelo menos 1); lista cheia: avisa que é preciso tirar outro
    if (loja && tem) botao = `<button class="btn go vs-usando" disabled>✓ ${T.vis.comprado}</button>`;
    else if (emotes && uso && tem) botao = `<button class="btn rc" data-act="vis-usar" data-id="${sel.id}"${p.visual.emotes.length <= 1 ? ' disabled' : ''}>✕ ${T.vis.tirar}</button>`;
    else if (cheio && tem) botao = `<button class="btn go" disabled>${T.vis.cheio(MAX_EMOTES)}</button>`;
    else if (uso) botao = `<button class="btn go vs-usando" disabled>✓ ${T.vis.usando}</button>`;
    else if (tem) botao = `<button class="btn go" data-act="vis-usar" data-id="${sel.id}">${loja ? T.vis.usarAgora : T.vis.usar}</button>`;
    else if (sel.exclusivo) {
      // como ganhar: explicação, quanto já tem e um atalho para a aba certa das Missões
      const seq = sel.exclusivo === 'seq7';
      const prog = seq ? T.vis.progSeq(Math.min(7, diasSeguidos(p, diaDe(new Date())))) : T.vis.progConv(Math.min(3, conviteAtual()?.confirmados ?? 0));
      botao = `<p class="vs-excl-info">${seq ? T.vis.excl7Desc : T.vis.exclConvDesc}<em>${prog}</em></p>`
        + `<button class="btn go vs-excl-ir" data-act="excl-ir" data-a="${seq ? 'seq' : 'amigos'}">${seq ? T.vis.irMissoes : T.vis.irConvidar} →</button>`;
    }
    else botao = `<button class="btn go${falta ? ' sem' : ''}" data-act="vis-comprar" data-id="${sel.id}">${T.vis.comprar} · ${precoHtml(sel)}</button>`;
    // campeão: o signo da criatura (dado real da carta)
    const info = sel.cid && CARDS[sel.cid] ? `<small class="vs-info">${sgImg(CARDS[sel.cid].race)} ${RACES[CARDS[sel.cid].race].n}</small>` : '';
    det = `<div class="vs-det" style="--rr:${RARITY[sel.r].col};--vb:${corBrilho(sel)}"><span class="vs-palco${uso && !loja ? ' em-uso' : ''}">${previa(sel, true)}</span>`
      + `<b class="vs-det-nome">${nomeVisual(sel)}</b><small class="vs-rar">${sel.exclusivo ? `✦ ${T.vis.exclusivo} · ${T.vis.naoVende}` : `${RARITY[sel.r].n} · ${T.vis.tipo[sel.tipo]}`}</small>${info}`
      // só a situação que o botão não diz: "Comprado" na Loja (o botão mostra Usar agora); no Personalizar tudo já é seu
      + `${botao}${t.msg ? `<p class="vs-msg">${t.msg}</p>` : ''}`
      + (emotes ? `<small class="vs-emo-conta">${T.vis.escolhidos(p.visual.emotes.length, MAX_EMOTES)}</small>` : '')
      + (loja ? `<p class="vs-dica">${T.vis.dica}</p>` : '') + '</div>';
  }
  // personalizar: nome de invocador no alto (o mesmo campo das Configurações)
  const campoNome = loja ? '' : `<div class="vs-nome-campo"><label for="cfg-nome">${T.cfgNome}</label><span class="vs-nome-in">${campoNomeHtml(perfil, rascunho)}</span></div>`;
  const vazio = `<p class="vs-vazio">${loja ? (emotes ? T.vis.emotesEmBreve : T.vis.tudoComprado) : T.vis.nadaAinda}</p>`;
  // confirmar a compra: numa janela por cima (a prévia não cresce nem precisa rolar)
  const modal = sel && t.confirmar && !temVisual(p, sel.id)
    ? `<div class="vs-modal" role="dialog" aria-modal="true" aria-label="${T.vis.confirmar(nomeVisual(sel))}"><div class="vs-modal-caixa" style="--rr:${RARITY[sel.r].col};--vb:${corBrilho(sel)}">`
      + `<span class="vs-modal-prev">${previa(sel)}</span><p class="vs-conf">${T.vis.confirmar(nomeVisual(sel))}</p>${saldoHtml(p, sel)}`
      + `<div class="vs-bts"><button class="btn go" data-act="vis-comprar-ok" data-id="${sel.id}">${T.vis.sim} · ${precoHtml(sel)}</button><button class="btn rc" data-act="vis-comprar-nao">${T.vis.nao}</button></div></div></div>`
    : '';
  return molduraHtml(p, t, campoNome + `<div class="vs-corpo">${det || '<div class="vs-det"></div>'}<div class="vs-grade">${itens || vazio}</div></div>` + modal, loja);
}

/** Título, moedas, abas e atalho (Loja ⇄ Personalizar) em volta do conteúdo. */
function molduraHtml(p: Progresso, t: TelaVisual, conteudo: string, loja: boolean): string {
  const lista: (TipoVisual | 'gemas')[] = loja ? ['gemas', 'avatar', 'duelo', 'final', 'emote', 'tabuleiro'] : ['avatar', 'duelo', 'final', 'emote', 'tabuleiro'];
  const ICONE: Record<string, string> = { gemas: ic('gema'), avatar: ic('avatar'), duelo: ic('campeao'), final: ic('finalizacao'), emote: ic('emoticons'), tabuleiro: ic('tabuleiros') };
  const abas = lista.map(a => `<button class="vs-aba${a === t.aba ? ' on' : ''}${a === 'gemas' ? ' aba-gemas' : ''}" data-act="vis-aba" data-a="${a}" aria-pressed="${a === t.aba}"><span aria-hidden="true">${ICONE[a]}</span> ${a === 'gemas' ? T.vis.gemas : T.vis.abas[a]}</button>`).join('');
  const atalho = loja
    ? `<button class="btn rc vs-atalho" data-act="personalizar">${ic('editar', 'ic-bt')}${T.vis.personalizar}</button>`
    : `<button class="btn rc vs-atalho" data-act="loja">${ic('loja', 'ic-bt')}${T.vis.irLoja}</button>`;
  return `<div class="ov visual cosmo-fundo ${loja ? 'modo-loja' : 'modo-meus'}"><div class="panel wide vs-painel">`
    + `<div class="gtop vs-topo"><h2 class="titulo-faixa"><span class="vs-tit-ic" aria-hidden="true">${ic(loja ? 'loja' : 'editar')}</span>${loja ? T.vis.titulo : T.vis.personalizar}</h2>${moedasHtml(p)}<button class="m-fecha" data-act="fechar" aria-label="${T.sair}">✕</button></div>`
    + `<div class="vs-abas">${abas}${atalho}</div>${conteudo}</div></div>`;
}

/** Aba de Gemas: os pacotes à venda pela Google Play (no site e no APK, avisa que é só pelo app da Play Store). */
function gemasHtml(t: TelaVisual): string {
  const sit = situacaoPagamento();
  const aviso = sit === 'fora' ? `<p class="gm-aviso">${T.vis.soNaPlay}</p>`
    : sit === 'carregando' ? `<p class="gm-aviso">${T.vis.carregandoLoja}</p>`
    : sit === 'indisponivel' ? `<p class="gm-aviso">${T.vis.lojaIndisponivel}</p>` : '';
  const cards = PACOTES.map((pac, i) => {
    const pode = pacoteDisponivel(pac) && !t.comprando;
    // bônus real do pacote: a parte base e as gemas extras
    const base = Math.round(pac.gemas / (1 + pac.bonus / 100)), extra = pac.gemas - base;
    const melhor = i === PACOTES.length - 1;
    return `<button class="gm-pac p${i}${melhor ? ' melhor' : ''}" data-act="gema-comprar" data-id="${pac.id}" ${pode ? '' : 'disabled'}>`
      + (melhor ? `<span class="gm-fita">★ ${T.vis.melhorValor}</span>` : '')
      + (pac.bonus ? `<span class="gm-bonus">+${pac.bonus}%</span>` : '')
      + `<span class="gm-luz" aria-hidden="true"></span><img class="gm-img" src="${IMG_GEMAS[pac.id] ?? ''}" alt="" draggable="false">`
      + `<b class="gm-qtd">${pac.gemas.toLocaleString(LOCALE)}</b><small class="gm-nome">💎 ${T.vis.gemas}</small>`
      + `<small class="gm-extra">${extra > 0 ? T.vis.bonusGemas(base.toLocaleString(LOCALE), extra.toLocaleString(LOCALE)) : '&nbsp;'}</small>`
      + `<span class="gm-preco">${precoDe(pac)}</span></button>`;
  }).join('');
  return `<div class="gm-tela">${aviso}<p class="gm-topo">✨ ${T.vis.gemasTopo} ✨</p><div class="gm-grade">${cards}</div>`
    + `${t.msg ? `<p class="vs-msg gm-msg">${t.msg}</p>` : ''}<p class="vs-dica gm-dica">🔒 ${T.vis.gemasDica}</p></div>`;
}

/** Comemoração de um prêmio exclusivo: a prévia grande, o nome e os botões Usar agora / Compartilhar / OK. */
export function exclusivoGanhoHtml(i: ItemVisual): string {
  return `<div class="ov revela excl-ganho cosmo-fundo"><div class="panel painel-cosmico"><span class="excl-raios" aria-hidden="true"></span>`
    + `<small class="excl-selo">✦ ${T.vis.exclusivo} ✦</small><h2 class="titulo-faixa">${T.vis.ganhouExcl(nomeVisual(i))}</h2>`
    + `<div class="excl-palco">${previa(i, true)}</div>`
    + `<div class="rv-bts"><button class="btn rc" data-act="compartilhar-excl" data-id="${i.id}">${T.shareBt}</button>`
    + `<button class="btn go" data-act="excl-usar" data-id="${i.id}">${T.vis.usarAgora}</button></div>`
    + `<button class="btn rc excl-ok" data-act="rv-ok">OK</button></div></div>`;
}

/** Arte do exclusivo para o cartão de compartilhar. */
export const arteExclusivo = (i: ItemVisual) => (i.tipo === 'avatar' ? RETRATOS[i.id] : CASAS[i.id]) ?? '';
