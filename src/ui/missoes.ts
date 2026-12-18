// Janela de missões: calendário de 7 dias, missões do dia (com a de compartilhar) e o Baú Diário.
import { emPortal } from '../services/anuncios';
import { T } from '../data/textos';
import {
  BAU_SEMANA_POEIRA, bauPronto, BAU_CARTAS, BAU_POEIRA, bauSemanaPronto, CALENDARIO, COMPARTILHAR, diasSeguidos, loginDisponivel, minutosAteSegunda, missao, missaoSemana, passoLogin, pronta, prontaSemana, type Missao, type PremioLogin,
} from '../meta/missoes';
import type { Progresso } from '../meta/progresso';
import { lembreteDisponivel, lembreteLigado } from '../services/lembrete';
import type { MeuConvite } from '../services/convites';
import { METAS_CONVITE, PARTIDAS_CONVITE, PREMIO_CONVIDADO, PREMIO_PADRINHO, type PremioConvite } from '../meta/convites';
import { moedasHtml } from './colecao';
import { DIAS_LOGIN, ic } from './icones';
import bauUrl from './img/hub/pacotes-ic.webp';
import { itemVisual, temVisual } from '../meta/cosmeticos';
import { avatarHtml, casaTabuleiro, nomeVisual, temArteExclusiva } from './visual';

/** Prêmio exclusivo ainda por conquistar (com arte no jogo): aparece em destaque nas Missões para dar vontade. */
function exclusivoPendente(p: Progresso, id: string) {
  const i = itemVisual(id);
  return i && temArteExclusiva(i) && !temVisual(p, id) ? i : undefined;
}

function premioTexto(pr: PremioLogin): string {
  const partes: string[] = [];
  if (pr.poeira) partes.push(`${pr.poeira} ${ic('poeira')}`);
  if (pr.cartas) partes.push(pr.cartas.r === 'qualquer' ? T.nCartasAleatorias(pr.cartas.n) : pr.cartas.r === 'c' ? T.cartaComum : pr.cartas.r === 'r' ? T.cartaRara : T.cartaEpica);
  if (pr.gemas) partes.push(`${pr.gemas} ${ic('gema')}`);
  return partes.join(' + ');
}


/** Há algo para coletar (para o aviso no botão de Missões). */
export function temColeta(p: Progresso, dia: string): boolean {
  return loginDisponivel(p, dia) || p.missoes.lista.some(pronta) || bauPronto(p) || p.semanais.lista.some(prontaSemana) || bauSemanaPronto(p);
}

/** Texto do tipo de missão (as semanais usam o mesmo texto das diárias do mesmo tipo). */
const BASE_TEXTO: Record<string, string> = { vitoria: 'vencer2', partida: 'jogar3', invocar: 'invocar10', magia: 'magias4', queimar: 'queimar3', danoHeroi: 'dano30', abater: 'abater8', fase: 'fase1', compartilhar: 'compartilhar' };
const textoMissao = (m: Missao) => (T.missaoTexto[m.id] ?? T.missaoTexto[BASE_TEXTO[m.tipo]])?.(m.alvo) ?? m.id;

function premioConviteTxt(pr: PremioConvite): string {
  const partes: string[] = [];
  if (pr.poeira) partes.push(`${pr.poeira} ${ic('poeira')}`);
  if (pr.gemas) partes.push(`${pr.gemas} ${ic('gema')}`);
  if (pr.cartas) partes.push(`${pr.cartas} ${ic('carta')}`);
  if (pr.epicas) partes.push(T.cartaEpica);
  return partes.join(' ');
}

/** Uma faixa larga no topo da aba: arte, título e explicação à esquerda, o resto à direita. */
const faixa = (cls: string, arte: string, tit: string, desc: string, direita: string) =>
  `<section class="ms3-faixa ${cls}"><img class="ms3-arte" src="${arte}" alt="" draggable="false"><div class="ms3-faixa-txt"><b>${tit}</b><small>${desc}</small></div><div class="ms3-faixa-dir">${direita}</div></section>`;
const cabecalho = (icone: string, tit: string, extra = '') => `<div class="ms3-cab"><h3 class="ms-h">${icone}${tit}</h3>${extra}</div>`;

