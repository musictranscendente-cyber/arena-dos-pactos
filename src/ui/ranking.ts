// Tela do ranking (Top 100 da temporada), a busca de adversário e o VS antes da partida ranqueada.
import { ARTE } from '../data/arte';
import { LOCALE } from '../data/idioma';
import { ORDER, RACES } from '../data/signos';
import { T } from '../data/textos';
import type { DeckMontado } from '../engine';
import { BONUS_MAX, BONUS_SEQUENCIA, DERROTA, EMPATE, GEMAS_TOP10, LIGAS, LIGAS_PISO, PREMIO_LIGA, VITORIA, ligaDe, type Classificacao, type Linha, type Rival } from '../meta/ranking';
import type { PremioTemporada, SituacaoRanking } from '../services/ranking';
import { figuraJogador } from './desafio';
import { ic, ligaImg, sg as sgImg } from './icones';
import bauUrl from './img/hub/pacotes-ic.webp';
import { campeaoFig, criatura, nomeDeckMontado } from './menu';
import { avatarHtml, campeaoCid } from './visual';

const num = (n: number) => n.toLocaleString(LOCALE);
const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export const nomeLiga = (i: number) => T.rank.ligas[LIGAS[i].id];
/** Ícone + nome da liga ("🌙 Lua"). */
export const ligaNome = (i: number) => `${LIGAS[i].i} ${nomeLiga(i)}`;
export const ligaHtml = (i: number) => `<span class="rk-liga l-${LIGAS[i].id}" title="${T.rank.liga(nomeLiga(i))}">${ligaImg(LIGAS[i].id)}</span>`;

function linhaHtml(l: Linha, pos: number): string {
  return `<li class="rk-l${l.eu ? ' eu' : ''}${pos <= 3 ? ` p${pos}` : ''}" style="--rc:${RACES[l.signo].c}">`
    + `<b class="rk-pos">${pos <= 3 ? ic(`top${pos}` as 'top1', 'rk-coroa') : ''}${num(pos)}</b><i class="rk-sg">${avatarHtml(l.avatar, l.signo)}</i>`
    + `<span class="rk-nome">${l.eu ? `${esc(l.nome)} <small>(${T.rank.voce})</small>` : esc(l.nome)}${l.trofeus ? ` <small class="rk-trofeu">${ic('trofeu')}${l.trofeus > 1 ? l.trofeus : ''}</small>` : ''}</span>`
    + `${ligaHtml(ligaDe(l.pontos))}<b class="rk-pts">${num(l.pontos)}</b></li>`;
}

export type AcessoRanking = 'sim' | 'conta' | 'indisponivel';

