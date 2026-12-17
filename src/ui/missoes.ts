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

function premioTexto(pr: PremioLogin): string {
  const partes: string[] = [];
  if (pr.poeira) partes.push(`${pr.poeira} ${ic('poeira')}`);
  if (pr.cartas) partes.push(pr.cartas.r === 'qualquer' ? T.nCartas(pr.cartas.n) : pr.cartas.r === 'c' ? T.cartaComum : pr.cartas.r === 'r' ? T.cartaRara : T.cartaEpica);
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

/** Aba Semanais: o Baú Semanal à esquerda e as 4 missões da semana à direita. */
function semanaisHtml(p: Progresso, agora: Date): string {
  const min = minutosAteSegunda(agora), d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60);
  const feitas = p.semanais.lista.filter(x => x.coletada).length, total = p.semanais.lista.length;
  const pronto = bauSemanaPronto(p);
  const lado = `<div class="ms-lado ms-bau-sem${pronto ? ' pronto' : ''}"><img class="ms-lado-arte" src="${DIAS_LOGIN[6]}" alt="" draggable="false"><b class="ms-lado-tit">${T.bauSemana}</b>`
    + `<small>${T.bauSemanaDesc(BAU_SEMANA_POEIRA)}</small><span class="ms-pontos">${p.semanais.lista.map(x => `<i class="${x.coletada ? 'on' : ''}"></i>`).join('')}<em>${feitas}/${total}</em></span>`
    + (pronto ? `<button class="btn go" data-act="sbau">${T.abrirBau}</button>` : p.semanais.bau ? `<span class="ms-estado ok">✓ ${T.resgatada}</span>` : '')
    + `<span class="ms-tempo">${ic('temporada')} ${T.novasEm}: <b>${T.tempoDH(d, h)}</b></span></div>`;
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
  return lado + `<div class="ms-cab"><h3 class="ms-h">${ic('trofeu')}${T.missoesSemana}</h3></div><div class="ms-lista">${lista}</div>`;
}

/** Aba Amigos: código para convidar, prêmios, metas e o campo para usar o código de um amigo. */
function amigosHtml(p: Progresso, a: DadosAmigos): string {
  const topo = `<div class="ms-lado ms-convite"><img class="ms-lado-arte" src="${bauUrl}" alt="" draggable="false"><b class="ms-lado-tit">${T.cvTitulo}</b><small>${T.cvDesc(PARTIDAS_CONVITE)}</small>`
    + `<span class="cv-premios"><span>${T.cvVoceGanha}: <b>${premioConviteTxt(PREMIO_PADRINHO)}</b></span><span>${T.cvAmigoGanha}: <b>${premioConviteTxt(PREMIO_CONVIDADO)}</b></span></span>`;
  if (a.estado !== 'ok' || !a.meu) {
    const txt = a.estado === 'conta' ? T.cvPrecisaConta : a.estado === 'erro' ? T.cvErro : T.cvCarregando;
    const bt = a.estado === 'conta' ? `<button class="btn go mini" data-act="config">${T.rank.entrar}</button>` : a.estado === 'erro' ? `<button class="btn rc mini" data-act="cv-recarregar">${T.rank.tentar}</button>` : '';
    return topo + '</div>' + `<div class="ms-cab"><h3 class="ms-h">${ic('premio')}${T.abaAmigos}</h3></div><div class="ms-lista"><p class="cv-aviso">${txt}</p>${bt}</div>`;
  }
  const m = a.meu;
  const codigo = `<div class="cv-codigo"><small>${T.cvSeuCodigo}</small><b>${m.codigo}</b><span class="cv-bts"><button class="btn go mini" data-act="cv-convidar">${T.cvConvidar}</button>`
    + `<button class="btn rc mini cv-pegar${m.aPagar ? ' tem' : ''}" data-act="cv-pegar">${T.cvPegar}${m.aPagar ? ` <em>${m.aPagar}</em>` : ''}</button></span></div>`;
  const metas = METAS_CONVITE.map((mt, i) => {
    const feita = p.convite.metas.includes(i), pronta = !feita && m.confirmados >= mt.amigos;
    return `<div class="cv-meta${feita ? ' feita' : ''}${pronta ? ' pronta' : ''}"><b>${T.cvAmigosN(mt.amigos)}</b><span>${premioConviteTxt(mt.premio)}</span>${feita ? '<i class="ms-check">✓</i>' : pronta ? `<button class="btn go mini" data-act="cv-pegar">${T.resgatar}</button>` : ''}</div>`;
  }).join('');
  // quem foi convidado: campo para o código (contas novas) ou como está o convite
  const usar = p.convite.ganhou || m.confirmei ? `<p class="cv-status ok">✓ ${T.cvGanhou}</p>`
    : p.convite.usou || m.usei ? `<p class="cv-status">✓ ${T.cvUsado} · ${T.cvFaltam(Math.max(1, PARTIDAS_CONVITE - p.convite.partidas))}</p>`
    : `<div class="cv-usar"><small>${T.cvTemCodigo}</small><span><input id="cv-cod" class="cv-in" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${T.cvDigite}" value="${a.codigo.replace(/[^A-Z0-9]/gi, '')}"><button class="btn rc mini" data-act="cv-usar">${T.cvUsar}</button></span></div>`;
  return topo + codigo + usar + (a.msg ? `<p class="cv-msg">${a.msg}</p>` : '') + '</div>'
    + `<div class="ms-cab"><h3 class="ms-h">${ic('premio')}${T.abaAmigos}</h3><span class="ms-tempo"><b>${T.cvConfirmados(m.confirmados)}</b>${m.pendentes ? ` · ${T.cvJogando(m.pendentes)}` : ''}</span></div>`
    + `<div class="ms-lista cv-metas">${metas}</div>`;
}