/** Aba Semanais: o Baú Semanal numa faixa e, embaixo, as 4 missões da semana. */
function semanaisHtml(p: Progresso, agora: Date): string {
  const min = minutosAteSegunda(agora), d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60);
  const feitas = p.semanais.lista.filter(x => x.coletada).length, total = p.semanais.lista.length;
  const pronto = bauSemanaPronto(p);
  const acaoBau = pronto ? `<button class="btn go mini" data-act="sbau">${T.abrirBau}</button>` : p.semanais.bau ? `<span class="ms-estado ok">✓ ${T.resgatada}</span>` : '';
  const topo = faixa(`ms3-bau${pronto ? ' pronto' : ''}`, DIAS_LOGIN[6], T.bauSemana, T.bauSemanaDesc(BAU_SEMANA_POEIRA),
    `<span class="ms-pontos">${p.semanais.lista.map(x => `<i class="${x.coletada ? 'on' : ''}"></i>`).join('')}<em>${feitas}/${total}</em></span>${acaoBau}`);
  const lista = p.semanais.lista.map(md => {
    const m = missaoSemana(md.id);
    if (!m) return '';
    const feita = Math.min(md.prog, m.alvo), pct = Math.round((feita / m.alvo) * 100), ok = prontaSemana(md);
    const acao = md.coletada ? `<span class="ms-estado ok">✓ ${T.resgatada}</span>`
      : ok ? `<button class="btn go mini ms-resgatar" data-act="scoletar" data-id="${m.id}">${T.resgatar}</button>` : '';
    return `<div class="ms-m${md.coletada ? ' ok resgatada' : ok ? ' ok pronta' : ''}"><span class="ms-ic" aria-hidden="true">${ICONE_MISSAO[m.tipo] ?? ic('pontos')}</span>`
      + `<div class="ms-txt"><b>${textoMissao(m)}</b>`
      + `<span class="ms-barra" role="progressbar" aria-valuemin="0" aria-valuemax="${m.alvo}" aria-valuenow="${feita}"><i style="width:${pct}%"></i><em>${feita}/${m.alvo}</em></span></div>`
      + `<span class="ms-premio">+${m.poeira} ${ic('poeira')} +${m.gemas} ${ic('gema')}</span><span class="ms-acao">${acao}</span></div>`;
  }).join('');
  return topo + cabecalho(ic('trofeu'), T.missoesSemana, `<span class="ms-tempo">${ic('temporada')} ${T.novasEm}: <b>${T.tempoDH(d, h)}</b></span>`) + `<div class="ms-lista">${lista}</div>`;
}

/** Aba Amigos: faixa com os prêmios, linha do código (convidar / usar código de amigo) e as metas. */
function amigosHtml(p: Progresso, a: DadosAmigos): string {
  const premios = `<span class="cv-premios"><span>${T.cvVoceGanha}: <b>${premioConviteTxt(PREMIO_PADRINHO)}</b></span><span>${T.cvAmigoGanha}: <b>${premioConviteTxt(PREMIO_CONVIDADO)}</b></span></span>`;
  const topo = faixa('ms3-convite', bauUrl, T.cvTitulo, T.cvDesc(PARTIDAS_CONVITE), premios);
  if (a.estado !== 'ok' || !a.meu) {
    const txt = a.estado === 'conta' ? T.cvPrecisaConta : a.estado === 'erro' ? T.cvErro : T.cvCarregando;
    const bt = a.estado === 'conta' ? `<button class="btn go mini" data-act="config">${T.rank.entrar}</button>` : a.estado === 'erro' ? `<button class="btn rc mini" data-act="cv-recarregar">${T.rank.tentar}</button>` : '';
    return topo + `<div class="ms3-linha cv-aviso-linha"><p class="cv-aviso">${txt}</p>${bt}</div>`;
  }
  const m = a.meu;
  // quem foi convidado: campo para o código (contas novas) ou como está o convite
  const usar = p.convite.ganhou || m.confirmei ? `<p class="cv-status ok">✓ ${T.cvGanhou}</p>`
    : p.convite.usou || m.usei ? `<p class="cv-status">✓ ${T.cvUsado} · ${T.cvFaltam(Math.max(1, PARTIDAS_CONVITE - p.convite.partidas))}</p>`
    : `<div class="cv-usar" title="${T.cvTemCodigo}"><small>${T.cvTemCodigo}</small><input id="cv-cod" class="cv-in" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${T.cvDigite}" aria-label="${T.cvTemCodigo}" value="${a.codigo.replace(/[^A-Z0-9]/gi, '')}"><button class="btn rc mini" data-act="cv-usar">${T.cvUsar}</button></div>`;
  const linha = `<div class="ms3-linha"><div class="cv-codigo"><small>${T.cvSeuCodigo}</small><b>${m.codigo}</b><button class="btn go mini" data-act="cv-convidar">${T.cvConvidar}</button>`
    + `<button class="btn rc mini cv-pegar${m.aPagar ? ' tem' : ''}" data-act="cv-pegar">${T.cvPegar}${m.aPagar ? ` <em>${m.aPagar}</em>` : ''}</button></div>${usar}</div>`;
  const embaixador = exclusivoPendente(p, 'av-embaixador');
  const metas = METAS_CONVITE.map((mt, i) => {
    const feita = p.convite.metas.includes(i), pronta = !feita && m.confirmados >= mt.amigos;
    // meta de 3 amigos: + o avatar exclusivo animado (bem visível)
    const excl = mt.amigos === 3 ? embaixador : undefined;
    return `<div class="cv-meta${feita ? ' feita' : ''}${pronta ? ' pronta' : ''}${excl ? ' com-excl' : ''}">${excl ? `<span class="cv-excl">${avatarHtml(excl.id, 'aries', 'cv-excl-av', true)}<em>✦ ${T.vis.exclusivo}</em></span>` : ''}<b>${T.cvAmigosN(mt.amigos)}</b><span>${premioConviteTxt(mt.premio)}${excl ? ` + <strong>${nomeVisual(excl)}</strong>` : ''}</span>${feita ? '<i class="ms-check">✓</i>' : pronta ? `<button class="btn go mini" data-act="cv-pegar">${T.resgatar}</button>` : ''}</div>`;
  }).join('');
  return topo + linha + cabecalho(ic('premio'), T.abaAmigos, `<span class="ms-tempo"><b>${T.cvConfirmados(m.confirmados)}</b>${m.pendentes ? ` · ${T.cvJogando(m.pendentes)}` : ''}</span>`)
    + `<div class="cv-metas">${metas}</div>`;
}