/** `moedas` = HTML das moedas do jogador (Poeira e Gemas, valores reais). */
export function rankingHtml(sit: SituacaoRanking, cls: Classificacao | null, acesso: AcessoRanking, moedas = ''): string {
  const t = sit.temporada, r = RACES[t.signo];
  const dias = Math.max(1, Math.ceil((t.fim - Date.now()) / 86400_000));
  const topo = `<div class="gtop rk-topo"><h2 class="titulo-faixa"><span class="rk-taca" aria-hidden="true">${ic('trofeu')}</span>${T.rank.titulo}</h2>`
    + `<small class="rk-temp">${sgImg(t.signo)} ${T.rank.temporada(r.n)} · ${ic('temporada')} ${T.rank.termina(dias)}</small>`
    + `<span class="rk-topo-dir">${moedas}<button class="m-fecha" data-act="fechar" aria-label="${T.sair}">✕</button></span></div>`;
  let eu: string;
  if (acesso === 'indisponivel') eu = `<p class="rk-aviso">${T.rank.indisponivel}</p>`;
  else if (acesso === 'conta') eu = `<p class="rk-aviso">${T.rank.precisaConta}</p><button class="btn go" data-act="config">${T.rank.entrar}</button>`;
  else if (sit.estado === 'erro') eu = `<p class="rk-aviso">${T.rank.erro}</p><button class="btn rc" data-act="rk-recarregar">${T.rank.tentar}</button>`;
  else if (!sit.meu || !cls) eu = `<p class="rk-aviso rk-carregando">${T.rank.carregando}</p>`;
  else {
    const m = sit.meu, li = ligaDe(m.pontos), prox = LIGAS[li + 1];
    const pct = prox ? Math.round(100 * (m.pontos - LIGAS[li].min) / (prox.min - LIGAS[li].min)) : 100;
    eu = `<div class="rk-emblema com-img l-${LIGAS[li].id}">${ligaImg(LIGAS[li].id)}</div>`
      + `<b class="rk-ligaNome">${T.rank.liga(nomeLiga(li))}</b>`
      + `<div class="rk-meus"><span><i aria-hidden="true">${ic('posicao')}</i><small>${T.rank.posicao}</small><b>#${num(cls.posicao)}</b></span><span><i aria-hidden="true">${ic('pontos')}</i><small>${T.rank.pontos}</small><b>${num(m.pontos)}</b></span></div>`
      + `<div class="rk-barra"><i style="width:${pct}%"></i></div>`
      + `<small class="rk-falta">${prox ? T.rank.proxima(prox.min - m.pontos, nomeLiga(li + 1)) : T.rank.topo}</small>`
      + `<small class="rk-vd">${T.rank.vd(m.vitorias, m.derrotas)}${m.seguidas >= 2 ? ` · ${T.rank.sequencia(m.seguidas).replace('🔥', ic('sequencia'))}` : ''}</small>`
      + `<button class="btn go rk-jogar" data-act="rk-jogar">${ic('jogar-rank', 'ic-bt')} ${T.rank.jogar}</button>`;
  }
  const lista = cls ? cls.top.map((l, i) => linhaHtml(l, i + 1)).join('') : '';
  const fixo = cls?.eu && cls.posicao > cls.top.length
    ? `<ol class="rk-lista rk-fixo">${linhaHtml(cls.eu!, cls.posicao)}</ol>`
    : '';
  // achar a própria posição rápido: dentro do Top 100, um botão rola a lista até a sua linha
  const minha = cls?.eu && cls.posicao <= cls.top.length ? `<button class="rk-minha" data-act="rk-minha">${ic('minha-posicao')} ${T.rank.minhaPosicao}</button>` : '';
  return `<div class="ov ranking cosmo-fundo"><div class="panel wide rk-painel painel-cosmico" style="--rc:${r.c}">${topo}`
    + `<div class="rk-corpo"><div class="rk-eu">${eu}<button class="rk-recomp-bt" data-act="rk-recomp">${BAU}<span>${T.rank.recompensas}</span></button></div>`
    + `<div class="rk-direita"><div class="rk-lista-topo"><b class="rk-lista-tit">${T.rank.rankingTemporada}</b>${minha}</div><ol class="rk-lista">${lista}</ol>${fixo}</div></div></div></div>`;
}

const BAU = `<img class="rk-bau" src="${bauUrl}" alt="" draggable="false">`;

