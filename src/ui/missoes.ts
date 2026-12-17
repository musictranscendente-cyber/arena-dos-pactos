// Janela de missões: calendário de 7 dias, missões do dia (com a de compartilhar) e o Baú Diário.
import { emPortal } from '../services/anuncios';
import { T } from '../data/textos';
import {
  bauPronto, BAU_CARTAS, BAU_POEIRA, CALENDARIO, COMPARTILHAR, diasSeguidos, loginDisponivel, missao, passoLogin, pronta, type PremioLogin,
} from '../meta/missoes';
import type { Progresso } from '../meta/progresso';
import { lembreteDisponivel, lembreteLigado } from '../services/lembrete';
import { moedasHtml } from './colecao';
import { DIAS_LOGIN, ic } from './icones';

function premioTexto(pr: PremioLogin): string {
  const partes: string[] = [];
  if (pr.poeira) partes.push(`${pr.poeira} ${ic('poeira')}`);
  if (pr.cartas) partes.push(pr.cartas.r === 'qualquer' ? T.nCartas(pr.cartas.n) : pr.cartas.r === 'c' ? T.cartaComum : pr.cartas.r === 'r' ? T.cartaRara : T.cartaEpica);
  if (pr.gemas) partes.push(`${pr.gemas} ${ic('gema')}`);
  return partes.join(' + ');
}


/** Há algo para coletar (para o aviso no botão de Missões). */
export function temColeta(p: Progresso, dia: string): boolean {
  return loginDisponivel(p, dia) || p.missoes.lista.some(pronta) || bauPronto(p);
}

/** Estado da janela: explicação aberta e missão esperando confirmar a troca. */
export interface TelaMissoes { ajuda: boolean; trocar: string | null }

/** Tempo até a meia-noite do aparelho (quando as missões trocam). */
export function tempoAteMeiaNoite(agora: Date): string {
  const meia = new Date(agora); meia.setHours(24, 0, 0, 0);
  const min = Math.max(1, Math.ceil((meia.getTime() - agora.getTime()) / 60000));
  return T.tempoHM(Math.floor(min / 60), min % 60);
}

const ICONE_MISSAO: Record<string, string> = {
  vitoria: ic('trofeu'), partida: ic('batalha'), invocar: ic('ataque'), magia: ic('regras'), queimar: ic('queimar'), danoHeroi: ic('finalizacao'), abater: ic('derrota'), fase: ic('campanha'), compartilhar: ic('compartilhar'),
};

export function missoesHtml(p: Progresso, dia: string, tm: TelaMissoes = { ajuda: false, trocar: null }, agora = new Date()): string {
  const hoje = loginDisponivel(p, dia);
  // se faltou um dia, a sequência volta ao Dia 1
  const passo = passoLogin(p, dia);
  // dias já resgatados neste ciclo de 7 (depois do 7º, o ciclo recomeça no dia seguinte)
  const feitos = hoje ? passo : p.login.passo === 0 ? CALENDARIO.length : p.login.passo;
  const proximo = hoje ? passo + 1 : p.login.passo % CALENDARIO.length;
  const dias = CALENDARIO.map((pr, i) => {
    const feito = i < feitos && !(hoje && i >= passo);
    const atual = i === passo && hoje;
    const amanha = i === proximo && !(feitos === CALENDARIO.length && hoje);
    const estado = atual ? `<button class="btn go mini" data-act="login">${T.resgatar}</button>`
      : feito ? `<i class="ms-check" aria-label="${T.resgatada}">✓</i>` : `<i class="ms-cadeado" title="${T.bloqueadoAte(i + 1)}" aria-label="${T.bloqueadoAte(i + 1)}">🔒</i>`;
    const tag = atual ? `<em class="ms-tag hoje">${T.hojeTag}</em>` : amanha ? `<em class="ms-tag amanha">${T.amanha}</em>` : '';
    return `<div class="ms-dia${atual ? ' atual' : ''}${feito ? ' feito' : ''}${amanha ? ' prox' : ''}${!atual && !feito ? ' bloq' : ''}${i === CALENDARIO.length - 1 ? ' final' : ''}">`
      + `${tag}<small>${T.diaN(i + 1)}</small><img class="ms-arte" src="${DIAS_LOGIN[i]}" alt="" draggable="false"><b>${premioTexto(pr)}</b>${estado}<span class="ms-no" aria-hidden="true">★</span></div>`;
  }).join('');
  // sequência, contador para o próximo prêmio e o lembrete (só no app)
  const seguidos = diasSeguidos(p, dia);
  const aviso = hoje ? `<span class="ms-seq-txt">${T.naoQuebre}</span>`
    : `<span class="ms-seq-txt"><b>${ic('temporada')} ${T.volteAmanha(proximo + 1)}</b> · ${premioTexto(CALENDARIO[proximo])} <em class="ms-relogio">${tempoAteMeiaNoite(agora)}</em></span>`;
  const sino = lembreteDisponivel() ? `<button class="ms-sino${lembreteLigado() ? ' on' : ''}" data-act="lembrete" aria-pressed="${lembreteLigado()}">🔔 ${lembreteLigado() ? T.lembreteLigado : T.lembrar}</button>` : '';
  const seq = `<div class="ms-seq"><span class="ms-fogo">${ic('sequencia')}<b>${T.sequenciaN(seguidos)}</b></span>${aviso}${sino}</div>`;
  const pctTrilha = Math.round((Math.max(0, feitos - 0.5) / (CALENDARIO.length - 1)) * 100);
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
  return `<div class="ov missoes missoes2 cosmo-fundo"><div class="panel wide painel-cosmico"><div class="gtop ms-topo"><h2 class="titulo-faixa"><span class="ms-tit-ic" aria-hidden="true">📜</span>${T.missoes}</h2><span class="m-topo-bts">${moedasHtml(p)}`
    + `<button class="m-fecha" data-act="fechar" aria-label="${T.sair}">✕</button></span></div>`
    + `<div class="ms-trilha-caixa"><div class="ms-prog"><small>${T.progressoDiario}</small><b>★ ${feitos}/${CALENDARIO.length}</b></div>`
    + `<div class="ms-rolar-dias"><div class="ms-dias" style="--pct:${pctTrilha}%">${dias}<span class="ms-linha" aria-hidden="true"><i></i></span></div></div>${seq}</div>`
    + `<div class="ms-cab"><h3 class="ms-h"><span aria-hidden="true">🎯</span>${T.missoesDiarias}</h3><span class="ms-tempo">⏳ ${T.atualizamEm}: <b>${tempoAteMeiaNoite(agora)}</b></span>`
    + `<button class="ms-info${tm.ajuda ? ' on' : ''}" data-act="majuda" aria-label="${T.comoFunciona}" aria-expanded="${tm.ajuda}">i</button></div>`
    + (tm.ajuda ? `<p class="ms-ajuda">${T.ajudaMissoes}</p>` : '')
    + `<div class="ms-lista">${lista}${bau}</div></div></div>`;
}