/** Estado da janela: aba, explicação aberta e missão esperando confirmar a troca. */
export interface TelaMissoes { ajuda: boolean; trocar: string | null; aba?: 'seq' | 'dia' | 'semana' | 'amigos' }

/** Dados da aba Amigos (vêm da nuvem). */
export interface DadosAmigos { estado: 'conta' | 'carregando' | 'erro' | 'ok'; meu: MeuConvite | null; msg: string; codigo: string }

/** Tempo até a meia-noite do aparelho (quando as missões trocam). */
export function tempoAteMeiaNoite(agora: Date): string {
  const meia = new Date(agora); meia.setHours(24, 0, 0, 0);
  const min = Math.max(1, Math.ceil((meia.getTime() - agora.getTime()) / 60000));
  return T.tempoHM(Math.floor(min / 60), min % 60);
}

const ICONE_MISSAO: Record<string, string> = {
  vitoria: ic('trofeu'), partida: ic('batalha'), invocar: ic('ataque'), magia: ic('regras'), queimar: ic('queimar'), danoHeroi: ic('finalizacao'), abater: ic('derrota'), fase: ic('campanha'), compartilhar: ic('compartilhar'),
};

export function missoesHtml(p: Progresso, dia: string, tm: TelaMissoes = { ajuda: false, trocar: null }, agora = new Date(), amigos: DadosAmigos = { estado: 'conta', meu: null, msg: '', codigo: '' }): string {
  const hoje = loginDisponivel(p, dia);
  // sem aba escolhida: o prêmio do dia esperando abre a Sequência; senão, as missões do dia
  const aba = tm.aba ?? (hoje ? 'seq' : 'dia');
  // se faltou um dia, a sequência volta ao Dia 1
  const passo = passoLogin(p, dia);
  // dias já resgatados neste ciclo de 7 (depois do 7º, o ciclo recomeça no dia seguinte)
  const feitos = hoje ? passo : p.login.passo === 0 ? CALENDARIO.length : p.login.passo;
  const proximo = hoje ? passo + 1 : p.login.passo % CALENDARIO.length;
  const aurora = exclusivoPendente(p, 'tab-aurora');
  const dias = CALENDARIO.map((pr, i) => {
    const feito = i < feitos && !(hoje && i >= passo);
    const atual = i === passo && hoje;
    const amanha = i === proximo && !(feitos === CALENDARIO.length && hoje);
    const estado = atual ? `<button class="btn go mini" data-act="login">${T.resgatar}</button>`
      : feito ? `<i class="ms-check" aria-label="${T.resgatada}">✓</i>` : `<i class="ms-cadeado" title="${T.bloqueadoAte(i + 1)}" aria-label="${T.bloqueadoAte(i + 1)}">🔒</i>`;
    const tag = atual ? `<em class="ms-tag hoje">${T.hojeTag}</em>` : amanha ? `<em class="ms-tag amanha">${T.amanha}</em>` : '';
    return `<div class="ms-dia${atual ? ' atual' : ''}${feito ? ' feito' : ''}${amanha ? ' prox' : ''}${!atual && !feito ? ' bloq' : ''}${i === CALENDARIO.length - 1 ? ' final' : ''}">`
      + `${tag}<small>${T.diaN(i + 1)}</small><img class="ms-arte" src="${DIAS_LOGIN[i]}" alt="" draggable="false"><b>${premioTexto(pr)}</b>`
      // Dia 7 da primeira sequência: + o tabuleiro exclusivo Aurora Eterna (bem visível)
      + (i === CALENDARIO.length - 1 && aurora ? `<span class="ms-excl-tab" title="${nomeVisual(aurora)}"><img src="${casaTabuleiro(aurora.id)}" alt="" draggable="false"><em>✦ ${T.vis.exclusivo}</em></span>` : '')
      + `${estado}</div>`;
  }).join('');
  // sequência, contador para o próximo prêmio e o lembrete (só no app)
  const seguidos = diasSeguidos(p, dia);
  const aviso = hoje ? `<span class="ms-seq-txt">${T.naoQuebre}</span>`
    : `<span class="ms-seq-txt">${ic('temporada')} <b>${T.volteAmanha(proximo + 1)}</b> <em class="ms-relogio">${tempoAteMeiaNoite(agora)}</em></span>`;
  const sino = lembreteDisponivel() ? `<button class="ms-sino${lembreteLigado() ? ' on' : ''}" data-act="lembrete" aria-pressed="${lembreteLigado()}">🔔 ${lembreteLigado() ? T.lembreteLigado : T.lembrar}</button>` : '';
  const lista = p.missoes.lista.map(md => {
    const m = missao(md.id);
    // nos sites de jogos não há link para fora: a missão de compartilhar não aparece
    if (!m || (m.id === COMPARTILHAR.id && emPortal())) return '';
    const feita = Math.min(md.prog, m.alvo), pct = Math.round((feita / m.alvo) * 100);
    const comp = m.id === COMPARTILHAR.id, ok = pronta(md);
    const acao = md.coletada ? `<span class="ms-estado ok">✓ ${T.resgatada}</span>`
      : ok ? `<button class="btn go mini ms-resgatar" data-act="mcoletar" data-id="${m.id}">${T.resgatar}</button>`
      : comp ? `<button class="btn go mini" data-act="compartilhar">${T.compartilharBt}</button>`
      : !p.missoes.trocou ? `<button class="btn rc mini ms-trocar" data-act="mtrocar" data-id="${m.id}">⇄ ${T.trocarMissao.replace(/^\S+\s/, '')}</button>`
      : `<span class="ms-estado bloq" title="${T.trocaUsada}">🔒 ${T.trocaUsada}</span>`;
    const conf = tm.trocar === m.id && !md.coletada && !p.missoes.trocou
      ? `<div class="ms-conf" role="alertdialog"><p>${T.trocarPergunta}</p><span><button class="btn rc mini" data-act="mtrocar-nao">${T.cancelar}</button><button class="btn go mini" data-act="mtrocar-ok" data-id="${m.id}">${T.confirmar}</button></span></div>` : '';
    return `<div class="ms-m${md.coletada ? ' ok resgatada' : ok ? ' ok pronta' : ''}${comp ? ' comp' : ''}"><span class="ms-ic" aria-hidden="true">${ICONE_MISSAO[m.tipo] ?? ic('pontos')}</span>`
      + `<div class="ms-txt"><b>${T.missaoTexto[m.id]?.(m.alvo) ?? m.id}</b>`
      + `<span class="ms-barra" role="progressbar" aria-valuemin="0" aria-valuemax="${m.alvo}" aria-valuenow="${feita}"><i style="width:${pct}%"></i><em>${feita}/${m.alvo}</em></span></div>`
      + `<span class="ms-premio">+${m.poeira} ${ic('poeira')}</span><span class="ms-acao">${acao}</span>${conf}</div>`;
  }).join('');
  const bau = `<div class="ms-m ms-bau${bauPronto(p) ? ' pronto ok' : p.missoes.bau ? ' ok resgatada' : ''}"><span class="ms-ic ms-bau-ic" aria-hidden="true">🎁</span><div class="ms-txt"><b>${T.bauDiario}</b><small>${T.bauDesc(BAU_CARTAS, BAU_POEIRA)}</small></div>`
    + `<span class="ms-acao">${bauPronto(p) ? `<button class="btn go mini" data-act="bau">${T.abrirBau}</button>` : p.missoes.bau ? `<span class="ms-estado ok">✓ ${T.resgatada}</span>` : '<span class="ms-estado bloq">🔒</span>'}</span></div>`;
  const ponto = (on: boolean) => (on ? '<i class="ms-aba-ponto" aria-hidden="true"></i>' : '');
  const abas = `<span class="ms-abas">${([['seq', T.abaSequencia, loginDisponivel(p, dia)], ['dia', T.abaDiarias, p.missoes.lista.some(pronta) || bauPronto(p)], ['semana', T.abaSemanais, p.semanais.lista.some(prontaSemana) || bauSemanaPronto(p)], ['amigos', T.abaAmigos, !!amigos.meu?.aPagar]] as const)
    .map(([id, nome, tem]) => `<button class="vs-aba ms-aba${aba === id ? ' on' : ''}" data-act="maba" data-a="${id}" aria-pressed="${aba === id}">${nome}${ponto(tem)}</button>`).join('')}</span>`;
  const topo = `<div class="gtop ms-topo"><h2 class="titulo-faixa"><span class="ms-tit-ic" aria-hidden="true">${ic('missoes')}</span>${T.missoes}</h2>${abas}<span class="m-topo-bts">${moedasHtml(p)}<button class="m-fecha" data-act="fechar" aria-label="${T.sair}">✕</button></span></div>`;
  // Sequência: os 7 dias em destaque e a propaganda do tabuleiro exclusivo da primeira sequência completa
  const banner = aurora
    ? `<section class="ms3-faixa ms4-aurora"><span class="ms4-tab" aria-hidden="true">${`<img src="${casaTabuleiro(aurora.id)}" alt="" draggable="false">`.repeat(9)}</span>`
      + `<div class="ms3-faixa-txt"><small class="ms4-selo">✦ ${T.vis.exclusivo} · ${T.vis.naoVende}</small><b>${nomeVisual(aurora)}</b><small>${T.seqBanner}</small>`
      + `<span class="ms4-barra" role="progressbar" aria-valuemin="0" aria-valuemax="7" aria-valuenow="${Math.min(7, seguidos)}"><i style="width:${Math.round(100 * Math.min(7, seguidos) / 7)}%"></i><em>${Math.min(7, seguidos)}/7</em></span></div></section>`
    : `<p class="ms4-dica">${ic('sequencia')} ${T.naoQuebre}</p>`;
  const corpo = aba === 'semana' ? semanaisHtml(p, agora) : aba === 'amigos' ? amigosHtml(p, amigos)
    : aba === 'seq'
      ? `<section class="ms3-calendario ms4-seq">${cabecalho(ic('premio'), T.calendario, `<span class="ms-fogo">${ic('sequencia')}<b>${T.sequenciaN(seguidos)}</b></span>${aviso}${sino}`)}`
        + `<div class="ms3-dias">${dias}</div></section>${banner}`
    // Diárias: só as missões do dia e o baú
    : cabecalho(ic('pontos'), T.missoesDiarias, `<span class="ms-tempo">⏳ ${T.atualizamEm}: <b>${tempoAteMeiaNoite(agora)}</b></span><button class="ms-info${tm.ajuda ? ' on' : ''}" data-act="majuda" aria-label="${T.comoFunciona}" aria-expanded="${tm.ajuda}">i</button>`)
      + (tm.ajuda ? `<p class="ms-ajuda">${T.ajudaMissoes}</p>` : '')
      + `<div class="ms-lista">${lista}${bau}</div>`;
  return `<div class="ov missoes missoes2 ms3 cosmo-fundo aba-${aba}"><div class="panel wide painel-cosmico">${topo}<div class="ms3-corpo">${corpo}</div></div></div>`;
}