/** Janela "Recompensas da temporada": como ganhar pontos e o prêmio de cada liga (a do jogador em destaque). */
export function recompensasRankHtml(pontos: number | null, dias: number): string {
  const minha = pontos === null ? -1 : ligaDe(pontos);
  const linha = (ic2: string, txt: string, v: string, cls = '') => `<li class="${cls}"><span class="rr-ic">${ic2}</span><span class="rr-txt">${txt}</span><b>${v}</b></li>`;
  const pts = linha(ic('trofeu'), T.rank.ptVitoria, `+${VITORIA}`, 'bom')
    + linha(ic('posicao'), T.rank.ptRival, `${T.rank.ate} +${BONUS_MAX}`, 'bom')
    + linha(ic('sequencia'), T.rank.ptSequencia, `+${BONUS_SEQUENCIA}`, 'bom')
    + linha(ic('escudo'), T.rank.ptEmpate, `+${EMPATE}`)
    + linha(ic('derrota'), T.rank.ptDerrota, `−${DERROTA}`, 'ruim');
  const premio = (pz: { poeira: number; gemas: number }) => `${num(pz.poeira)} ${ic('poeira')}${pz.gemas ? ` + ${pz.gemas} ${ic('gema')}` : ''}`;
  const ligas = LIGAS.map((l, i) => `<li class="rr-liga${i === minha ? ' minha' : ''}">${ligaImg(l.id, 'rr-emb')}<span class="rr-nome"><b>${nomeLiga(i)}</b><small>${num(l.min)} ${T.rank.pontos}${LIGAS_PISO.includes(i) ? ` · ${ic('escudo')}` : ''}${i === minha ? ` · ${T.rank.suaLiga}` : ''}</small></span><span class="rr-premio">${premio(PREMIO_LIGA[i])}</span></li>`).join('')
    + `<li class="rr-liga top10">${ligaImg('top10', 'rr-emb')}<span class="rr-nome"><b>${T.rank.top10}</b><small>${T.rank.trofeuExtra}</small></span><span class="rr-premio">+${GEMAS_TOP10} ${ic('gema')}</span></li>`;
  return `<div class="ov rk-recomp cosmo-fundo"><div class="panel wide painel-cosmico"><div class="gtop rr-topo"><h2 class="titulo-faixa">${BAU}${T.rank.recompensas}</h2><button class="m-fecha" data-act="rk-recomp-fechar" aria-label="${T.sair}">✕</button></div>`
    + `<div class="rr-corpo"><section class="rr-pontos"><h3>${T.rank.comoPontos}</h3><ul>${pts}</ul><p class="rr-nota">${T.rank.nuncaCai}</p><p class="rr-nota">${ic('temporada')} ${T.rank.termina(dias)} · ${T.rank.virada}</p></section>`
    + `<section class="rr-ligas"><h3>${T.rank.premioFim}</h3><ul>${ligas}</ul></section></div></div></div>`;
}