/** Estado da janela: aba, explicação aberta e missão esperando confirmar a troca. */
export interface TelaMissoes { ajuda: boolean; trocar: string | null; aba?: 'dia' | 'semana' | 'amigos' }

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
  const aba = tm.aba ?? 'dia';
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
  const ponto = (on: boolean) => (on ? '<i class="ms-aba-ponto" aria-hidden="true"></i>' : '');
  const abas = `<span class="ms-abas">${([['dia', T.abaDiarias, loginDisponivel(p, dia) || p.missoes.lista.some(pronta) || bauPronto(p)], ['semana', T.abaSemanais, p.semanais.lista.some(prontaSemana) || bauSemanaPronto(p)], ['amigos', T.abaAmigos, !!amigos.meu?.aPagar]] as const)
    .map(([id, nome, tem]) => `<button class="vs-aba ms-aba${aba === id ? ' on' : ''}" data-act="maba" data-a="${id}" aria-pressed="${aba === id}">${nome}${ponto(tem)}</button>`).join('')}</span>`;
  const topo = `<div class="gtop ms-topo"><h2 class="titulo-faixa"><span class="ms-tit-ic" aria-hidden="true">${ic('missoes')}</span>${T.missoes}</h2>${abas}<span class="m-topo-bts">${moedasHtml(p)}<button class="m-fecha" data-act="fechar" aria-label="${T.sair}">✕</button></span></div>`;
  if (aba !== 'dia') return `<div class="ov missoes missoes2 cosmo-fundo aba-${aba}"><div class="panel wide painel-cosmico">${topo}${aba === 'semana' ? semanaisHtml(p, agora) : amigosHtml(p, amigos)}</div></div>`;
  return `<div class="ov missoes missoes2 cosmo-fundo aba-dia"><div class="panel wide painel-cosmico">${topo}`
    + `<div class="ms-trilha-caixa"><div class="ms-prog"><small>${T.progressoDiario}</small><b>★ ${feitos}/${CALENDARIO.length}</b></div>`
    + `<div class="ms-rolar-dias"><div class="ms-dias" style="--pct:${pctTrilha}%">${dias}<span class="ms-linha" aria-hidden="true"><i></i></span></div></div>${seq}</div>`
    + `<div class="ms-cab"><h3 class="ms-h"><span aria-hidden="true">🎯</span>${T.missoesDiarias}</h3><span class="ms-tempo">⏳ ${T.atualizamEm}: <b>${tempoAteMeiaNoite(agora)}</b></span>`
    + `<button class="ms-info${tm.ajuda ? ' on' : ''}" data-act="majuda" aria-label="${T.comoFunciona}" aria-expanded="${tm.ajuda}">i</button></div>`
    + (tm.ajuda ? `<p class="ms-ajuda">${T.ajudaMissoes}</p>` : '')
    + `<div class="ms-lista">${lista}${bau}</div></div></div>`;
}