/** Tempo decorrido da busca (m:ss). */
export const tempoBusca = (ms: number) => { const t = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

/** Procurando adversário: roda do zodíaco com a lupa girando; ao achar, o avatar do rival aparece no centro. */
export function buscaHtml(achou: Rival | null, decorrido = 0): string {
  // ao achar: o signo real do rival fica aceso na roda e o medalhão dele aparece no centro
  const roda = ORDER.map((k, i) => `<i class="${achou?.signo === k ? 'dele' : ''}" style="--a:${i * 30}deg;--i:${i}">${RACES[k].g}</i>`).join('');
  const centro = achou ? `<span class="rk-radar-sg rk-medalhao" style="--rc:${RACES[achou.signo].c}" title="${RACES[achou.signo].n}">${sgImg(achou.signo)}</span>`
    : '<span class="rk-lupa" aria-hidden="true"><i class="rk-lente"></i><i class="rk-cabo"></i></span>';
  return `<div class="ov rk-busca rk-busca2 cosmo-fundo${achou ? ' achou' : ''}" role="status" aria-live="polite">`
    + '<span class="vs2-logo rk-busca-logo" role="img" aria-label="Cosmic Citadel"></span>'
    + `<div class="rk-mira"><span class="rk-orbita o1" aria-hidden="true"></span><span class="rk-orbita o2" aria-hidden="true"></span>`
    + `<span class="rk-roda" aria-hidden="true">${roda}</span><span class="rk-nucleo">${centro}</span></div>`
    + (achou ? `<p class="rk-status">${T.rank.achou}</p><p class="rk-achou-nome"><i class="fim2-louro" aria-hidden="true"></i><b>${esc(achou.nome)}</b><i class="fim2-louro d" aria-hidden="true"></i></p>`
      : `<p class="rk-status">${T.rank.procurandoCurto}<span class="rk-pontos" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></p>`
        + `<p class="rk-tempo">⏳ ${T.rank.tempoBusca}: <b>${tempoBusca(decorrido)}</b></p>`
        + `<button class="btn rc rk-cancelar" data-act="rk-cancelar">${T.cancelar}</button>`)
    + '</div>';
}

/** Criatura que representa o rival: a lendária do signo dele (ou outra forte com arte). */
function figuraRival(r: Rival): string {
  // o mesmo jogador da arena aparece sempre com o mesmo campeão: a criatura do avatar dele, se tiver
  const doAvatar = r.avatar.startsWith('av-') && !r.avatar.startsWith('av-sg-') ? r.avatar.slice(3) : '';
  if (doAvatar && ARTE[doAvatar]) return doAvatar;
  for (const n of ['25', '24', '23', '22']) if (ARTE[r.signo + n]) return r.signo + n;
  return '';
}

export function vsRankHtml(deck: DeckMontado, rival: Rival, meus: number, tempo: number, saindo = false, campeao = '', nome = ''): string {
  const [a, b] = deck.signos;
  const sg = (s: typeof a) => `<i style="--rc:${RACES[s].c}">${sgImg(s)}</i>`;
  const fr = figuraRival(rival), comprado = !!campeaoCid(campeao), fj = campeaoCid(campeao) ?? figuraJogador(deck, fr);
  const li = ligaDe(rival.pontos), lm = ligaDe(meus);
  // roda do zodíaco atrás do VS: os 12 símbolos em volta
  const roda = ORDER.map((k, i) => `<i style="--a:${i * 30}deg">${RACES[k].g}</i>`).join('');
  return `<div class="desafio t-rank vs2${saindo ? ' sai' : ''}" data-act="desafio-ir" style="--rc:${RACES[rival.signo].c};--rj:${RACES[a].c};--tempo:${tempo}ms" role="dialog" aria-label="${T.rank.achou}">`
    + '<div class="vs2-fundo" aria-hidden="true"></div><div class="df-raios"></div><div class="vs2-chao" aria-hidden="true"></div>'
    + `<div class="df-topo"><span class="vs2-logo" role="img" aria-label="Cosmic Citadel"></span><small class="vs2-modo">${ic('trofeu')}${T.rank.titulo}</small><b>${T.rank.achou}</b></div>`
    + `<div class="df-lado df-voce"><div class="df-fig">${fj ? (comprado ? campeaoFig(fj, 'df-img') : criatura(fj, 'df-img')) : ''}</div>`
    + `<span class="df-sg">${sg(a)}${b !== a ? sg(b) : ''}</span><b class="vs2-nome">${esc(nome || T.voce)}</b>`
    + `<small class="vs2-info"><span>${ligaImg(LIGAS[lm].id, 'ic')} ${num(meus)} ${T.rank.pontos}</span><span>${nomeDeckMontado(deck)}</span></small></div>`
    + `<div class="df-vs"><span class="vs2-feixe" aria-hidden="true"></span><span class="vs2-roda" aria-hidden="true">${roda}</span><span class="vs2-orbe">VS</span></div>`
    + `<div class="df-lado df-rival"><div class="df-fig">${fr ? campeaoFig(fr, 'df-img', true) : sgImg(rival.signo, 'df-emoji')}</div>`
    + `<span class="df-sg">${sg(rival.signo)}${rival.signo2 !== rival.signo ? sg(rival.signo2) : ''}</span><b class="vs2-nome">${esc(rival.nome)}</b>`
    + `<small class="vs2-info"><span>${ligaImg(LIGAS[li].id, 'ic')} ${T.rank.liga(nomeLiga(li))}</span><span>${num(rival.pontos)} ${T.rank.pontos}</span></small></div>`
    + `<div class="df-dica"><i aria-hidden="true">◆◆</i>${T.toqueParaLutar}<i aria-hidden="true">◆◆</i></div><div class="df-barra"><i></i></div></div>`;
}

/** Janela do prêmio de fim de temporada. */
export function premioTemporadaHtml(p: PremioTemporada): string {
  return `<div class="ov rk-premio"><div class="panel"><h2>${T.rank.premioTemporada(RACES[p.signo].n)}</h2>`
    + `<div class="rk-emblema com-img l-${LIGAS[p.liga].id}">${ligaImg(p.top10 ? 'top10' : LIGAS[p.liga].id)}</div>`
    + `<p>${T.rank.premioLiga(ligaNome(p.liga))}</p>${p.top10 ? `<p class="rk-top10">${T.rank.premioTop10}</p>` : ''}`
    + `<p class="fim-premio"><b>+${num(p.poeira)} ${ic('poeira')}${p.gemas ? ` · +${p.gemas} ${ic('gema')}` : ''}</b></p>`
    + `<button class="btn go" data-act="rk-premio-ok">OK</button></div></div>`;
}
