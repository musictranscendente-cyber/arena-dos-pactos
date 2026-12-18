// Controla as telas e a partida contra a IA. Toda regra vem do motor; aqui só desenha e anima.
import { baixarAtualizacao, temVersaoNova } from '../services/atualizacao';
import { ehIdioma, IDIOMA, idiomaEscolhido, trocarIdioma } from '../data/idioma';
import { baseCid, card, CARDS, cardsOfSign, comNivel, nivelDe } from '../data/cards';
import type { Signo } from '../data/schema';
import { ORDER, RACES } from '../data/signos';
import { cardText, KW, T } from '../data/textos';
import { morph, EFEMERO } from './morph';
import { rarMinusc } from '../data/raridades';
import {
  applyAction, costOf, deckAleatorio, deckForte, doisSignos, DECK_SIZE, effAtk, newGame, resolveBattle, Rng, surrender,
  maxCopias, planTurnNivel, type DeckMontado, type Nivel,
  type Action, type Frame, type GameEvent, type GameState, type Side, type Target,
} from '../engine';
import { ajustarZooms, ATK_MS, relogioHtml, TEMPO_RODADA_MS, desistirHtml, endHtml, galleryHtml, gameHtml, startHtml, zoomHtml, type View, type Zoom } from './desenho';
import { toggleRot, tryLandscape } from './orientacao';
import { efeitoGeral, efeitosDeMagia, EXTRA_GERAL_MS, MAGIA_MS } from './efeitoMagia';
import { precarregar, precarregarVisiveis } from './precarga';
import arenaFundo from './img/arena-fundo-escuro.webp';
import { launch, shotsOf } from './projetil';
import { alternarSom, desbloquear, iconeSom, pausarSom, prefsSom, tocar, trilha, type Efeito } from './som';
import { reverTutorial, tutorialEntendi, tutorialFimDePartida, tutorialHtml, tutorialNovaPartida, tutorialPendente, tutorialPular } from './tutorial';
import { ic, ligaUrl } from './icones';
import { morfar } from './morfar';
import { configHtml, type TelaConfig } from './config';
import { entrarEmail, entrarGoogle, iniciarNuvem, logado, nuvemAtiva, restaurarBackup, sair } from '../services/nuvem';
import { idiomaInicialHtml } from './idiomaInicial';
import { entrarHtml } from './entrar';
import { anotar, marco } from '../services/estatisticas';
import { contarParaAvaliacao, pedirAvaliacao } from '../services/avaliacao';
import { convitePendente, lerConviteDaInstalacao, limparConvitePendente } from '../services/convitePendente';
import { compartilharImagem, desenharConquista, linkConvite } from './compartilharImagem';
import { PREMIO_VOLTA, registrarAcesso } from '../meta/volta';
import { artUrl } from '../data/arte';
import { emPortal, anuncioIntervalo, anuncioRecompensa, avisarCarregou, avisarJogando, iniciarAnuncios, temAnuncios } from '../services/anuncios';
import { diasParaTrocarNome, lerPerfil, salvarPerfil, trocarNome } from '../services/perfil';
import { avisoHtml, dificuldadeHtml, hubHtml, montarHtml, regrasHtml, type Montagem } from './menu';
import { deckAtivo, lerDecks, salvarDecks as gravarDecks, type MeusDecks } from '../services/deckSalvo';
import { lerProgresso, salvarProgresso } from '../services/progresso';
import {
  abrirPacotes, ajustarDeck, completarDeck, copiasNoNivel, copiasParaDeck, MAX_PACOTES, precoPacote, deckComNiveis, diaDe, escolherInicial, faltando, fundir, podeFundir, premioRapida, type Progresso,
  marcarVistas,
} from '../meta/progresso';
import { cartasDisponiveis } from '../engine';
import { campanhaHtml, type TelaCampanha } from './campanha';
import { desafioHtml, TEMPO_DESAFIO } from './desafio';
import { deckDaFase, fase as dadosFase, FASES, estrelas, faseLiberada, mundoAtual, mundoLiberado, MUNDOS, nivelMedioDeck, vencerFase } from '../meta/campanha';
import { abrirBau, abrirBauSemana, BAU_POEIRA, BAU_SEMANA_POEIRA, CALENDARIO, coletar, coletarLogin, coletarSemana, garantirDia, garantirSemana, loginDisponivel, passoLogin, registrar, trocar, type Contagem } from '../meta/missoes';
import { contarPartidaConvite, conviteProntoParaConfirmar, darPremio, pegarMetas, premioPadrinho, PREMIO_CONVIDADO } from '../meta/convites';
import { carregarConvite, confirmarConvite, conviteAtual, estadoConvite, pegarConvites, usarCodigo } from '../services/convites';
import { agendarExtras, agendarLembretes, desligarLembrete, lembreteLigado, ligarLembrete } from '../services/lembrete';
import { missoesHtml, temColeta, tempoAteMeiaNoite, type DadosAmigos, type TelaMissoes } from './missoes';
import { colecaoHtml, escolherOpcao, inicialHtml, limparFiltros, moedasHtml, pacotesHtml, proximoFiltro, cartasGanhasHtml, revelarHtml, type MenuColecao, type TelaColecao, type TelaPacotes } from './colecao';
import { classificacaoAtual, carregarRanking, comecarRanqueada, situacaoRanking, terminarRanqueada } from '../services/ranking';
import { LIGAS, ligaDe, sortearRival, type Rival } from '../meta/ranking';
import { buscaHtml, tempoBusca, ligaNome, premioTemporadaHtml, rankingHtml, recompensasRankHtml, vsRankHtml, type AcessoRanking } from './ranking';
import { aplicarTabuleiro, arteExclusivo, avatarHtml, emoteHtml, exclusivoGanhoHtml, nomeVisual, temArteExclusiva, precarregarVisuais, videoEfeito, visualHtml, type TelaVisual } from './visual';
import { comprarVisual, efeitoDoBot, EMOTES_BASICOS, ganharExclusivo, ganharMedalhoes, itemVisual, podeComprar, usarVisual } from '../meta/cosmeticos';
import { comprarPacote, iniciarPagamentos } from '../services/pagamento';
import { lerConvidado, lerDev, lerNivel, salvarDev, lerTelaCampanha, salvarConvidado, salvarNivel, salvarTelaCampanha } from '../services/preferencias';

/** Nome da raridade em minúsculas, para os avisos. */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms: number) => new Promise(r => setTimeout(r, reduce ? ms * 0.4 : ms));
const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

/** Pausa depois de cada tipo de quadro da Batalha (mesmos tempos do protótipo). */
/** Ferrão Final: espera depois do golpe, tempo da animação do ferrão e pausa depois do dano. */
const FERRAO_ESPERA_MS = 450;
const FERRAO_ANIM_MS = 900;
const FERRAO_MS = 700;

const PAUSE: Record<Frame['kind'], number> = {
  tick: 0, reveal: 450, spells: 450, spell: MAGIA_MS, arrival: 550, battle: 450, row: 0, 'step-start': ATK_MS.start, step: ATK_MS.strike, ferrao: FERRAO_MS, end: 700,
};

interface Match {
  /** Estado verdadeiro do motor. */
  g: GameState;
  /** Ranqueada: subiu para esta liga nesta partida (id), para compartilhar. */
  subiuLiga?: string;
  /** Estado desenhado (durante a animação é a foto do quadro atual). */
  shown: GameState;
  sel: number | null;
  busy: boolean;
  msg: string;
  active: Target[] | null;
  /** Quem acabou de atacar: fica na pose de golpe enquanto o dano aparece, depois recua. */
  striking: Target[] | null;
  aiRng: Rng;
  /** Estado no começo do planejamento: as jogadas só valem de vez quando o jogador toca em Batalha. */
  base: GameState;
  /** Jogadas feitas nesta rodada; bi = posição da carta na mão do começo da rodada. */
  plan: { bi: number; a: Action }[];
  /** Fim de partida: 'caindo' enquanto o lado de quem perdeu desaba; 'pronto' quando aparece o resultado. */
  fim?: 'caindo' | 'pronto';
  /** Emoticons da partida: o que cada lado mandou por último (some sozinho), painel aberto e quando você mandou o último. */
  emoP?: string;
  emoE?: string;
  chat?: boolean;
  emoQuando?: number;
  /** Efeito de Vitória (do vencedor) que cai no lado de quem perdeu; sem ele, só o racho. */
  fxFim?: { src: string; lado: 'p' | 'e'; atraso: number };
  /** Efeito de Vitória do rival nesta partida (sorteado no começo, para o vídeo já vir carregado). */
  fxRival?: string;
  /** Perguntando se o jogador quer desistir. */
  confirma?: boolean;
  /** Desistiu no meio da animação da Batalha: a animação para. */
  abortado?: boolean;
  /** Criatura do tabuleiro aberta grande para ver os detalhes. */
  inspect: Target | null;
  /** Já assistiu o anúncio com recompensa desta partida. */
  anuncio?: boolean;
  /** Quando a partida começou (para medir a duração). */
  inicio?: number;
  /** Dificuldade do bot nesta partida. */
  nivel: Nivel;
  /** Prêmio ganho no fim (mostrado na tela de resultado). */
  premio?: string;
  /** Cartas ganhas para mostrar ao sair da partida. */
  revelaDepois?: string;
  /** Cartas ganhas na campanha, mostradas na própria tela de vitória. */
  cartasFim?: string;
  /** Venceu a fase 10 do mundo pela primeira vez (mostra "Mundo concluído"). */
  concluiu?: boolean;
  /** Ranqueada: fim do tempo da rodada (Date.now) e o relógio que confere. */
  prazo?: number;
  tique?: number;
  /** Rodadas seguidas em que o tempo acabou sem nenhuma jogada (3 = desistência). */
  paradas?: number;
  /** O que o jogador fez na partida (para as missões). */
  cont: Partial<Record<Contagem, number>>;
}

/** Dica de texto aberta pelo ícone de informação (fica escondida para não poluir a tela). */
let infoAberta = false;

let M: Match | null = null;
let gal: Signo | null = null, galSel: string | null = null;
/** Telas fora da partida: menu de ilhas, escolha de signo (deck inteiro) e montagem de deck. */
let tela: 'hub' | 'conhecer' | 'montar' | 'colecao' | 'pacotes' | 'campanha' = 'hub';
let telaCamp: TelaCampanha = { signo: 'aries', fase: 1 };
/** Progresso do jogador (moedas, coleção, campanha, missões), salvo no aparelho. */
let prog: Progresso = lerProgresso();
const hoje = () => diaDe(new Date());
/** Missões do dia sempre em dia (vira à meia-noite). */
function emDia(): void {
  let p = garantirSemana(garantirDia(prog, hoje(), new Rng(randomSeed())), hoje(), new Rng(randomSeed()));
  // voltou depois de 3 dias ou mais: presente de boas-vindas
  const a = registrarAcesso(p, hoje());
  p = a.p;
  if (a.volta) {
    const r = darPremio(p, PREMIO_VOLTA, new Rng(randomSeed()));
    p = r.p;
    revela = revelarHtml(T.voltaTitulo, r.cartas, r.novas, `${T.voltaTexto} +${PREMIO_VOLTA.poeira} ✨ · +${PREMIO_VOLTA.gemas} 💎`);
    marco('volta', true);
  }
  if (p !== prog) mudarProgresso(p);
}
function mudarProgresso(p: Progresso): void { prog = p; salvarProgresso(p); }
let telaPacotes: TelaPacotes = { aberto: null, qtd: 1, confirmar: false };
let telaColecao: TelaColecao = { filtro: 'todas', sel: null, msg: '' };
/** A coleção já foi aberta nesta sessão (ao voltar, mantém filtros e rolagem). */
let colecaoAberta = false;
let rolagemColecao = 0;
let buscaTimer = 0;
let ultimaCompra = 0;
/** Nome de invocador sendo editado (null = campo travado). */
let nomeRascunho: string | null = null;
let telaMissoes: TelaMissoes = { ajuda: false, trocar: null };
/** Tira a animação de abertura do pacote (já vista ou pulada). */
const semAbertura = (h: string) => h.replace(/<div class="rv-abre"[\s\S]*?<span class="rv-abre-flash"><\/span><\/div>/, '').replace(' com-abertura', ' pulou');
/** Trava para não fazer duas fusões ao mesmo tempo com as mesmas cópias. */
let fundindo = false;
/** Cartas recebidas mostradas por cima de tudo (pacote, prêmio). */
let revela: string | null = null;
let montagem: Montagem | null = null;
/** De onde Meus Decks foi aberto pelo botão Trocar (para voltar para lá ao fechar). */
let voltarDaMontagem: 'campanha' | 'rapida' | null = null;
let dialogo: 'nivel' | 'regras' | 'missoes' | 'config' | 'ranking' | 'visual' | null = null;
/** Loja de visuais: aba aberta, item escolhido e confirmação de compra. */
let telaVisual: TelaVisual = { modo: 'loja', aba: 'avatar', sel: null, confirmar: false, msg: '' };
/** Nome de invocador e mensagem curta da janela de Configurações. */
let perfil = lerPerfil(), avisoCfg = '';
/** Configurações: aba aberta e ação esperando confirmação (sair, restaurar cópia). */
let telaCfg: TelaConfig = { aba: 'geral', confirma: null };
/** Tela de entrada: mostrando o campo de e-mail? */
let entrarComEmail = false;
/** Escolheu jogar sem conta (dá para entrar depois pelas Configurações). */
// dentro do CrazyGames não há login próprio (regra do portal): joga direto, progresso no aparelho
let convidado = lerConvidado() || emPortal();
/** Modo desenvolvedor: mostra o Modo teste (7 toques na versão, nas Configurações). */
let dev = lerDev(), toquesVersao = 0;
/** Última dificuldade escolhida na Partida Rápida. */
let nivel: Nivel = lerNivel();
/** Os 3 espaços de deck e qual está em uso. */
let meus = lerDecks();
/** Salva os decks e libera (grátis) o medalhão dos signos usados neles. */
function salvarDecks(m: MeusDecks): boolean {
  const p = ganharMedalhoes(prog, m.decks.flatMap(d => d?.signos ?? []));
  if (p !== prog) mudarProgresso(p);
  return gravarDecks(m);
}
{ const p = ganharMedalhoes(prog, meus.decks.flatMap(d => d?.signos ?? [])); if (p !== prog) mudarProgresso(p); }
// decks antigos guardavam só a carta (o nível era escolhido na hora): agora cada cópia guarda o nível dela
(function migrarDecksComNivel() {
  const CHAVE_V2 = 'arena-dos-pactos:decks-niveis';
  try {
    if (localStorage.getItem(CHAVE_V2)) return;
    meus.decks = meus.decks.map(d => (d ? { ...d, cartas: deckComNiveis(prog, d.cartas) } : d));
    salvarDecks(meus);
    localStorage.setItem(CHAVE_V2, '1');
  } catch { /* sem armazenamento */ }
})();
/** Deixa os decks salvos de acordo com a coleção (fusão muda os níveis das cópias). */
function sincronizarDecks(): void {
  let mudou = false;
  meus.decks = meus.decks.map(d => {
    if (!d) return d;
    const cartas = ajustarDeck(prog, d.cartas);
    if (cartas.length === d.cartas.length && cartas.every((c, i) => c === d.cartas[i])) return d;
    mudou = true;
    return { ...d, cartas };
  });
  if (mudou) salvarDecks(meus);
}
sincronizarDecks();
/** Como foi a última partida (para a Revanche repetir igual). */
type Modo = { modo: 'signo'; sign: Signo } | { modo: 'tutorial'; sign: Signo } | { modo: 'rapida'; deck: DeckMontado; nivel: Nivel } | { modo: 'campanha'; deck: DeckMontado; signo: Signo; fase: number }
  | { modo: 'ranqueada'; deck: DeckMontado; rival: Rival };
let ultimo: Modo | null = null;
const app = () => document.getElementById('app')!;

/* ---------- tela de "próximo desafio" antes de cada fase da campanha ---------- */
type ModoCampanha = Extract<Modo, { modo: 'campanha' }>;
type ModoRanqueada = Extract<Modo, { modo: 'ranqueada' }>;
let desafio: { cfg: ModoCampanha | ModoRanqueada; timer: number; saindo: boolean; direto?: boolean } | null = null;

/** Tela de VS antes da partida (campanha: o rival da fase; ranqueada: o adversário encontrado). */
function htmlDesafio(): string {
  if (!desafio || desafio.saindo) return '';
  const c = desafio.cfg;
  const h = c.modo === 'campanha' ? desafioHtml(c.signo, c.fase, c.deck, false, prog.visual.duelo)
    : vsRankHtml(c.deck, c.rival, situacaoRanking().meu?.pontos ?? 0, TEMPO_DESAFIO, false, prog.visual.duelo, perfil.nome);
  // depois da entrada (ou vindo da busca), um redesenho não repete as animações: nada pisca
  return desafio.direto ? h.replace('class="desafio', 'class="desafio direto') : h;
}

function mostrarDesafio(cfg: ModoCampanha | ModoRanqueada, direto = false): void {
  if (desafio) clearTimeout(desafio.timer);
  desafio = { cfg, timer: window.setTimeout(entrarDesafio, TEMPO_DESAFIO), saindo: false, direto };
  const este = desafio;
  window.setTimeout(() => { if (desafio === este) este.direto = true; }, 900);
  // enquanto o desafio aparece, já carrega o fundo da arena e as cartas do deck (a entrada fica sem travadinha)
  const fundo = new Image(); fundo.src = arenaFundo; void fundo.decode().catch(() => {});
  precarregar(cfg.deck.cartas);
  tocar('rodada');
  render();
  // vindo da busca da Ranqueada: aparece na hora, sem deixar o menu piscar por baixo
}

/** Sai da tela do desafio (sozinho ou com um toque) e entra na arena com uma transição. */
function entrarDesafio(): void {
  const d = desafio;
  if (!d || d.saindo) return;
  d.saindo = true;
  clearTimeout(d.timer);
  tocar('batalha');
  // o desafio sai do jogo e fica por cima, sumindo uma vez só; a arena é montada embaixo dele
  // (antes ele era redesenhado junto com a arena e a animação recomeçava, dando um pisca-pisca)
  // ao mudar de lugar o navegador recomeçaria as animações de entrada (os jogadores sumiam e sobrava uma faixa preta):
  // congela tudo no estado final, guarda o zoom do tablet e só depois move
  const el = app().querySelector<HTMLElement>('.desafio');
  if (el) {
    el.style.zoom = getComputedStyle(el).zoom;
    el.classList.add('congelado');
    document.body.appendChild(el);
  }
  startMatch(d.cfg);
  // a arena é desenhada por baixo; o desafio só some quando as imagens dela já estão prontas (nada aparece "aos pedaços")
  const imgs = [...app().querySelectorAll<HTMLImageElement>('img')];
  const prontas = Promise.all(imgs.map(i => i.decode().catch(() => {})));
  void Promise.race([prontas, new Promise(r => window.setTimeout(r, 900))]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
    el?.classList.add('sai');
    window.setTimeout(() => {
      el?.remove();
      if (desafio === d) desafio = null;
    }, 400);
  })));
}

const who = (side: Side) => (side === 'p' ? T.voce : T.oRival);
const name = (cid: string) => card(cid).name;

/* ---------- partida ---------- */

/* ---------- anúncios (só dentro do CrazyGames) ---------- */
const POEIRA_ANUNCIO = 50, ANUNCIOS_POR_SESSAO = 6;
let anunciosVistos = 0, partidasDesdeAnuncio = 0;
/** O portal recusou um anúncio (ex.: lançamento básico do CrazyGames, sem anúncios): para de oferecer nesta visita. */
let semAnuncio = false;
function botaoAnuncio(m: Match): string {
  if (!temAnuncios() || semAnuncio || m.anuncio || anunciosVistos >= ANUNCIOS_POR_SESSAO) return '';
  return `<button class="btn rc fim-anuncio" data-act="anuncio-premio">${T.anuncioBt(POEIRA_ANUNCIO)}</button>`;
}
/** Saindo da tela final: a cada 3 partidas o portal pode mostrar um anúncio de intervalo. */
function intervalo(): void {
  if (temAnuncios() && partidasDesdeAnuncio >= 3) { partidasDesdeAnuncio = 0; anuncioIntervalo(); }
}

/** Vídeos dos Efeitos de Vitória já carregando para a partida atual (guardados para o navegador não descartar). */
const videosFx: HTMLVideoElement[] = [];
function startMatch(cfg: Modo): void {
  // a partida guiada só existe enquanto o tutorial não foi feito (a revanche dela já é uma partida normal)
  if (cfg.modo === 'tutorial' && !tutorialPendente()) cfg = { modo: 'signo', sign: cfg.sign };
  avisarJogando(true);
  ultimo = cfg;
  tutorialNovaPartida();
  const seed = randomSeed();
  let state: GameState;
  if (cfg.modo === 'tutorial') state = partidaGuiada(cfg.sign, seed);
  else if (cfg.modo === 'signo') {
    const foes = ORDER.filter(k => k !== cfg.sign);
    const foe = foes[Math.floor(Math.random() * foes.length)];
    state = newGame({ pSign: cfg.sign, eSign: foe, seed, record: false }).state;
  } else if (cfg.modo === 'campanha') {
    const f = dadosFase(cfg.signo, cfg.fase, nivelMedioDeck(cfg.deck.cartas));
    const rng = new Rng(seed ^ 0x6c8e9cf5);
    const [pa, pb] = cfg.deck.signos;
    state = newGame({
      pSign: pa, pSign2: pb === pa ? undefined : pb, pDeck: [...cfg.deck.cartas],
      eSign: cfg.signo, eDeck: deckDaFase(f, rng), eHp: f.vidaRival, seed, record: false,
    }).state;
  } else if (cfg.modo === 'ranqueada') {
    // Ranqueada: os signos e a força do adversário vêm dele (ver meta/ranking.ts)
    const rng = new Rng(seed ^ 0x3c6ef372), r = cfg.rival;
    const [pa, pb] = cfg.deck.signos;
    const base = r.forte ? deckForte(rng, r.signo, r.signo2) : deckAleatorio(rng, r.signo, r.signo2);
    state = newGame({
      pSign: pa, pSign2: pb === pa ? undefined : pb, pDeck: [...cfg.deck.cartas],
      eSign: r.signo, eSign2: r.signo2 === r.signo ? undefined : r.signo2, eDeck: base.map(c => comNivel(c, r.nv)), seed, record: false,
    }).state;
    comecarRanqueada(r.pontos);
  } else {
    // Partida Rápida: o seu deck contra um bot com 2 signos e 30 cartas (sorteadas; no difícil, as mais fortes)
    const rng = new Rng(seed ^ 0x2545f491);
    const [ea, eb] = doisSignos(rng, ORDER);
    const [pa, pb] = cfg.deck.signos;
    const eDeck = cfg.nivel === 'dificil' ? deckForte(rng, ea, eb) : deckAleatorio(rng, ea, eb);
    // cada carta do deck já tem o seu nível (escolhido na Montagem)
    state = newGame({ pSign: pa, pSign2: pb === pa ? undefined : pb, pDeck: [...cfg.deck.cartas], eSign: ea, eSign2: eb, eDeck, seed, record: false }).state;
  }
  // tabuleiro do rival: o dele na Ranqueada; nos outros modos, o clássico (o seu só pinta o seu lado)
  aplicarTabuleiro(cfg.modo === 'ranqueada' ? cfg.rival.tabuleiro : 'tab-classico', 'e');
  M = { fxRival: efeitoDoBot(cfg.modo === 'ranqueada' ? [...cfg.rival.nome].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 1000, 7) / 1000 : Math.random()), g: state, shown: state, sel: null, busy: false, msg: '', active: null, striking: null, aiRng: new Rng(seed ^ 0x5bd1e995), base: state, plan: [], inspect: null, cont: {}, inicio: Date.now(), nivel: cfg.modo === 'rapida' ? cfg.nivel : cfg.modo === 'ranqueada' ? cfg.rival.ia : cfg.modo === 'campanha' ? dadosFase(cfg.signo, cfg.fase).nivelIA : cfg.modo === 'tutorial' ? 'facil' : 'normal' };
  // vídeos dos Efeitos de Vitória possíveis desta partida: já carregam agora (no fim entram na hora certa)
  videosFx.splice(0, videosFx.length, ...[prog.visual.final, M.fxRival ?? ''].flatMap(id => { const src = videoEfeito(id); if (!src) return [];
    const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = src; v.load(); return [v]; }));
  beginPlanning([]);
}

/**
 * Primeira partida (guiada pelo tutorial): curta e fácil, para aprender jogando.
 * Você joga com o seu signo, com a mão e as compras em ordem de custo (sempre tem o que invocar);
 * o rival só tem criaturas baratas, pouca vida e joga no nível fácil.
 */
const VIDA_RIVAL_GUIADA = 12;
function partidaGuiada(sign: Signo, seed: number): GameState {
  const foes = ORDER.filter(k => k !== sign);
  const foe = foes[Math.abs(seed) % foes.length];
  const baratas = cardsOfSign(foe).filter(k => { const c = card(k); return c.type === 'unit' && c.cost <= 3; });
  const eDeck = Array.from({ length: 30 }, (_, i) => baratas[i % baratas.length]);
  const state = newGame({ pSign: sign, eSign: foe, eDeck, eHp: VIDA_RIVAL_GUIADA, seed, record: false }).state;
  const P = state.p;
  const todas = [...P.hand.map(h => h.cid), ...P.deck].sort((a, b) => card(a).cost - card(b).cost);
  const mao = todas.filter(k => card(k).type === 'unit').slice(0, P.hand.length);
  for (const k of mao) todas.splice(todas.indexOf(k), 1);
  P.hand = P.hand.map((h, i) => ({ ...h, cid: mao[i] }));
  P.deck = todas.reverse(); // compra pelo fim: a próxima é a mais barata
  return state;
}

/** Rival planeja em segredo e o jogador recebe a vez. */
function beginPlanning(tickEvents: GameEvent[]): void {
  const m = M!;
  if (m.g.phase === 'plan') m.g = planTurnNivel(m.g, 'e', m.aiRng, m.nivel).state;
  m.shown = m.base = m.g;
  m.plan = [];
  m.busy = false;
  m.sel = null;
  m.active = null;
  m.striking = null;
  const extra: string[] = [];
  if (tickEvents.some(e => e.t === 'DeckEmpty' && e.side === 'p')) extra.push(T.deckAcabou);
  if (tickEvents.some(e => e.t === 'DrawDiscarded' && e.side === 'p')) extra.push(T.maoCheia);
  m.msg = [...extra, T.rodadaInicio(m.g.round)].join(' ');
  m.inspect = null;
  iniciarRelogio(m);
  render();
  if (m.g.phase === 'plan') faixaRodada(m.g.round);
}

/* ---------- relógio da rodada (só na Ranqueada) ---------- */
const PARADAS_MAX = 3;

function pararRelogio(m: Match): void {
  if (m.tique) clearInterval(m.tique);
  m.tique = undefined;
}

/** Começa a contar os 40 s do planejamento; quando acaba, a Batalha começa sozinha. */
function iniciarRelogio(m: Match): void {
  pararRelogio(m);
  m.prazo = undefined;
  if (ultimo?.modo !== 'ranqueada' || m.g.phase !== 'plan') return;
  m.prazo = Date.now() + TEMPO_RODADA_MS;
  let ultimoSeg = -1;
  m.tique = window.setInterval(() => {
    if (M !== m || m.g.phase !== 'plan' || m.busy || m.fim) { pararRelogio(m); return; }
    const resta = m.prazo! - Date.now();
    const el = document.getElementById('relogio');
    if (el) el.outerHTML = relogioHtml(resta);
    const seg = Math.ceil(resta / 1000);
    if (seg <= 10 && seg > 0 && seg !== ultimoSeg) { ultimoSeg = seg; tocar('tique'); }
    if (resta <= 0) tempoEsgotado(m);
  }, 200);
}

/** Acabou o tempo: o que foi jogado vale e a Batalha começa. 3 rodadas seguidas sem jogar nada = desistência. */
function tempoEsgotado(m: Match): void {
  pararRelogio(m);
  m.confirma = false;
  m.sel = null;
  m.inspect = null;
  m.paradas = m.plan.length ? 0 : (m.paradas ?? 0) + 1;
  if (m.paradas >= PARADAS_MAX) {
    const r = surrender(m.base, 'p');
    if (r.ok) { m.g = m.shown = r.state; m.msg = T.paradoDesistiu; fimDeJogo(m); }
    return;
  }
  aviso(`⏱ ${T.tempoEsgotado}`);
  void battle();
}

/** Cartas da mão do começo da rodada que ainda não foram usadas (na ordem em que aparecem na mão). */
function livres(m: Match): number[] {
  const usadas = new Set(m.plan.map(x => x.bi));
  return m.base.p.hand.map((_, i) => i).filter(i => !usadas.has(i));
}

/** Refaz as jogadas da rodada a partir do começo (depois de tirar uma delas). */
function refazer(m: Match): void {
  let s = m.base;
  const feitas: Match['plan'] = [];
  const usadas = new Set<number>();
  for (const x of m.plan) {
    const hand = m.base.p.hand.map((_, i) => i).filter(i => !usadas.has(i)).indexOf(x.bi);
    const r = applyAction(s, 'p', { ...x.a, hand });
    if (!r.ok) continue; // ficou sem mana (ex.: a Corrente saiu): a jogada cai
    s = r.state;
    usadas.add(x.bi);
    feitas.push(x);
  }
  m.plan = feitas;
  m.g = m.shown = s;
}

/** Tira uma jogada da rodada; a carta volta para a mão. Devolve a posição dela na mão agora. */
function desfazer(m: Match, k: number): number {
  const [x] = m.plan.splice(k, 1);
  refazer(m);
  return livres(m).indexOf(x.bi);
}

/** Aplica a jogada do jogador no motor; se for inválida, mostra a dica. */
function act(a: Action, okMsg: string, failMsg?: string): void {
  const m = M!;
  const r = applyAction(m.g, 'p', a);
  if (!r.ok) {
    if (failMsg) { m.msg = failMsg; render(); }
    return;
  }
  m.plan.push({ bi: livres(m)[a.hand], a });
  tocar(a.t === 'burn' ? 'queimar' : 'carta');
  m.g = m.shown = r.state;
  m.sel = null;
  m.msg = okMsg;
  render();
}

async function battle(): Promise<void> {
  const m = M!;
  m.busy = true;
  tocar('batalha');
  m.sel = null;
  m.inspect = null;
  const { state, frames } = resolveBattle(m.g);
  contarRodada(m, frames);
  let revealed = false;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    if (!f.state) continue;
    // as minhas criaturas já estavam à vista: a Revelação delas não precisa de pausa
    if (f.kind === 'reveal' && f.events.every(e => e.t !== 'Reveal' || e.side === 'p')) { m.shown = f.state; continue; }
    if (f.kind === 'reveal' && !revealed) {
      revealed = true;
      m.msg = T.revela; render(); await sleep(600); if (m.abortado) return;
    }
    if (f.kind === 'tick') break; // nova rodada: tratada abaixo
    // Investida: a criatura acabou de entrar e já ataca — mostra o avanço antes do golpe, com o aviso
    const inv = f.kind === 'arrival' ? f.events.find(e => e.t === 'Attack') : undefined;
    if (inv && inv.t === 'Attack') {
      m.active = [{ side: inv.side, l: inv.l, d: inv.d }];
      m.striking = null;
      m.msg = T.investidaMsg(name(inv.cid), inv.side === 'p' ? T.dono.sua : T.dono.rival);
      render();
      avisoInvestida(`c-${inv.side}-${inv.l}-${inv.d}`);
      const t = PAUSE['step-start'] * (reduce ? 0.4 : 1);
      for (const sh of shotsOf(f.events)) launch(app(), sh, t * 0.5, t * 0.48);
      await sleep(PAUSE['step-start']); if (m.abortado) return;
    }
    // Ferrão Final: uma pausa depois do golpe, o escorpião aparece onde morreu e lança o ferrão; só então o dano
    if (f.kind === 'ferrao') {
      m.active = null;
      m.striking = null;
      for (const e of f.events) if (e.t === 'Sting') { m.msg = T.ferraoMsg(name(e.cid), e.from.side === 'p' ? T.dono.seu : T.dono.rival); }
      render();
      await sleep(FERRAO_ESPERA_MS); if (m.abortado) return;
      for (const e of f.events) if (e.t === 'Sting') animaFerrao(e);
      await sleep(FERRAO_ANIM_MS); if (m.abortado) return;
    }
    m.shown = f.state;
    m.striking = f.kind === 'step' || inv ? m.active : null;
    m.active = f.active ?? null;
    const msg = frameMsg(f);
    if (msg) m.msg = msg;
    const mortos = capturarMortos(f.events);
    render();
    soltarMortos(mortos);
    efeitosDeMagia(app(), f.events);
    // fortalecer/escudo de magia: o número e a luz aparecem logo depois do efeito da magia, para não ficarem por baixo dele
    const reforco: GameEvent[] = f.kind === 'spell' ? f.events.filter(e => e.t === 'Buffed' || e.t === 'ShieldGained') : [];
    showFx(f.events.filter(e => !reforco.includes(e)));
    sonsDoQuadro(f.events);
    if (reforco.length) setTimeout(() => showFx(reforco), REFORCO_MS);
    // ataque à distância: o projétil sai no meio do avanço e chega junto com o dano do próximo quadro
    const next = frames[i + 1];
    if (f.kind === 'step-start' && next?.kind === 'step') {
      const t = PAUSE['step-start'] * (reduce ? 0.4 : 1);
      for (const sh of shotsOf(next.events)) launch(app(), sh, t * 0.5, t * 0.48);
    }
    const pausa = inv ? PAUSE.step
      : PAUSE[f.kind] + (f.kind === 'spell' && efeitoGeral(f.events) ? EXTRA_GERAL_MS : 0) + (reforco.length ? REFORCO_MS : 0);
    await sleep(pausa); if (m.abortado) return;
  }
  m.active = null;
  m.striking = null;
  m.inspect = null;
  m.g = state;
  const tick = frames.find(f => f.kind === 'tick');
  if (state.phase === 'over') { m.shown = state; m.busy = false; m.confirma = false; fimDeJogo(m); return; }
  const mortos = capturarMortos(tick?.events ?? []);
  beginPlanning(tick?.events ?? []);
  soltarMortos(mortos);
  if (tick) { showFx(tick.events); sonsDoQuadro(tick.events); }
}

/** Sons dos acontecimentos de um quadro da Batalha (cada som uma vez por quadro). */
function sonsDoQuadro(evs: GameEvent[]): void {
  const sons = new Set<Efeito>();
  for (const e of evs) {
    switch (e.t) {
      case 'Attack': sons.add('ataque'); break;
      case 'Damage': sons.add('golpe'); break;
      case 'HeroDamaged': sons.add('heroi'); break;
      case 'UnitDied': sons.add('morte'); break;
      case 'SpellResolved': sons.add('magia'); break;
      case 'ShieldBroken': case 'ShieldGained': sons.add('escudo'); break;
      case 'HeroHealed': case 'UnitHealed': sons.add('cura'); break;
      case 'Reveal': case 'UnitPlaced': sons.add('carta'); break;
      case 'Buffed': sons.add('buff'); break;
      case 'Poisoned': case 'PoisonTick': sons.add('veneno'); break;
      case 'ArmorBlocked': sons.add('bloqueio'); break;
      case 'Sting': sons.add('ferrao'); break;
      case 'UnitPushed': sons.add('empurrao'); break;
      case 'UnitReturnedToHand': sons.add('ilusao'); break;
      case 'RoundStarted': sons.add('rodada'); break;
      case 'CardDrawn': if (e.side === 'p') sons.add('comprar'); break;
    }
  }
  for (const s of sons) tocar(s);
}

/** Soma para as missões o que o jogador fez na rodada: jogadas do planejamento e o que a Batalha causou. */
function contarRodada(m: Match, frames: Frame[]): void {
  const soma = (k: Contagem, n = 1) => { m.cont[k] = (m.cont[k] ?? 0) + n; };
  for (const x of m.plan) soma(x.a.t === 'summon' ? 'invocar' : x.a.t === 'spell' ? 'magia' : 'queimar');
  for (const f of frames) for (const e of f.events) {
    if (e.t === 'HeroDamaged' && e.side === 'e') soma('danoHeroi', e.amount);
    if (e.t === 'UnitDied' && e.side === 'e') soma('abater');
  }
}

function frameMsg(f: Frame): string | null {
  for (const e of f.events) {
    switch (e.t) {
      case 'Reveal': return T.invocou(T.oRival, name(e.cid));
      case 'SpellResolved': return T.usou(who(e.side), name(e.cid));
      case 'SpellFizzled': return T.perdeuAlvo(name(e.cid), e.side === 'p' ? `(${T.dono.sua})` : T.dono.rival);
      case 'ArrivalResolved': return T.chegada(name(e.cid), e.side === 'p' ? T.dono.seu : T.dono.rival);
    }
  }
  if (f.kind === 'spells') return T.magias;
  if (f.kind === 'battle') return T.batalhaMsg;
  return null;
}

/* ---------- números flutuantes ---------- */

function fxText(e: GameEvent): [string, string, string] | null {
  const cell = (side: Side, l: number, d: number) => `c-${side}-${l}-${d}`;
  switch (e.t) {
    case 'Damage': return [cell(e.side, e.l, e.d), `-${e.amount}${e.poisoned ? ' 🧪' : ''}${e.fury ? ' 💢' : ''}`, 'dmg'];
    case 'ShieldBroken': return [cell(e.side, e.l, e.d), '🛡️', 'sh'];
    case 'ArmorBlocked': return [cell(e.side, e.l, e.d), '🐚 0', 'sh'];
    case 'ShieldGained': return [cell(e.side, e.l, e.d), `🛡️ ${KW.escudo.n}!`, 'sh ganho'];
    case 'Poisoned': return [cell(e.side, e.l, e.d), '🧪', 'dmg'];
    case 'PoisonTick': return [cell(e.side, e.l, e.d), '-1 🧪', 'dmg'];
    case 'Buffed': return [cell(e.side, e.l, e.d), `⬆ +${e.atk}/+${e.hp}`, 'buff'];
    case 'UnitHealed': return [cell(e.side, e.l, e.d), `+${e.amount}`, 'heal'];
    case 'UnitReturnedToHand': return [cell(e.side, e.l, e.d), `🫧 ${T.volta}`, 'sh'];
    case 'UnitPlaced': return e.token ? [cell(e.side, e.l, e.d), 'Eco!', 'heal'] : null;
    case 'UnitPushed': return [cell(e.side, e.l, e.to), '🐏 empurrado!', 'sh'];
    case 'HeroDamaged': return [`hero-${e.side}`, `-${e.amount}`, 'dmg heroi'];
    case 'HeroHealed': return [`hero-${e.side}`, `+${e.amount}`, 'heal'];
  }
  return null;
}

/** Tempo da animação de morte (ms); igual ao CSS (.unit.morrendo). */
const MORTE_MS = 1400;
/** Tempo do lado de quem perdeu desabando antes de aparecer o resultado. */
const DESABA_MS = 2200;
/** Criaturas morrendo: continuam na tela até a animação acabar, mesmo se a tela for redesenhada. */
let morrendo: { id: string; el: HTMLElement; t0: number }[] = [];

/** Guarda o desenho das criaturas que morrem neste quadro (o novo estado já não tem elas). */
function capturarMortos(events: GameEvent[]): { id: string; el: HTMLElement }[] {
  const out: { id: string; el: HTMLElement }[] = [];
  for (const e of events) {
    if (e.t !== 'UnitDied') continue;
    const id = `c-${e.side}-${e.l}-${e.d}`;
    const el = document.getElementById(id)?.querySelector<HTMLElement>('.unit');
    if (el) { el.setAttribute(EFEMERO, ''); out.push({ id, el }); } // o redesenho deixa ela no lugar
  }
  return out;
}

/** Depois de redesenhar, põe as criaturas mortas de volta para a animação de morte. */
function soltarMortos(novos: { id: string; el: HTMLElement }[]): void {
  const t0 = Date.now();
  for (const x of novos) {
    x.el.classList.add('morrendo');
    x.el.insertAdjacentHTML('beforeend', '<span class="morte-onda"></span><span class="morte-nuvem"></span><span class="morte-alma"></span>');
    morrendo.push({ ...x, t0 });
  }
  if (novos.length) setTimeout(reporMortos, MORTE_MS + 50); // tira da tela quando a animação acaba
  reporMortos();
}

/** Recoloca as que ainda estão morrendo (a tela foi redesenhada), continuando do ponto em que estavam. */
function reporMortos(): void {
  const agora = Date.now();
  morrendo = morrendo.filter(x => agora - x.t0 < MORTE_MS || (x.el.remove(), false));
  for (const x of morrendo) {
    const cell = document.getElementById(x.id);
    if (!cell || cell.querySelector('.unit:not(.morrendo)')) { x.el.remove(); continue; } // a casa já tem outra criatura
    if (x.el.parentElement === cell) continue; // continua no lugar, animando
    x.el.style.setProperty('--md', `-${agora - x.t0}ms`);
    cell.appendChild(x.el);
  }
}

/** Golpe no herói: a tela pisca em vermelho do lado dele. */
function golpeNoHeroi(side: Side, amount: number): void {
  const v = document.createElement('div');
  v.className = `vinheta ${side}${amount >= 5 ? ' forte' : ''}`;
  v.setAttribute(EFEMERO, '');
  app().appendChild(v);
  setTimeout(() => v.remove(), 800);
}

/** Atraso do número de fortalecer/escudo depois do efeito da magia. */
const REFORCO_MS = 550;

/** Aviso grande em cima de quem entrou com Investida. */
/** Ferrão Final: escorpião fantasma surge onde a criatura morreu, com o aviso, e o ferrão voa até quem a matou. */
function animaFerrao(e: Extract<GameEvent, { t: 'Sting' }>): void {
  const de = `c-${e.from.side}-${e.from.l}-${e.from.d}`, para = `c-${e.side}-${e.l}-${e.d}`;
  const cell = document.getElementById(de);
  if (!cell) return;
  const g = document.createElement('span');
  g.className = 'ferrao-fantasma';
  g.setAttribute(EFEMERO, '');
  g.innerHTML = `<i>🦂</i><b>${T.ferrao}</b>`;
  cell.appendChild(g);
  setTimeout(() => g.remove(), FERRAO_ANIM_MS + 500);
  const t = FERRAO_ANIM_MS * (reduce ? 0.4 : 1);
  launch(app(), { from: de, to: para, kind: 'ferrao', color: '#b56cff' }, t * 0.45, t * 0.5);
}

function avisoInvestida(id: string): void {
  const cell = document.getElementById(id);
  if (!cell) return;
  const a = document.createElement('span');
  a.className = 'aviso-investida';
  a.textContent = T.investida;
  cell.appendChild(a);
  cell.classList.add('investindo');
}

/** Tremida rápida em quem levou dano. */
const tremendo = new WeakMap<HTMLElement, number>();
function shake(el: HTMLElement): void {
  el.classList.remove('hit');
  void el.offsetWidth; // reinicia a animação
  el.classList.add('hit');
  // o redesenho não tira a classe (ver morph.ts): sai quando a tremida acaba
  clearTimeout(tremendo.get(el));
  tremendo.set(el, window.setTimeout(() => el.classList.remove('hit'), 550));
}

function showFx(events: GameEvent[]): void {
  for (const e of events) {
    const fx = fxText(e);
    if (!fx) continue;
    const el = document.getElementById(fx[0]);
    if (!el) continue;
    if (fx[2].startsWith('dmg')) {
      shake(el.closest<HTMLElement>('.hcard') ?? el);
      // impacto bem visível onde o golpe acertou
      const imp = document.createElement('span');
      imp.className = 'impacto';
      imp.setAttribute(EFEMERO, '');
      el.appendChild(imp);
      setTimeout(() => imp.remove(), 500);
      if (e.t === 'HeroDamaged') golpeNoHeroi(e.side, e.amount);
    }
    if (fx[2] === 'buff' || fx[2] === 'sh ganho') {
      // fortalecer: coluna de luz dourada com setas subindo, por cima da criatura (a animação dela não muda)
      efeitoNaCasa(fx[0], fx[2] === 'buff' ? 'buff-aura' : 'buff-aura escudo', '<i></i><i></i><i></i>', 1200);
      el.classList.add('fortalecida');
      setTimeout(() => el.classList.remove('fortalecida'), 1200);
    }
    if (e.t === 'HeroHealed') {
      const hc = el.closest<HTMLElement>('.hcard');
      if (hc) { hc.classList.add('curado'); setTimeout(() => hc.classList.remove('curado'), 900); }
    }
    efeitoNaCasa(fx[0], 'fx ' + fx[2], fx[1].replace(/&/g, '&amp;').replace(/</g, '&lt;'), 1100);
  }
}

/*
 * Efeitos que ficam um tempo na casa (números flutuantes, luz de fortalecer). A tela é redesenhada a todo momento
 * (um toque numa carta já redesenha): sem isto o efeito sumia no meio e o próximo começava do zero, e as criaturas
 * pareciam piscar. Cada efeito guarda quando começou e, depois de cada redesenho, volta do ponto em que estava.
 */
interface EfeitoAtivo { id: string; cls: string; html: string; t0: number; dur: number; k: number }
let efeitosAtivos: EfeitoAtivo[] = [];
let efeitoSeq = 0;

function efeitoNaCasa(id: string, cls: string, html: string, dur: number): void {
  const e: EfeitoAtivo = { id, cls, html, t0: performance.now(), dur, k: ++efeitoSeq };
  efeitosAtivos.push(e);
  porEfeito(e, 0);
}

function porEfeito(e: EfeitoAtivo, passou: number): void {
  const alvo = document.getElementById(e.id);
  if (!alvo) return;
  const s = document.createElement('span');
  s.className = e.cls;
  s.dataset.efeito = String(e.k);
  s.setAttribute(EFEMERO, '');
  s.innerHTML = e.html;
  if (passou > 0) s.style.animationDelay = `-${Math.round(passou)}ms`;
  alvo.appendChild(s);
  setTimeout(() => s.remove(), Math.max(0, e.dur - passou));
}

/** Depois de redesenhar a partida: devolve os efeitos que ainda não terminaram, continuando de onde estavam. */
function reporEfeitos(): void {
  const agora = performance.now();
  efeitosAtivos = efeitosAtivos.filter(e => agora - e.t0 < e.dur);
  for (const e of efeitosAtivos) if (!document.querySelector(`[data-efeito="${e.k}"]`)) porEfeito(e, agora - e.t0);
}

/* ---------- desenho ---------- */

/** Janelinha do som: liga/desliga música e efeitos separados. */
let somAberto = false;
function somHtml(): string {
  if (!somAberto) return '';
  const p = prefsSom();
  const bt = (act: string, nome: string, on: boolean) =>
    `<button class="som-op${on ? ' on' : ''}" data-act="${act}" aria-pressed="${on}"><span>${nome}</span><b>${on ? T.ligado : T.desligado}</b></button>`;
  return `<div class="som-painel" role="dialog" aria-label="${T.som}"><div class="som-topo"><b>${iconeSom()} ${T.som}</b>`
    + `<button class="som-fecha" data-act="som" aria-label="${T.voltar}">✕</button></div>`
    + bt('som-musica', T.somMusica, p.musica) + bt('som-efeitos', T.somEfeitos, p.efeitos) + '</div>';
}

/** Tela de cartas aberta antes (coleção ou montagem): ao sair dela, as cartas vistas perdem o "NOVA". */
let vistaAntes: string[] | null = null;
function marcarNovasVistas(): void {
  const agora = tela === 'colecao' && !M ? Object.keys(prog.cartas)
    : tela === 'montar' && montagem?.passo === 2 && !M ? cartasDisponiveis(montagem.signos[0], montagem.signos[1] ?? montagem.signos[0]) : null;
  if (vistaAntes && (!agora || agora.join() !== vistaAntes.join())) {
    const q = marcarVistas(prog, vistaAntes);
    if (q !== prog) mudarProgresso(q);
  }
  vistaAntes = agora;
}

/** Janelas com rolagem que não podem voltar para o topo quando a tela é redesenhada (ex.: coletar uma missão). */
const ROLAGENS = ['.ov.missoes', '.ov.missoes .panel', '.ov.missoes .ms3-corpo', '.ov.config', '.ov.config .panel', '.ov.visual .vs-grade', '.ov.visual .vs-corpo'];

function render(): void {
  const antes = ROLAGENS.map(s => document.querySelector(s)?.scrollTop ?? 0);
  // vídeo do campeão no VS: um redesenho cria o elemento de novo; ele continua do ponto onde estava
  const videos = new Map([...document.querySelectorAll<HTMLVideoElement>('video.camp-anim, .av-video video')].map(v => [v.getAttribute('src'), v.currentTime]));
  desenhar();
  ROLAGENS.forEach((s, i) => { const el = document.querySelector(s); if (el && antes[i]) el.scrollTop = antes[i]; });
  document.querySelectorAll<HTMLVideoElement>('video.camp-anim, .av-video video').forEach(v => { const t = videos.get(v.getAttribute('src')); if (t) v.currentTime = t; });
}

function desenhar(): void {
  // primeiro acesso: antes de tudo, a escolha do idioma
  if (!idiomaEscolhido() && !M) {
    app().innerHTML = idiomaInicialHtml();
    return;
  }
  // login obrigatório: sem conta, só aparece a tela de entrada
  if (nuvemAtiva() && !logado() && !convidado && !M) {
    app().innerHTML = entrarHtml(entrarComEmail, avisoCfg);
    return;
  }
  marcarNovasVistas();
  if (tela === 'campanha' && !M) salvarTelaCampanha(telaCamp.signo, telaCamp.fase);
  const root = app();
  // cenário e tabuleiro cósmicos só durante a partida
  document.body.classList.toggle('batalha', !!M);
  trilha(M ? 'batalha' : 'menu');
  if (!M) {
    // o progresso pode ter vindo da nuvem: o tabuleiro acompanha
    aplicarTabuleiro(prog.visual.tabuleiro);
    if (temAtualizacao) mostrarAtualizacao();
    emDia();
    const dlg = dialogo === 'nivel' ? dificuldadeHtml(deckAtivo(meus), nivel) : dialogo === 'regras' ? regrasHtml(prog.teste, dev)
      : dialogo === 'missoes' ? missoesHtml(prog, hoje(), telaMissoes, new Date(), dadosAmigos()) : dialogo === 'config' ? configHtml(perfil, avisoCfg, telaCfg, nomeRascunho, dev)
      : dialogo === 'visual' ? visualHtml(prog, telaVisual, signoDoJogador(), perfil, nomeRascunho)
      // procurando adversário: só a tela da busca (a tabela do ranking não aparece por baixo, nem por um instante)
      : dialogo === 'ranking' && busca ? buscaHtml(busca.rival, Date.now() - busca.inicio)
      : dialogo === 'ranking' ? rankingHtml(situacaoRanking(), acessoRanking() !== 'indisponivel' ? classificacaoAtual() : null, acessoRanking(), moedasHtml(prog)) + (recompRank ? recompensasRankHtml(situacaoRanking().meu?.pontos ?? null) : '') + (premioRank ?? '') : '';
    const conteudo = gal ? galleryHtml(gal, galSel)
      : tela === 'montar' && montagem ? montarHtml(montagem, meus.decks, meus.ativo, prog)
      : tela === 'conhecer' ? startHtml(new Date()) + (dialogo === 'regras' ? dlg : '')
      : tela === 'colecao' ? colecaoHtml(prog, telaColecao, deckAtivo(meus)?.cartas)
      : tela === 'campanha' ? campanhaHtml(prog, telaCamp, deckAtivo(meus))
      : tela === 'pacotes' ? hubHtml(new Date(), deckAtivo(meus), prog, temColeta(prog, hoje()), perfil.nome) + pacotesHtml(prog, telaPacotes)
      : hubHtml(new Date(), deckAtivo(meus), prog, temColeta(prog, hoje()), perfil.nome) + dlg + (prog.inicial ? '' : inicialHtml());
    const extra = somHtml() + (revela ?? '') + htmlDesafio();
    // Loja/Personalizar já aberta: muda só o que mudou (trocar de aba ou de item não recria as imagens nem pisca)
    if ((dialogo === 'visual' && root.querySelector('.ov.visual')) || (dialogo === 'missoes' && root.querySelector('.ov.missoes')) || (dialogo === 'ranking' && root.querySelector('.ov.ranking'))) morfar(root, conteudo + extra);
    else { root.innerHTML = conteudo; root.insertAdjacentHTML('beforeend', extra); }
    ajustarZooms(root);
    return;
  }
  const hs = root.querySelector('.hand');
  const sl = hs ? hs.scrollLeft : 0;
  precarregarVisiveis(M.g);
  const v: View = {
    s: M.shown, sel: M.sel, msg: M.msg, active: M.active, striking: M.striking,
    canAct: !M.busy && M.g.phase === 'plan',
    canUndo: !M.busy && M.g.phase === 'plan' && M.plan.length > 0,
    canBurn: !M.busy && M.g.phase === 'plan' && !M.g.p.recharged && (M.sel !== null || preparadasAtual(M).length === 1),
    zoom: zoomAtual(M),
    preparadas: preparadasAtual(M),
    info: infoAberta,
    nivel: ultimo?.modo === 'rapida' ? T.nivelNome[M.nivel] : ultimo?.modo === 'campanha' ? `${T.faseN(ultimo.fase)}/${FASES}` : undefined,
    rival: ultimo?.modo === 'ranqueada' ? ultimo.rival.nome : undefined,
    avatarP: prog.visual.avatar ? avatarHtml(prog.visual.avatar, M.g.p.sign) : undefined,
    avatarE: ultimo?.modo === 'ranqueada' ? avatarHtml(ultimo.rival.avatar, M.g.e.sign) : undefined,
    relogio: M.prazo && M.g.phase === 'plan' && !M.busy ? Math.max(0, M.prazo - Date.now()) : undefined,
    fim: M.g.phase !== 'over' || M.busy ? null : M.fim === 'pronto' ? 'fixo' : 'anim',
    fxFim: M.g.phase === 'over' && !M.busy ? M.fxFim : undefined,
    emoP: balaoEmote(M.emoP), emoE: balaoEmote(M.emoE),
    chat: M.chat && M.g.phase !== 'over' ? prog.visual.emotes.map(id => itemVisual(id)).filter(i => !!i)
      .map(i => `<button class="chat-emo" data-act="emote" data-id="${i!.id}" role="menuitem" title="${nomeVisual(i!)}">${emoteHtml(i!)}</button>`).join('') : undefined,
  };
  const tut = M.confirma || M.g.phase === 'over' ? { html: '' }
    : tutorialHtml({ rodada: M.g.round, ocupado: M.busy, selecionou: M.sel !== null, jogou: M.plan.length > 0,
      podeInvocar: M.g.p.hand.some(h => card(h.cid).type === 'unit' && costOf(M!.g.p, h.cid) <= M!.g.p.mana),
      carta: ((P: typeof v.s.p) => { const i = P.hand.findIndex(h => card(h.cid).type === 'unit' && costOf(P, h.cid) <= P.mana); return i < 0 ? null : i; })(v.s.p) });
  const html = gameHtml(v) + tut.html + (M.confirma ? desistirHtml() : '') + (M.g.phase === 'over' && M.fim === 'pronto' ? endHtml(M.g, M.premio, botoesFim(M), M.cartasFim, (M.paradas && M.paradas >= PARADAS_MAX ? `<p class="fim-parado">⏱ ${T.paradoDesistiu}</p>` : '') + botaoAnuncio(M)) : '')
    + somHtml() + (revela ?? '') + htmlDesafio();
  // a partida não é remontada: só muda o que mudou (ver morph.ts); as criaturas, imagens e animações continuam as mesmas
  if (root.querySelector(':scope > .table')) morph(root, html); else root.innerHTML = html;
  // destaque do tutorial: fica nos mesmos elementos entre um redesenho e outro (sem recomeçar a pulsação)
  const alvos = tut.alvo ? [...root.querySelectorAll<HTMLElement>(tut.alvo)] : [];
  root.querySelectorAll('.tut-alvo').forEach(el => { if (!alvos.includes(el as HTMLElement)) el.classList.remove('tut-alvo'); });
  alvos.forEach(el => el.classList.add('tut-alvo'));
  // mãozinha: na casa do meio da frente, se der; senão no primeiro alvo
  const comMao = tut.mao ? alvos.find(x => x.id === 'c-p-1-0') ?? alvos.find(x => /^c-p-\d-0$/.test(x.id)) ?? alvos[0] : undefined;
  root.querySelectorAll('.tut-mao').forEach(m => { if (m.parentElement !== comMao) m.remove(); });
  if (comMao && !comMao.querySelector(':scope > .tut-mao')) {
    if (getComputedStyle(comMao).position === 'static') comMao.style.position = 'relative';
    comMao.insertAdjacentHTML('beforeend', `<span class="tut-mao" ${EFEMERO} aria-hidden="true">👇</span>`);
  }
  reporMortos();
  reporEfeitos();
  const h2 = root.querySelector('.hand');
  if (h2) h2.scrollLeft = sl;
  ajustarZooms(root);
}

/** Botões da tela final na campanha: próxima fase (se venceu) ou tentar de novo, e voltar ao mapa. */
function botoesFim(m: Match): string | undefined {
  if (ultimo?.modo === 'ranqueada') {
    const share = m.subiuLiga ? `<button class="btn rc fim2-share" data-act="compartilhar-liga">${ic('compartilhar', 'ic-bt')}${T.shareBt}</button>` : '';
    return `<button class="btn go" data-act="rk-de-novo">${ic('jogar-rank', 'ic-bt')}${T.rank.proximaPartida}</button><span class="fim2-linha">${share}<button class="btn rc fim2-roxo" data-act="rk-ver">${ic('trofeu', 'ic-bt')}${T.rank.verRanking}</button><button class="btn rc fim2-menu" data-act="menu">${ic('inicio', 'ic-bt')}${T.menuPrincipal}</button></span>`;
  }
  if (ultimo?.modo !== 'campanha') return undefined;
  const prox = m.g.result === 'p' && ultimo.fase < FASES;
  // venceu o chefe (fase 10) pela primeira vez: mundo concluído e atalho para o próximo mundo
  const i = MUNDOS.indexOf(ultimo.signo), seguinte = i >= 0 && i < MUNDOS.length - 1 ? MUNDOS[i + 1] : null;
  const concluido = m.concluiu ? `<p class="fim-concluido">${T.mundoConcluido(RACES[ultimo.signo].n)}</p>` : '';
  return concluido + (prox ? `<button class="btn go" data-act="proxfase">${T.proximaFaseN(ultimo.fase + 1)}</button>`
    : m.concluiu && seguinte ? `<button class="btn go" data-act="proxmundo" data-r="${seguinte}">${T.proximoMundo(RACES[seguinte].n)}</button>`
    : `<button class="btn go" data-act="again">${m.g.result === 'p' ? T.revanche : T.tentarDeNovo}</button>`)
    + `<span class="fim2-linha"><button class="btn rc" data-act="mapa">${T.mapa}</button><button class="btn rc fim2-menu" data-act="menu">${ic('inicio', 'ic-bt')}${T.menuPrincipal}</button></span>`;
}

/** Magias sem alvo já preparadas nesta rodada (aparecem paradas ao lado do campo até a Batalha). */
function preparadasAtual(m: Match): { cid: string; k: number }[] {
  if (m.busy || m.g.phase !== 'plan') return [];
  return m.plan.flatMap((x, k) => {
    const cid = m.base.p.hand[x.bi]?.cid;
    return x.a.t === 'spell' && cid && alvoAutomatico(cid) ? [{ cid, k }] : [];
  });
}

/** Troca só a carta aberta grande (sem redesenhar a tela toda). */
function atualizarZoom(m: Match): void {
  const root = app();
  root.querySelector(':scope > .zoom')?.remove();
  const z = zoomAtual(m);
  if (z) root.insertAdjacentHTML('beforeend', zoomHtml(z));
  ajustarZooms(root);
}

/** Carta aberta grande: a selecionada na mão, ou a criatura tocada no tabuleiro (também durante a Batalha). */
function zoomAtual(m: Match): Zoom | null {
  if (m.busy) return zoomCriatura(m, m.shown);
  if (m.g.phase !== 'plan') return null;
  if (m.sel !== null) {
    const h = m.g.p.hand[m.sel];
    if (!h) return null;
    const c = card(h.cid);
    // aparece na metade da arena que não vai ser tocada: criatura e magia em aliado vão para o seu lado
    const miraInimigo = c.type === 'spell' && ['dmg', 'poison', 'lane', 'face'].includes(c.sp);
    return { cid: h.cid, cost: costOf(m.g.p, h.cid), lado: miraInimigo ? 'p' : 'e' };
  }
  return zoomCriatura(m, m.g);
}

function zoomCriatura(m: Match, s: GameState): Zoom | null {
  if (!m.inspect) return null;
  const { side, l, d } = m.inspect;
  const u = s[side].board[l][d];
  if (!u || (side === 'e' && u.hidden)) return null;
  return { cid: u.cid, atk: effAtk(s[side].board, l, u), hp: u.hp, lado: side === 'p' ? 'e' : 'p' };
}

/** Fim de partida: primeiro o lado de quem perdeu desce, treme e racha; depois aparece o resultado. */
function fimDeJogo(m: Match): void {
  m.fim = 'caindo';
  avisarJogando(false);
  partidasDesdeAnuncio++;
  anotar('partida', {
    modo: ultimo?.modo, fase: ultimo?.modo === 'campanha' ? `${ultimo.signo}-${ultimo.fase}` : undefined, nivel: m.nivel,
    signo: m.g.p.sign, signo2: m.g.p.sign2, rival: m.g.e.sign, rival2: m.g.e.sign2,
    resultado: m.g.surrendered === 'p' ? 'desistiu' : m.g.result === 'p' ? 'venceu' : m.g.result === 'draw' ? 'empate' : 'perdeu',
    rodadas: m.g.round, segundos: Math.round((Date.now() - (m.inicio ?? Date.now())) / 1000), logado: logado(),
  });
  m.premio = premiar(m);
  // marcos (para medir onde as pessoas param) e a avaliação da Play Store num momento feliz
  const venceu = m.g.result === 'p' && m.g.surrendered !== 'p';
  if (ultimo?.modo === 'tutorial') marco('tutorial');
  if (venceu) marco('primeira_vitoria');
  if (contarParaAvaliacao(venceu, !!m.subiuLiga)) setTimeout(() => { void pedirAvaliacao().then(ok => { if (ok) marco('avaliacao', true); }); }, DESABA_MS + 2500);
  tutorialFimDePartida();
  m.fxFim = efeitoDoFim(m);
  tocar(m.g.result === 'p' ? 'vitoria' : 'derrota');
  render();
  setTimeout(() => { if (M === m) { m.fim = 'pronto'; render(); } }, DESABA_MS + (m.fxFim?.atraso ?? 0));
}

/** Efeito de Vitória do vencedor: o seu (se venceu) ou o do rival (sorteado no começo; na Ranqueada, sempre o mesmo para o mesmo jogador). */
function efeitoDoFim(m: Match): Match['fxFim'] {
  const r = m.g.result;
  if (r !== 'p' && r !== 'e') return undefined;
  if (ultimo?.modo === 'tutorial') return undefined;
  const id = r === 'p' ? prog.visual.final : m.fxRival ?? '';
  const src = videoEfeito(id), it = itemVisual(id);
  if (!src || !it) return undefined;
  return { src, lado: r === 'p' ? 'e' : 'p', atraso: it.atraso ?? 0 };
}

/** Prêmio do fim da partida (Partida Rápida: Poeira; desistir não dá prêmio). Devolve o texto para a tela final. */
const PREMIO_GUIADA = 100;
function premiar(m: Match): string | undefined {
  // missões: tudo o que fez conta; partida e vitória só sem desistir
  emDia();
  const venceu = m.g.result === 'p';
  if (m.g.surrendered !== 'p') { m.cont.partida = 1; if (venceu) m.cont.vitoria = 1; }
  if (venceu && ultimo?.modo === 'campanha') m.cont.fase = 1;
  mudarProgresso(contarPartidaConvite(registrar(prog, m.cont), m.cont.partida ?? 0));
  void confirmarSeConvidado();
  return premioDaPartida(m);
}

function premioDaPartida(m: Match): string | undefined {
  if (ultimo?.modo === 'campanha') {
    if (m.g.result !== 'p') return undefined;
    const { signo, fase: n } = ultimo;
    if (n === FASES && !estrelas(prog, signo, n)) m.concluiu = true;
    const r = vencerFase(prog, signo, n, m.g.p.hp, new Rng(randomSeed()));
    mudarProgresso(r.p);
    const partes = ['⭐'.repeat(r.estrelas), `+${r.poeira} ✨`];
    if (r.gemas) partes.push(`+${r.gemas} 💎`);
    if (r.cartas.length) {
      if (r.lenda) partes.push(T.lendaGanha(card(`${signo}25`).name));
      // as cartas aparecem na própria tela de vitória (não depois, por cima da próxima luta)
      m.cartasFim = cartasGanhasHtml(r.cartas, r.novas);
    }
    return partes.join(' · ');
  }
  if (ultimo?.modo === 'ranqueada') {
    const r = terminarRanqueada(m.g.result === 'p' ? 'vitoria' : m.g.result === 'draw' ? 'empate' : 'derrota', ultimo.rival.pontos);
    if (!r) return undefined;
    const li = ligaDe(r.e.pontos);
    const partes = [`${r.delta >= 0 ? '+' : '−'}${Math.abs(r.delta)} 🏆`, `${r.e.pontos} ${T.rank.pontos}`];
    if (r.subiu) { partes.push(T.rank.subiuLiga(ligaNome(li))); m.subiuLiga = LIGAS[li].id; }
    else if (r.caiu) partes.push(T.rank.caiuLiga(ligaNome(li)));
    return partes.join(' · ');
  }
  if (ultimo?.modo === 'tutorial') {
    if (m.g.result !== 'p') return undefined;
    mudarProgresso({ ...prog, poeira: prog.poeira + PREMIO_GUIADA });
    return `+${PREMIO_GUIADA} ✨`;
  }
  if (ultimo?.modo !== 'rapida' || m.g.surrendered === 'p') return undefined;
  const r = premioRapida(prog, m.g.result === 'p', diaDe(new Date()));
  mudarProgresso(r.p);
  return r.poeira ? `+${r.poeira} ✨` : T.limiteRapida;
}

/** Toques do menu de ilhas e da montagem de deck. Devolve true se tratou o toque. */
function menuClick(a: string | undefined, t: HTMLElement): boolean {
  switch (a) {
    case 'hub': {
      // Meus Decks aberto pelo "Trocar" da Campanha ou da Partida Rápida: ao fechar, volta para lá
      if (tela === 'colecao') rolagemColecao = document.querySelector('.m-corpo .ggrid')?.scrollTop ?? 0;
      const volta = tela === 'montar' ? voltarDaMontagem : null;
      voltarDaMontagem = null;
      gal = null; dialogo = null;
      tela = volta === 'campanha' ? 'campanha' : 'hub';
      if (volta === 'rapida') dialogo = 'nivel';
      render();
      return true;
    }
    case 'fechar': dialogo = null; busca = null; nomeRascunho = null; render(); return true;
    case 'conhecer': tela = 'conhecer'; render(); return true;
    case 'regras': dialogo = 'regras'; render(); return true;
    case 'config': avisoCfg = ''; nomeRascunho = null; telaCfg = { aba: 'geral', confirma: null }; dialogo = 'config'; tocar('clique'); render(); return true;
    case 'cfg-giro': toggleRot(); render(); return true;
    case 'cfg-idioma': if (ehIdioma(t.dataset.l) && t.dataset.l !== IDIOMA) trocarIdioma(t.dataset.l); return true;
    case 'cfg-aba': telaCfg = { aba: t.dataset.a as TelaConfig['aba'], confirma: null }; avisoCfg = ''; nomeRascunho = null; tocar('clique'); render(); app().querySelector('.cfg-conteudo')?.scrollTo(0, 0); return true;
    case 'cfg-cancelar': telaCfg = { ...telaCfg, confirma: null }; render(); return true;
    case 'cfg-sair-pede': telaCfg = { ...telaCfg, confirma: 'sair' }; render(); return true;
    case 'cfg-restaurar-pede': telaCfg = { ...telaCfg, confirma: `restaurar-${Number(t.dataset.i)}` }; render(); return true;
    case 'cfg-editar-nome': {
      if (diasParaTrocarNome(perfil, Date.now())) return true;
      nomeRascunho = perfil.nome;
      render();
      const el = app().querySelector<HTMLInputElement>('#cfg-nome'); el?.focus(); el?.select();
      return true;
    }
    case 'cfg-nome-cancelar': nomeRascunho = null; render(); return true;
    case 'cfg-nome-salvar': {
      if (nomeRascunho === null) return true;
      const novo = trocarNome(perfil, nomeRascunho, Date.now());
      nomeRascunho = null;
      if (novo !== perfil) { perfil = novo; salvarPerfil(perfil); tocar('carta'); }
      render();
      return true;
    }
    case 'cfg-restaurar':
      // só depois da confirmação (o progresso de agora vira cópia antes de trocar)
      if (telaCfg.confirma !== `restaurar-${Number(t.dataset.i)}`) return true;
      telaCfg = { ...telaCfg, confirma: null };
      if (restaurarBackup(Number(t.dataset.i))) avisoCfg = T.cfgRestaurado;
      render();
      return true;
    case 'cfg-versao':
      if (++toquesVersao >= 7) {
        toquesVersao = 0; dev = !dev; salvarDev(dev);
        // saindo do modo desenvolvedor: desliga o Modo teste
        if (!dev && prog.teste) mudarProgresso({ ...prog, teste: false });
        aviso(dev ? T.devLigado : T.devDesligado);
      }
      return true;
    case 'cfg-google': void entrarGoogle(); return true;
    case 'cfg-email': {
      const email = (app().querySelector<HTMLInputElement>('#cfg-email')?.value ?? '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { avisoCfg = T.cfgEmailInvalido; render(); return true; }
      void entrarEmail(email).then(ok => { avisoCfg = ok ? T.cfgEmailEnviado : ''; render(); });
      return true;
    }
    case 'cfg-sair': if (telaCfg.confirma !== 'sair') return true; telaCfg = { ...telaCfg, confirma: null }; void sair().then(() => { avisoCfg = ''; dialogo = null; tela = 'hub'; render(); }); return true;
    case 'en-convidado': convidado = true; salvarConvidado(true); avisoCfg = ''; render(); return true;
    case 'en-email': entrarComEmail = true; render(); app().querySelector<HTMLInputElement>('#cfg-email')?.focus(); return true;
    case 'torneio': case 'evento': emBreve(); return true;
    case 'ranqueada': case 'rk-recarregar': abrirRanking(); return true;
    case 'loja': case 'personalizar':
      telaVisual = { modo: a === 'loja' ? 'loja' : 'meus', aba: telaVisual.aba, sel: null, confirmar: false, msg: '' }; nomeRascunho = null;
      dialogo = 'visual'; precarregarVisuais(); render();
      // amigos confirmados (para mostrar quanto falta no avatar exclusivo)
      if (logado() && !conviteAtual()) void carregarConvite().then(() => { if (dialogo === 'visual') render(); });
      return true;
    case 'vis-aba': {
      telaVisual = { ...telaVisual, aba: t.dataset.a as TelaVisual['aba'], sel: null, confirmar: false, msg: '' };
      render();
      // outra aba: a lista começa do topo (escolher um item mantém a rolagem)
      document.querySelectorAll('.ov.visual .vs-grade, .ov.visual .vs-corpo').forEach(el => { el.scrollTop = 0; });
      return true;
    }
    case 'vis-item': telaVisual = { ...telaVisual, sel: t.dataset.id!, confirmar: false, msg: '' }; tocar('selecionar'); render(); return true;
    case 'gema-comprar': {
      if (telaVisual.comprando) return true;
      telaVisual = { ...telaVisual, comprando: true, msg: T.vis.comprando };
      render();
      void comprarPacote(t.dataset.id!).then(r => {
        telaVisual = { ...telaVisual, comprando: false, msg: r === 'ok' ? telaVisual.msg : r === 'pendente' ? T.vis.pendente : r === 'cancelada' ? T.vis.cancelada : T.vis.erroCompra };
        if (!M) render();
      });
      return true;
    }
    case 'vis-comprar-nao': telaVisual = { ...telaVisual, confirmar: false }; render(); return true;
    case 'vis-comprar': {
      // 1º toque: confere a moeda e pede confirmação (nada é gasto ainda)
      const falta = podeComprar(prog, t.dataset.id!);
      telaVisual = { ...telaVisual, confirmar: !falta, msg: falta === 'gemas' ? T.vis.semGemas : falta === 'poeira' ? T.vis.semPoeira : '' };
      render();
      return true;
    }
    case 'vis-comprar-ok': {
      if (!telaVisual.confirmar) return true;
      const id = t.dataset.id!, novo = comprarVisual(prog, id), item = itemVisual(id);
      if (novo === prog || !item) { telaVisual = { ...telaVisual, confirmar: false }; render(); return true; }
      mudarProgresso(novo);
      aplicarTabuleiro(prog.visual.tabuleiro);
      telaVisual = { ...telaVisual, confirmar: false, msg: T.vis.comprou(nomeVisual(item)) };
      tocar('vitoria');
      render();
      return true;
    }
    case 'vis-usar': {
      mudarProgresso(usarVisual(prog, t.dataset.id!));
      aplicarTabuleiro(prog.visual.tabuleiro);
      // a prévia passa a mostrar o que acabou de ser equipado
      telaVisual = { ...telaVisual, sel: t.dataset.id!, confirmar: false, msg: '' };
      tocar('carta');
      render();
      return true;
    }
    case 'rk-jogar': buscarRival(); return true;
    case 'rk-cancelar': {
      // a busca é local: cancelar é imediato (o rival sorteado depois disso é descartado)
      if (!busca || busca.rival) return true;
      busca = null;
      window.clearInterval(relogioBusca);
      render();
      aviso(T.rank.buscaCancelada);
      return true;
    }
    case 'rk-minha': {
      // rola só a lista até a sua linha (a tela não se mexe)
      const lista = app().querySelector<HTMLElement>('.rk-lista:not(.rk-fixo)'), eu = lista?.querySelector<HTMLElement>('.rk-l.eu');
      if (lista && eu) lista.scrollTo({ top: eu.offsetTop - lista.clientHeight / 2 + eu.clientHeight / 2, behavior: 'smooth' });
      return true;
    }
    case 'rk-premio-ok': premioRank = null; render(); return true;
    case 'rk-recomp': recompRank = true; render(); return true;
    case 'rk-recomp-fechar': recompRank = false; render(); return true;
    case 'missoes': emDia(); dialogo = 'missoes'; telaMissoes = { ajuda: false, trocar: null }; void confirmarSeConvidado(); render(); return true;
    case 'maba': {
      telaMissoes = { ajuda: false, trocar: null, aba: t.dataset.a as TelaMissoes['aba'] };
      if (telaMissoes.aba === 'amigos') abrirAmigos();
      render();
      return true;
    }
    case 'scoletar': {
      const r = coletarSemana(prog, t.dataset.id!);
      if (!r.poeira) return true;
      mudarProgresso(r.p); tocar('cura'); render();
      aviso(`+${r.poeira} ✨ · +${r.gemas} 💎`);
      return true;
    }
    case 'sbau': {
      const r = abrirBauSemana(prog, new Rng(randomSeed()), prog.inicial ?? undefined);
      if (!r) return true;
      mudarProgresso(r.p); tocar('vitoria');
      revela = revelarHtml(T.bauSemana, r.cartas, r.novas, `+${BAU_SEMANA_POEIRA} ✨`);
      render();
      return true;
    }
    case 'cv-recarregar': abrirAmigos(); render(); return true;
    case 'cv-convidar': void convidarAmigos(); return true;
    case 'cv-usar': {
      const cod = (app().querySelector<HTMLInputElement>('#cv-cod')?.value ?? '').trim();
      amigosCodigo = cod;
      void usarCodigo(cod).then(r => {
        const msgs: Record<string, string> = { ok: T.cvOk, invalido: T.cvInvalido, proprio: T.cvProprio, ja: T.cvJa, antiga: T.cvAntiga, conta: T.cvPrecisaConta, erro: T.cvFalhou };
        aviso(msgs[r] ?? T.cvFalhou);
        if (r === 'ok' || r === 'ja') mudarProgresso({ ...prog, convite: { ...prog.convite, usou: true } });
        if (r === 'ok') amigosCodigo = '';
        abrirAmigos(); render();
      });
      return true;
    }
    case 'cv-pegar': void pegarPremiosConvite(); return true;
    case 'excl-ir': {
      // exclusivo na Loja/Personalizar: vai direto para a aba das Missões onde se ganha
      emDia();
      dialogo = 'missoes';
      telaMissoes = { ajuda: false, trocar: null, aba: t.dataset.a === 'amigos' ? 'amigos' : 'seq' };
      if (telaMissoes.aba === 'amigos') abrirAmigos();
      render();
      return true;
    }
    case 'excl-usar': {
      mudarProgresso(usarVisual(prog, t.dataset.id!));
      aplicarTabuleiro(prog.visual.tabuleiro);
      revela = exclusivosNaFila.shift() ?? null;
      tocar('carta'); render();
      return true;
    }
    case 'compartilhar-excl': {
      const i = itemVisual(t.dataset.id!);
      if (i) void compartilharConquista(arteExclusivo(i), T.vis.ganhouExcl(nomeVisual(i)));
      return true;
    }
    case 'compartilhar-lenda': {
      const cid = t.dataset.c ?? '';
      const c = CARDS[cid] ?? CARDS[baseCid(cid)];
      if (c) void compartilharConquista(artUrl(baseCid(cid), c.race, 'parado'), T.shareLendaTit(card(cid).name));
      return true;
    }
    case 'majuda': telaMissoes = { ...telaMissoes, ajuda: !telaMissoes.ajuda }; render(); return true;
    case 'mtrocar-nao': telaMissoes = { ...telaMissoes, trocar: null }; render(); return true;
    case 'mtrocar-ok': {
      if (telaMissoes.trocar !== t.dataset.id) return true;
      telaMissoes = { ...telaMissoes, trocar: null };
      mudarProgresso(trocar(prog, t.dataset.id!, new Rng(randomSeed())));
      tocar('carta');
      render();
      return true;
    }
    case 'login': {
      const r = coletarLogin(prog, hoje(), new Rng(randomSeed()), prog.inicial ?? undefined);
      if (!r) return true;
      mudarProgresso(r.p);
      atualizarLembrete();
      tocar('vitoria');
      if (r.cartas.length) revela = revelarHtml(T.calendario, r.cartas, r.novas, [r.premio.poeira ? `+${r.premio.poeira} ✨` : '', r.premio.gemas ? `+${r.premio.gemas} 💎` : ''].filter(Boolean).join(' · '));
      else aviso(`+${r.premio.poeira ?? 0} ✨ · ${T.loginVolte}`);
      // completou os 7 dias: prêmio exclusivo da primeira sequência (aparece depois das cartas do dia)
      if (r.p.login.passo === 0) ganhouExclusivo('seq7');
      render();
      return true;
    }
    case 'lembrete': {
      if (lembreteLigado()) { void desligarLembrete().then(() => render()); return true; }
      void ligarLembrete().then(ok => { if (ok) { atualizarLembrete(); marco('lembrete'); } else aviso(T.lembreteNegado); render(); });
      return true;
    }
    case 'mcoletar': {
      const r = coletar(prog, t.dataset.id!);
      if (!r.poeira) return true;
      mudarProgresso(r.p);
      tocar('cura');
      render();
      aviso(`+${r.poeira} ✨`);
      return true;
    }
    case 'mtrocar': telaMissoes = { ...telaMissoes, trocar: t.dataset.id ?? null }; render(); return true;
    case 'bau': {
      const r = abrirBau(prog, new Rng(randomSeed()));
      if (!r) return true;
      mudarProgresso(r.p);
      tocar('vitoria');
      revela = revelarHtml(T.bauDiario, r.cartas, r.novas, `+${BAU_POEIRA} ✨`);
      render();
      return true;
    }
    case 'compartilhar': void compartilhar(); return true;
    case 'rapida': dialogo = 'nivel'; render(); return true;
    case 'nivel': {
      nivel = t.dataset.n as Nivel;
      salvarNivel(nivel);
      dialogo = null;
      // sem deck montado: joga com um deck aleatório de 2 signos
      const d = deckPronto();
      if (!d) return true;
      void tryLandscape();
      startMatch({ modo: 'rapida', deck: d, nivel });
      return true;
    }
    case 'montar': voltarDaMontagem = tela === 'campanha' ? 'campanha' : dialogo === 'nivel' ? 'rapida' : null; dialogo = null; abrirMontagem(); return true;
    case 'campanha': abrirCampanha(); return true;
    case 'cmundo': telaCamp = { signo: t.dataset.r as Signo, fase: 1 }; ultimaFaseLivre(); render(); return true;
    case 'cfase': telaCamp = { ...telaCamp, fase: Number(t.dataset.n), ajuda: false }; render(); return true;
    case 'cpajuda': telaCamp = { ...telaCamp, ajuda: !telaCamp.ajuda }; render(); return true;
    case 'clutar': {
      if (desafio) return true; // já está entrando na fase (toques repetidos)
      if (!faseLiberada(prog, telaCamp.signo, telaCamp.fase)) return true;
      const d = deckPronto();
      if (!d) return true;
      void tryLandscape();
      mostrarDesafio({ modo: 'campanha', deck: d, signo: telaCamp.signo, fase: telaCamp.fase });
      return true;
    }
    case 'colecao': {
      // volta com os mesmos filtros e no mesmo ponto da lista (na primeira vez: o deck em uso)
      const primeira = !colecaoAberta;
      colecaoAberta = true;
      tela = 'colecao';
      telaColecao = primeira ? { filtro: deckAtivo(meus)?.cartas.length ? 'deck' : prog.inicial ?? 'todas', sel: null, msg: '' }
        : { ...telaColecao, sel: null, msg: '', menu: undefined, confirmar: false, fundiu: undefined, ajuda: false };
      if (telaColecao.filtro === 'deck' && !deckAtivo(meus)?.cartas.length) telaColecao = { ...telaColecao, filtro: 'todas' };
      render();
      const g = document.querySelector('.m-corpo .ggrid');
      if (g && !primeira) g.scrollTop = rolagemColecao;
      return true;
    }
    case 'pacotes': tela = 'pacotes'; telaPacotes = { aberto: null, qtd: 1, confirmar: false }; render(); return true;
    case 'inicial': {
      const s = t.dataset.r as Signo;
      if (prog.inicial) return true;
      mudarProgresso(escolherInicial(prog, s));
      // primeiro deck pronto: as 30 cartas do signo escolhido
      const vago = meus.decks.findIndex(x => !x);
      if (vago >= 0) {
        meus.decks[vago] = { signos: [s, s], cartas: cardsOfSign(s) };
        if (meus.ativo < 0 || faltando(prog, deckAtivo(meus)?.cartas ?? []).length) meus.ativo = vago;
        salvarDecks(meus);
      }
      tocar('vitoria');
      // jogador novo: vai direto para a partida guiada (aprende jogando, antes de ver o menu cheio de opções)
      if (tutorialPendente()) { void tryLandscape(); startMatch({ modo: 'tutorial', sign: s }); render(); return true; }
      render();
      aviso(T.bemVindoSigno(RACES[s].n));
      return true;
    }
    case 'teste':
      mudarProgresso({ ...prog, teste: !prog.teste });
      render();
      aviso(prog.teste ? T.modoTesteLigado : T.modoTesteDesligado);
      return true;
    case 'teste-poeira': if (prog.teste) { mudarProgresso({ ...prog, poeira: prog.poeira + 1000 }); render(); } return true;
    case 'teste-exclusivos': if (prog.teste && dev) { dialogo = null; ganhouExclusivo('seq7'); ganhouExclusivo('convite3'); render(); } return true;
    case 'cfiltro': telaColecao = { ...telaColecao, filtro: t.dataset.r as TelaColecao['filtro'], sel: null, msg: '', menu: undefined }; render(); return true;
    case 'cmenu': { const m = t.dataset.m as MenuColecao; telaColecao = { ...telaColecao, menu: telaColecao.menu === m ? undefined : m }; keepScroll(); return true; }
    case 'cmenu-fecha': telaColecao = { ...telaColecao, menu: undefined }; keepScroll(); return true;
    case 'cop': telaColecao = { ...escolherOpcao(telaColecao, t.dataset.m as MenuColecao, t.dataset.v ?? ''), sel: null, msg: '' }; render(); return true;
    case 'climpar': telaColecao = limparFiltros(telaColecao); render(); return true;
    case 'cnivel': telaColecao = proximoFiltro(telaColecao, 'nivel'); render(); return true;
    case 'crar': telaColecao = proximoFiltro(telaColecao, 'rar'); render(); return true;
    case 'ctipo': telaColecao = proximoFiltro(telaColecao, 'tipo'); render(); return true;
    case 'cajuda': telaColecao = { ...telaColecao, ajuda: !telaColecao.ajuda }; render(); return true;
    case 'ccarta': telaColecao = { ...telaColecao, sel: t.dataset.k!, msg: '', confirmar: false, fundiu: undefined }; keepScroll(); return true;
    case 'cfechar': telaColecao = { ...telaColecao, sel: null, msg: '', confirmar: false, fundiu: undefined }; keepScroll(); return true;
    case 'cfundir-nao': telaColecao = { ...telaColecao, confirmar: false }; keepScroll(); return true;
    case 'cfundir': {
      // 1º toque: confere os requisitos e pede confirmação (nada é gasto ainda)
      const k = telaColecao.sel, nv = Number(t.dataset.nv);
      if (!k) return true;
      const motivo = podeFundir(prog, baseCid(k), nv);
      telaColecao = { ...telaColecao, fundiu: undefined, msg: motivo === 'poeira' ? T.semPoeira : motivo ? T.precisaCopias : '', confirmar: !motivo };
      keepScroll();
      return true;
    }
    case 'cfundir-ok': {
      // confirmou: valida de novo e só então gasta as cópias e a Poeira (uma fusão por vez)
      const k = telaColecao.sel, nv = Number(t.dataset.nv);
      if (!k || fundindo) return true;
      fundindo = true;
      try {
        if (podeFundir(prog, baseCid(k), nv)) { telaColecao = { ...telaColecao, confirmar: false, msg: T.fusaoInvalida }; keepScroll(); return true; }
        const novo = fundir(prog, baseCid(k), nv);
        if (novo === prog) { telaColecao = { ...telaColecao, confirmar: false, msg: T.fusaoInvalida }; keepScroll(); return true; }
        mudarProgresso(novo);
        sincronizarDecks();
        const prox = comNivel(k, nv + 1);
        // sem cópias no nível de antes: o painel passa a mostrar a carta nova
        const sel = copiasNoNivel(prog, k) > 0 ? k : prox;
        telaColecao = { ...telaColecao, sel, confirmar: false, fundiu: prox, msg: T.fundiu(card(k).name, nv + 1) };
        tocar('buff');
        keepScroll();
        const marca = telaColecao;
        window.setTimeout(() => { if (telaColecao === marca) telaColecao = { ...telaColecao, fundiu: undefined }; }, 1500);
      } finally { fundindo = false; }
      return true;
    }
    case 'pver': telaPacotes = { aberto: t.dataset.r as Signo | 'estelar', qtd: 1, confirmar: false }; render(); return true;
    case 'pfecha': telaPacotes = { aberto: null, qtd: 1, confirmar: false }; render(); return true;
    case 'pmenos': telaPacotes = { ...telaPacotes, qtd: Math.max(1, telaPacotes.qtd - 1) }; render(); return true;
    case 'pmais': telaPacotes = { ...telaPacotes, qtd: Math.min(MAX_PACOTES, telaPacotes.qtd + 1) }; render(); return true;
    case 'pmax': {
      const sg = telaPacotes.aberto === 'estelar' ? undefined : telaPacotes.aberto ?? undefined;
      telaPacotes = { ...telaPacotes, qtd: Math.max(1, Math.min(MAX_PACOTES, Math.floor(prog.poeira / precoPacote(sg)))) };
      render(); return true;
    }
    case 'ppedir': telaPacotes = { ...telaPacotes, confirmar: true }; render(); return true;
    case 'pcancela': telaPacotes = { ...telaPacotes, confirmar: false }; render(); return true;
    case 'pconfirma': {
      const id = telaPacotes.aberto;
      // toques repetidos: só a primeira confirmação compra
      if (!id || !telaPacotes.confirmar || Date.now() - ultimaCompra < 1200) return true;
      ultimaCompra = Date.now();
      const sg = id === 'estelar' ? undefined : id;
      const r = abrirPacotes(prog, new Rng(randomSeed()), telaPacotes.qtd, sg);
      telaPacotes = { aberto: null, qtd: 1, confirmar: false };
      if (!r) { render(); return true; }
      mudarProgresso(r.p);
      revela = revelarHtml(sg ? T.pacoteDe(RACES[sg].n) : T.pacoteEstelar, r.cartas, r.novas, '', id);
      // depois da animação, um redesenho não repete a abertura
      const esta = revela;
      window.setTimeout(() => { if (revela === esta) revela = semAbertura(revela); }, 3200);
      tocar('magia');
      render();
      return true;
    }
  }
  const mg = montagem;
  if (!mg || tela !== 'montar') return false;
  if (a !== 'mapagar') mg.apagar = null;
  switch (a) {
    case 'mdecks': mg.passo = 0; break;
    case 'mespaco': {
      const i = Number(t.dataset.i), d = meus.decks[i];
      mg.espaco = i; mg.info = null; mg.msg = '';
      if (d) { mg.signos = [...d.signos]; mg.cartas = [...d.cartas]; mg.nome = d.nome ?? ''; mg.passo = 2; }
      else { mg.signos = []; mg.cartas = []; mg.nome = ''; mg.passo = 1; }
      break;
    }
    case 'musar': meus.ativo = Number(t.dataset.i); salvarDecks(meus); tocar('carta'); aviso(T.deckEmUso(T.deckN(meus.ativo + 1))); break;
    case 'mcancelar': mg.apagar = null; break;
    case 'mapagar': {
      const i = Number(t.dataset.i);
      if (mg.apagar !== i) { mg.apagar = i; break; }
      meus.decks[i] = null;
      if (meus.ativo === i) meus.ativo = meus.decks.findIndex(Boolean);
      salvarDecks(meus);
      mg.apagar = null;
      break;
    }
    case 'msigno': {
      const r = t.dataset.r as Signo;
      if (mg.signos.includes(r)) mg.signos = mg.signos.filter(x => x !== r);
      else if (mg.signos.length < 2) mg.signos.push(r);
      else mg.signos = [mg.signos[1], r];
      break;
    }
    case 'mseguir':
      if (!mg.signos.length) return true;
      // trocou de signos: as cartas que não são deles saem do deck
      mg.cartas = mg.cartas.filter(k => mg.signos.includes(card(k).race));
      mg.passo = 2; mg.info = null; mg.msg = '';
      break;
    case 'mvoltar': mg.passo = 1; break;
    // tocar numa carta abre ela no painel; os botões do painel colocam e tiram cópias
    case 'mcarta': mg.info = t.dataset.k!; mg.msg = ''; keepScroll(); return true;
    case 'mfnivel': mg.fNv = ((mg.fNv ?? 0) + 1) % 6; render(); return true;
    case 'mfsigno': { const [sa, sb] = mg.signos; mg.fSg = !mg.fSg ? sa : mg.fSg === sa && sb && sb !== sa ? sb : null; render(); return true; }
    case 'mftodas': mg.fTodas = !mg.fTodas; render(); return true;
    case 'mfrar': { const o = ['todas', 'c', 'r', 'e', 'l'] as const; mg.fRar = o[(o.indexOf(mg.fRar ?? 'todas') + 1) % o.length]; render(); return true; }
    case 'mfmana': {
      // barra da curva: escolhe esse custo (ou tira o filtro); botão: passa para o próximo custo
      const c = t.dataset.c;
      mg.fMana = c !== undefined ? (mg.fMana === Number(c) ? -1 : Number(c)) : (mg.fMana ?? -1) >= 7 ? -1 : (mg.fMana ?? -1) + 1;
      render(); return true;
    }
    case 'mmais': {
      const k = mg.info;
      if (!k) return true;
      // cada nível é uma carta separada, mas o limite da raridade vale para todos os níveis juntos
      const n = mg.cartas.filter(x => x === k).length;
      const outros = mg.cartas.filter(x => x !== k && baseCid(x) === baseCid(k)).length;
      const tem = copiasParaDeck(prog, k);
      if (mg.cartas.length >= DECK_SIZE) mg.msg = T.deckCheio;
      else if (tem === 0) mg.msg = T.semCopias(0);
      else if (n + outros >= maxCopias(k)) mg.msg = T.limiteCopias(maxCopias(k), rarMinusc(card(k).r));
      else if (n >= tem) mg.msg = T.semCopiasNivel(tem, nivelDe(k));
      else { mg.cartas.push(k); mg.msg = ''; }
      keepScroll(); return true;
    }
    case 'mmenos': {
      const k = mg.info, i = k ? mg.cartas.lastIndexOf(k) : -1;
      if (i >= 0) mg.cartas.splice(i, 1);
      mg.msg = '';
      keepScroll(); return true;
    }
    case 'mcompletar': {
      const x = mg.signos[0], y = mg.signos[1] ?? x;
      mg.cartas = completarDeck(prog, x, y, mg.cartas, new Rng(randomSeed()));
      mg.msg = '';
      keepScroll(); return true;
    }
    case 'mlimpar': mg.cartas = []; mg.msg = ''; keepScroll(); return true;
    case 'msalvar': {
      if (mg.cartas.length !== DECK_SIZE) return true;
      const nome = mg.nome.trim().slice(0, 22);
      meus.decks[mg.espaco] = { signos: [mg.signos[0], mg.signos[1] ?? mg.signos[0]], cartas: [...mg.cartas], ...(nome ? { nome } : {}) };
      if (meus.ativo < 0) meus.ativo = mg.espaco;
      const ok = salvarDecks(meus);
      mg.passo = 0;
      render();
      aviso(ok ? T.deckSalvo : T.deckNaoSalvo);
      return true;
    }
    default: return false;
  }
  render();
  return true;
}

/** Redesenha a montagem sem perder a rolagem da lista de cartas. */
/** O deck em uso, se der para jogar com ele; senão abre a Montagem com o aviso e devolve null. */
function deckPronto(): DeckMontado | null {
  let d = deckAtivo(meus);
  if (!d && prog.teste) {
    const rng = new Rng(randomSeed());
    const sg = doisSignos(rng, ORDER);
    d = { signos: sg, cartas: deckAleatorio(rng, sg[0], sg[1]) };
  }
  // sem deck, ou com cartas que o jogador não tem (fundiu, ou deck antigo): vai ajustar na Montagem
  const falta = d ? faltando(prog, d.cartas) : [];
  const incompleto = !!d && d.cartas.length < DECK_SIZE;
  if (!d || falta.length || incompleto) {
    const msg = falta.length ? T.faltamCartas(falta.length) : d && incompleto ? T.deckIncompleto(DECK_SIZE - d.cartas.length) : '';
    abrirMontagem(d && meus.decks[meus.ativo] === d ? meus.ativo : undefined, msg);
    if (msg) aviso(msg);
    return null;
  }
  return d;
}

function abrirCampanha(): void {
  dialogo = null;
  tela = 'campanha';
  // volta no último mundo e fase que o jogador deixou aberto (se ainda estiverem liberados)
  const ult = lerTelaCampanha();
  if (ult && MUNDOS.includes(ult.signo as Signo) && mundoLiberado(prog, ult.signo as Signo)) {
    telaCamp = { signo: ult.signo as Signo, fase: 1 };
    ultimaFaseLivre();
  } else {
    telaCamp = { signo: mundoAtual(prog), fase: 1 };
    ultimaFaseLivre();
  }
  render();
}

/** No mapa, já deixa escolhida a próxima fase a jogar do mundo. */
function ultimaFaseLivre(): void {
  // a primeira fase liberada que ainda não foi vencida; mundo todo vencido: a última liberada
  let n = 1;
  for (let i = 1; i <= FASES; i++) if (faseLiberada(prog, telaCamp.signo, i)) n = i;
  for (let i = 1; i <= FASES; i++) if (faseLiberada(prog, telaCamp.signo, i) && !estrelas(prog, telaCamp.signo, i)) { n = i; break; }
  telaCamp.fase = n;
}

/** Compartilha o link do jogo (WhatsApp etc.); sem compartilhamento no aparelho, copia o link. Conta a missão. */
async function compartilhar(): Promise<void> {
  // no app o endereço da página é "localhost": o link é sempre o da Play Store (com o código de convite, se tiver)
  const cod = conviteAtual()?.codigo;
  const url = linkConvite(cod);
  const texto = cod ? T.cvMensagem(cod, url) : `${T.compartilharTexto} ${url}`;
  let ok = false;
  if (navigator.share) {
    try { await navigator.share({ title: T.compartilharTitulo, text: texto }); ok = true; } catch { /* cancelou */ }
  } else {
    // sem o compartilhamento do aparelho (computador): abre o WhatsApp com a mensagem pronta
    ok = !!window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
    if (!ok) {
      try { await navigator.clipboard.writeText(texto); ok = true; aviso(T.linkCopiado); } catch { /* sem permissão */ }
    }
  }
  if (!ok) return;
  emDia();
  mudarProgresso(registrar(prog, { compartilhar: 1 }));
  render();
}

/** Abre Meus Decks; com `editar`, já abre esse deck para mexer nas cartas (e mostra `msg`). */
function abrirMontagem(editar?: number, msg = ''): void {
  dialogo = null;
  tela = 'montar';
  montagem = { passo: 0, espaco: 0, signos: [], cartas: [], info: null, msg: '', apagar: null, nome: '' };
  const d = editar !== undefined ? meus.decks[editar] : null;
  if (d && editar !== undefined) montagem = { ...montagem, passo: 2, espaco: editar, signos: [...d.signos], cartas: [...d.cartas], nome: d.nome ?? '', msg };
  render();
}

function keepScroll(): void {
  const lista = () => document.querySelector('.m-corpo .ggrid') ?? document.querySelector('.ov.montar');
  const top = lista()?.scrollTop ?? 0;
  render();
  const sc = lista();
  if (sc) sc.scrollTop = top;
}

/* ---------- Ranqueada ---------- */

/** Busca de adversário em andamento (rival = já encontrado, mostrando o nome antes do VS). */
let busca: { rival: Rival | null; inicio: number } | null = null;
let relogioBusca = 0;
/** Prêmio do fim da temporada, aberto por cima do ranking até tocar em OK. */
let premioRank: string | null = null;

/** Comemorações de exclusivos esperando a vez (aparecem depois de outra tela de prêmio). */
const exclusivosNaFila: string[] = [];
/** Dá os exclusivos de uma conquista (uma vez) e mostra a comemoração (só se a arte já estiver no jogo). */
function ganhouExclusivo(motivo: 'seq7' | 'convite3'): void {
  const r = ganharExclusivo(prog, motivo);
  if (!r.novos.length) return;
  mudarProgresso(r.p);
  for (const i of r.novos) {
    if (!temArteExclusiva(i)) continue;
    const html = exclusivoGanhoHtml(i);
    if (revela) exclusivosNaFila.push(html); else revela = html;
  }
  tocar('vitoria');
  if (!M) render();
}

/* ---------- convite de amigos ---------- */
let amigosMsg = '';
let amigosCodigo = '';
function dadosAmigos(): DadosAmigos {
  const e = estadoConvite();
  return { estado: !logado() ? 'conta' : e === 'ok' ? 'ok' : e === 'erro' ? 'erro' : 'carregando', meu: conviteAtual(), msg: amigosMsg, codigo: amigosCodigo };
}
function abrirAmigos(): void {
  if (!logado()) return;
  void carregarConvite().then(m => {
    if (m && m.confirmados >= 3) ganhouExclusivo('convite3');
    if (dialogo === 'missoes' && telaMissoes.aba === 'amigos') render();
  });
}
/** Convidado: depois das partidas combinadas, confirma no servidor e ganha o prêmio de convidado. */
async function confirmarSeConvidado(): Promise<void> {
  if (!logado() || !conviteProntoParaConfirmar(prog)) return;
  if (!(await confirmarConvite())) return;
  const r = darPremio({ ...prog, convite: { ...prog.convite, ganhou: true } }, PREMIO_CONVIDADO, new Rng(randomSeed()));
  marco('convite_confirmado');
  mudarProgresso(r.p);
  if (!M) { revela = revelarHtml(T.cvAmigoPremio, r.cartas, r.novas, `+${PREMIO_CONVIDADO.poeira} ✨ · +${PREMIO_CONVIDADO.gemas} 💎`); render(); }
}
/** Quem convidou: prêmios por amigo confirmado (servidor) e metas de 1, 3, 5 e 10 amigos. */
async function pegarPremiosConvite(): Promise<void> {
  const n = await pegarConvites();
  const meu = await carregarConvite();
  if (meu && meu.confirmados >= 3) ganhouExclusivo('convite3');
  let p = prog;
  const partes: string[] = [];
  if (n > 0) {
    const pr = premioPadrinho(n);
    p = darPremio(p, pr, new Rng(randomSeed())).p;
    partes.push(T.cvRecebeu(n), `+${pr.poeira} ✨ · +${pr.gemas} 💎`);
  }
  let cartas: string[] = [], novas: string[] = [];
  if (meu) {
    const r = pegarMetas(p, meu.confirmados, new Rng(randomSeed()), prog.inicial ?? undefined);
    if (r.premio.poeira || r.premio.gemas || r.cartas.length) {
      p = r.p; cartas = r.cartas; novas = r.novas;
      partes.push(T.cvMetaPronta, [r.premio.poeira ? `+${r.premio.poeira} ✨` : '', r.premio.gemas ? `+${r.premio.gemas} 💎` : ''].filter(Boolean).join(' · '));
    }
  }
  if (p === prog) { aviso(T.cvNadaPegar); return; }
  mudarProgresso(p); tocar('vitoria'); amigosMsg = '';
  if (cartas.length) revela = revelarHtml(T.cvMetaPronta, cartas, novas, partes.filter(x => x !== T.cvMetaPronta).join(' · '));
  else aviso(partes.join(' · '));
  render();
}
/** Conquista com imagem (subiu de liga, tirou lendária): cartão desenhado + código de convite. */
async function compartilharConquista(arte: string, titulo: string): Promise<void> {
  const cod = conviteAtual()?.codigo ?? '';
  try {
    const png = await desenharConquista({ arte, titulo, sub: cod ? T.shareSub(cod) : T.shareSubSem, rodape: T.shareRodape });
    const texto = cod ? T.cvMensagem(cod, linkConvite(cod)) : `${T.compartilharTexto} ${linkConvite()}`;
    if (await compartilharImagem(png, titulo, texto)) marco('compartilhou', true);
  } catch { /* sem canvas: nada */ }
}
/** Código de convite que veio com a instalação: usa sozinho quando o jogador tem conta. */
async function tentarConvitePendente(): Promise<void> {
  const cod = convitePendente();
  if (!cod) return;
  if (prog.convite.usou) { limparConvitePendente(); return; }
  if (!logado()) { amigosCodigo = cod; return; }
  const r = await usarCodigo(cod);
  if (r === 'ok') {
    mudarProgresso({ ...prog, convite: { ...prog.convite, usou: true } });
    marco('convite_usado');
    aviso(T.cvAuto);
  }
  if (r !== 'erro' && r !== 'conta') limparConvitePendente();
}
/** Compartilha o código com o link da Play Store. */
async function convidarAmigos(): Promise<void> {
  const cod = conviteAtual()?.codigo;
  if (!cod) return;
  const texto = T.cvMensagem(cod, linkConvite(cod));
  if (navigator.share) { try { await navigator.share({ title: T.compartilharTitulo, text: texto }); } catch { /* cancelou */ } return; }
  if (!window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener')) {
    try { await navigator.clipboard.writeText(texto); aviso(T.linkCopiado); } catch { /* sem permissão */ }
  }
}

/** Reagenda o lembrete diário (se ligado): o próximo aviso diz o dia do calendário que está esperando. */
function atualizarLembrete(): void {
  const dia = hoje(), coletou = !loginDisponivel(prog, dia);
  const prox = (coletou ? prog.login.passo % CALENDARIO.length : passoLogin(prog, dia)) + 1;
  // se o primeiro aviso passar sem resgate, a sequência zera: os seguintes já falam do Dia 1
  void agendarLembretes(coletou, n => ({ titulo: T.notifTitulo, corpo: T.notifCorpo(n === 0 ? prox : 1) }))
    .then(() => agendarExtras({
      fimTemporada: situacaoRanking().temporada.fim,
      temporada: { titulo: T.notifTempTit, corpo: T.notifTempCorpo },
      semana: { titulo: T.notifSemTit, corpo: T.notifSemCorpo },
      volta: { titulo: T.notifVoltaTit, corpo: T.notifVoltaCorpo },
    }));
}
/** Janela "Recompensas da temporada" aberta na tela da Ranqueada. */
let recompRank = false;

function acessoRanking(): AcessoRanking {
  if (emPortal() || !nuvemAtiva()) return 'indisponivel';
  return logado() ? 'sim' : 'conta';
}

const signoDoJogador = (): Signo => prog.inicial ?? deckAtivo(meus)?.signos[0] ?? 'aries';

/** Abre o ranking e lê a nuvem; na virada de temporada entrega o prêmio. */
function abrirRanking(): void {
  recompRank = false;
  dialogo = 'ranking';
  render();
  if (acessoRanking() === 'indisponivel') return;
  void carregarRanking(perfil.nome, signoDoJogador(), prog.visual.avatar).then(premio => {
    if (premio) {
      mudarProgresso({ ...prog, poeira: prog.poeira + premio.poeira, gemas: prog.gemas + premio.gemas });
      premioRank = premioTemporadaHtml(premio);
      tocar('vitoria');
    }
    if (!M && dialogo === 'ranking') render();
  });
}

/** "Procurando adversário..." por alguns segundos, mostra quem foi encontrado e vai para o VS. */
/** Começa a procurar adversário. Devolve false se não deu para começar (sem conta, sem deck...). */
function buscarRival(): boolean {
  const meu = situacaoRanking().meu;
  if (busca || !meu || acessoRanking() !== 'sim') return false;
  const d = deckPronto();
  if (!d) return false;
  busca = { rival: null, inicio: Date.now() };
  tocar('clique');
  render();
  // tempo decorrido de verdade (só o número muda; a animação não recomeça)
  window.clearInterval(relogioBusca);
  relogioBusca = window.setInterval(() => {
    const el = app().querySelector('.rk-tempo b');
    if (!busca || busca.rival) { window.clearInterval(relogioBusca); return; }
    if (el) el.textContent = tempoBusca(Date.now() - busca.inicio);
  }, 1000);
  const espera = 1200 + Math.floor(Math.random() * 1600);
  window.setTimeout(() => {
    if (!busca) return;
    // achou: vai direto para a tela de VS (sem a etapa "Adversário encontrado")
    const rival = sortearRival(new Rng(randomSeed()), situacaoRanking().temporada, Date.now(), meu.pontos, nivelMedioDeck(d.cartas));
    busca = null;
    window.clearInterval(relogioBusca);
    if (M) return;
    tocar('rodada');
    dialogo = null;
    void tryLandscape();
    mostrarDesafio({ modo: 'ranqueada', deck: d, rival }, true);
  }, espera);
  return true;
}

/* ---------- emoticons da arena ---------- */
const EMO_MS = 2600, EMO_ESPERA = 2500;
/** HTML do balão de um emoticon: o emoji grande e o nome. */
function balaoEmote(id: string | undefined): string | undefined {
  const i = id ? itemVisual(id) : undefined;
  return i ? `${emoteHtml(i, 'grande', true)}<small>${nomeVisual(i)}</small>` : undefined;
}
/** Mostra o emoticon de um lado por um tempo (e o rival às vezes responde). */
function mandarEmote(m: Match, lado: 'p' | 'e', id: string): void {
  if (lado === 'p') { m.emoP = id; m.emoQuando = Date.now(); m.chat = false; } else m.emoE = id;
  tocar('selecionar');
  render();
  setTimeout(() => { if (M !== m) return; if (lado === 'p' && m.emoP === id) m.emoP = undefined; if (lado === 'e' && m.emoE === id) m.emoE = undefined; render(); }, EMO_MS);
  // o rival (bot) responde de vez em quando, com um dos básicos que combina
  if (lado === 'p' && Math.random() < 0.45) {
    const resposta: Record<string, string[]> = { 'em-ola': ['em-ola'], 'em-boa': ['em-haha', 'em-boa'], 'em-haha': ['em-grr', 'em-haha'], 'em-uau': ['em-haha', 'em-boa'], 'em-grr': ['em-haha', 'em-grr'], 'em-gg': ['em-gg'] };
    const op = resposta[id] ?? EMOTES_BASICOS;
    setTimeout(() => { if (M === m && m.g.phase !== 'over') mandarEmote(m, 'e', op[Math.floor(Math.random() * op.length)]); }, 1100 + Math.random() * 900);
  }
}

function emBreve(): void { aviso(`${ic('cadeado')} ${T.emBreveAviso}`); }

/** Já sabemos que há versão nova (a faixa aparece fora da partida, para não cobrir a arena). */
let temAtualizacao = false;

/** Confere se há versão nova: ao abrir o jogo e sempre que ele volta do segundo plano. */
function conferirAtualizacao(): void {
  void temVersaoNova().then(nova => { if (nova) { temAtualizacao = true; if (!M) mostrarAtualizacao(); } });
}

/** Faixa "Nova versão disponível" (app Android). Fica fora do #app para não sumir quando a tela é redesenhada. */
function mostrarAtualizacao(): void {
  if (document.querySelector('body > .atualizar')) return;
  const el = document.createElement('div');
  el.className = 'atualizar';
  el.innerHTML = `<span>🆕 ${T.novaVersao}</span><button class="btn go" type="button">${T.atualizar}</button><button class="at-fecha" type="button" aria-label="${T.fechar}">✕</button>`;
  el.querySelector('.btn')!.addEventListener('click', () => { void baixarAtualizacao(); });
  el.querySelector('.at-fecha')!.addEventListener('click', () => { el.remove(); temAtualizacao = false; });
  document.body.appendChild(el);
}

/** Aviso que aparece no meio da tela e some sozinho. */
function aviso(txt: string): void {
  app().querySelector('.hub-aviso')?.remove();
  const tmp = document.createElement('div');
  tmp.innerHTML = avisoHtml(txt);
  const el = tmp.firstElementChild as HTMLElement;
  app().appendChild(el);
  setTimeout(() => el.remove(), 1900);
}

/** Faixa grande "Rodada N" atravessando a tela no começo de cada rodada. */
function faixaRodada(n: number): void {
  const f = document.createElement('div');
  f.className = 'faixa-rodada';
  f.setAttribute(EFEMERO, '');
  // roda do zodíaco dourada girando, estrelas em volta e o número da rodada no meio
  f.innerHTML = '<i class="fr-roda"></i><i class="fr-brilho"></i>'
    + Array.from({ length: 10 }, (_, k) => `<b class="fr-estrela" style="--a:${k * 36}deg;--d:${(k % 3) * 80}ms"></b>`).join('')
    + `<span class="fr-txt"><small>${T.rodada}</small>${n}</span>`;
  app().appendChild(f);
  setTimeout(() => f.remove(), 1900);
}

/* ---------- toques ---------- */

function onClick(ev: Event): void {
  const t = (ev.target as HTMLElement).closest<HTMLElement>('[data-act]');
  if (!t) return;
  const a = t.dataset.act;
  desbloquear();
  if (a === 'som') { somAberto = !somAberto; tocar('clique'); render(); return; }
  if (a === 'som-musica' || a === 'som-efeitos') { alternarSom(a === 'som-musica' ? 'musica' : 'efeitos'); tocar('clique'); render(); return; }
  if (a === 'idioma-inicial' && ehIdioma(t.dataset.l)) { trocarIdioma(t.dataset.l); render(); return; }
  if (a === 'rv-ok') { revela = exclusivosNaFila.shift() ?? null; render(); return; }
  if (a === 'rv-pular') { t.closest('.revela')?.classList.add('pulou'); t.remove(); if (revela) revela = semAbertura(revela); return; }
  // carta ganha: toque abre ela inteira por cima; outro toque fecha
  if (a === 'rv-zoom' && t.dataset.k) {
    app().querySelector('.rv-zoom-ov')?.remove();
    app().insertAdjacentHTML('beforeend', `<div class="rv-zoom-ov" data-act="rv-zoom-fecha" role="dialog">${zoomHtml({ cid: t.dataset.k, lado: 'p' })}</div>`);
    ajustarZooms(app());
    // cabe na tela inteira (com uma folga), maior que na arena
    const ov = app().querySelector<HTMLElement>('.rv-zoom-ov'), z = ov?.querySelector<HTMLElement>('.zoom');
    if (ov && z) {
      z.style.removeProperty('zoom');
      const k = Math.min((ov.clientHeight * 0.9) / z.offsetHeight, (ov.clientWidth * 0.9) / z.offsetWidth, 1.6);
      z.style.setProperty('zoom', String(Math.max(0.4, Math.floor(k * 1000) / 1000)));
    }
    tocar('clique');
    return;
  }
  if (a === 'rv-zoom-fecha') { app().querySelector('.rv-zoom-ov')?.remove(); return; }
  if (a === 'tut-ok') { tutorialEntendi(); tocar('clique'); render(); return; }
  if (a === 'tut-pular') { tutorialPular(); tocar('clique'); render(); return; }
  if (a === 'rever-tut') { reverTutorial(); dialogo = null; render(); aviso(T.tutorialVolta); return; }
  if (a === 'undo' || a === 'desprep') tocar('voltar');
  else if (a !== 'hand' && a !== 'cell' && a !== 'punch' && a !== 'recharge') tocar('clique');
  if (a === 'rot') { toggleRot(); return; }
  if (a === 'info') { infoAberta = !infoAberta; render(); return; }
  if (a === 'gal') { gal = t.dataset.r as Signo; galSel = null; render(); return; }
  if (a === 'gcard') { galSel = t.dataset.k!; keepScroll(); return; }
  if (a === 'galback') { gal = null; tela = 'conhecer'; render(); return; }
  if (a === 'pick') {
    // retorno imediato: o cartão escolhido brilha e aparece qual deck vai ser usado; a partida começa logo depois
    if (app().querySelector('.sign2.escolhido')) return;
    const sg = t.dataset.r as Signo;
    t.classList.add('escolhido');
    app().querySelector('.signs2')?.classList.add('com-escolha');
    tocar('selecionar');
    aviso(T.deckEscolhido(RACES[sg].n));
    void tryLandscape();
    window.setTimeout(() => { if (!M) startMatch({ modo: 'signo', sign: sg }); }, 700);
    return;
  }
  if (a === 'anuncio-premio' && M && !M.anuncio) {
    const m = M;
    m.anuncio = true; render();
    void anuncioRecompensa().then(ok => {
      if (ok) { anunciosVistos++; mudarProgresso({ ...prog, poeira: prog.poeira + POEIRA_ANUNCIO }); aviso(T.anuncioGanhou(POEIRA_ANUNCIO)); }
      else { semAnuncio = true; aviso(T.anuncioFalhou); }
      if (M === m) render();
    });
    return;
  }
  if ((a === 'again' || a === 'menu' || a === 'mapa' || a === 'proxfase' || a === 'proxmundo') && M?.fim) intervalo();
  // vai direto para a busca (sem mostrar a tabela do ranking no meio)
  if (a === 'rk-de-novo' && M?.fim) { intervalo(); M = null; dialogo = 'ranking'; tela = 'hub'; if (!buscarRival()) render(); return; }
  if (a === 'compartilhar-liga' && M?.subiuLiga) {
    const id = M.subiuLiga;
    void compartilharConquista(ligaUrl(id), T.shareLigaTit(T.rank.ligas[id]));
    return;
  }
  if (a === 'rk-ver' && M?.fim) { intervalo(); M = null; tela = 'hub'; abrirRanking(); return; }
  if (a === 'again' && M && ultimo) { revela = M.revelaDepois ?? null; startMatch(ultimo); render(); return; }
  if ((a === 'mapa' || a === 'proxfase' || a === 'proxmundo') && M && ultimo?.modo === 'campanha') {
    const u = ultimo;
    revela = M.revelaDepois ?? null;
    M = null;
    tela = 'campanha';
    telaCamp = { signo: a === 'proxmundo' ? t.dataset.r as Signo : u.signo, fase: u.fase };
    if (a !== 'proxfase') ultimaFaseLivre();
    if (a === 'proxfase' && u.fase < FASES) {
      const d = deckPronto();
      telaCamp.fase = u.fase + 1;
      if (d) { mostrarDesafio({ modo: 'campanha', deck: d, signo: u.signo, fase: u.fase + 1 }); return; }
    }
    render();
    return;
  }
  if (a === 'desafio-ir') { entrarDesafio(); return; }
  if (a === 'menu') { revela = M?.revelaDepois ?? revela; M = null; tela = 'hub'; dialogo = null; render(); return; }
  if (!M && menuClick(a, t)) return;
  // dá para desistir também durante a animação da Batalha
  if (a === 'chat' && M && M.g.phase !== 'over') { M.chat = !M.chat; render(); return; }
  if (a === 'emote' && M && t.dataset.id && prog.visual.emotes.includes(t.dataset.id)) {
    // um de cada vez: espera o anterior sumir (ninguém consegue encher a tela de balões)
    if (M.emoQuando && Date.now() - M.emoQuando < EMO_ESPERA) { M.chat = false; render(); return; }
    mandarEmote(M, 'p', t.dataset.id);
    return;
  }
  if (a === 'desistir' && M && M.g.phase === 'plan' && M.fim === undefined) { M.confirma = true; M.sel = null; M.inspect = null; render(); return; }
  if (a === 'desistir-nao' && M) { M.confirma = false; render(); return; }
  if (a === 'desistir-sim' && M && M.confirma) {
    M.confirma = false;
    // no meio da Batalha: a animação para na hora
    if (M.busy) { M.abortado = true; M.busy = false; M.active = M.striking = null; M.inspect = null; }
    // as jogadas ainda não confirmadas desta rodada (e a Batalha em andamento) não contam: desiste a partir do começo do planejamento
    const r = surrender(M.base, 'p');
    if (r.ok) { M.g = M.shown = r.state; M.msg = T.voceDesistiu; fimDeJogo(M); }
    return;
  }

  const m = M;
  // durante a Batalha: tocar numa criatura abre os detalhes dela (sem redesenhar a arena, a animação segue)
  if (m && m.busy && a === 'cell') {
    const side = t.dataset.side as Side, l = Number(t.dataset.l), d = Number(t.dataset.d);
    const mesma = m.inspect && m.inspect.side === side && m.inspect.l === l && m.inspect.d === d;
    m.inspect = mesma ? null : { side, l, d };
    atualizarZoom(m);
    return;
  }
  if (!m || m.busy || m.g.phase !== 'plan') return;
  const P = m.g.p;
  if (a !== 'cell') m.inspect = null;

  if (a === 'hand') {
    const i = Number(t.dataset.i);
    // magia sem escolha de casa (curar, comprar, dano no herói): já fica preparada, sem tocar no campo
    const auto = alvoAutomatico(P.hand[i].cid);
    if (auto && costOf(P, P.hand[i].cid) <= P.mana) {
      const c = card(P.hand[i].cid);
      act({ t: 'spell', hand: i, tg: auto }, T.magiaPreparada(c.name) + ' ' + T.tocarParaVoltar);
      return;
    }
    m.sel = m.sel === i ? null : i;
    tocar('selecionar');
    if (m.sel !== null) {
      const c = card(P.hand[i].cid);
      m.msg = costOf(P, P.hand[i].cid) > P.mana ? T.manaInsuficienteQueimar(c.name) : `${c.name}: ${cardText(c)} ${hintFor(P.hand[i].cid)}`;
    } else m.msg = T.suaVez;
    render();
    return;
  }

  if (a === 'cell') {
    const side = t.dataset.side as Side, l = Number(t.dataset.l), d = Number(t.dataset.d);
    // criatura invocada nesta rodada: tocar nela devolve para a mão (para trocar de casa ou de criatura)
    const selUnit = m.sel === null || card(m.g.p.hand[m.sel].cid).type === 'unit';
    const k = side === 'p' && selUnit ? m.plan.findIndex(x => x.a.t === 'summon' && x.a.l === l && x.a.d === d) : -1;
    if (k >= 0) {
      const selBi = m.sel === null ? null : livres(m)[m.sel];
      const nome = name(m.g.p.board[l][d]!.cid);
      const i = desfazer(m, k);
      if (selBi === null) {
        m.sel = i;
        m.msg = T.voltouMao(nome);
        render();
        return;
      }
      m.sel = livres(m).indexOf(selBi); // troca: a carta escolhida entra no lugar
    }
    if (m.sel === null) {
      const u = m.g[side].board[l][d];
      const mesma = m.inspect && m.inspect.side === side && m.inspect.l === l && m.inspect.d === d;
      if (u && !(side === 'e' && u.hidden) && !mesma) {
        const c = card(u.cid);
        m.inspect = { side, l, d };
        m.msg = `${c.name} (${effAtk(m.g[side].board, l, u)}/${u.hp}). ${cardText(c)}`;
      } else m.inspect = null;
      render();
      return;
    }
    const h = m.g.p.hand[m.sel];
    const c = card(h.cid);
    if (costOf(m.g.p, h.cid) > m.g.p.mana) { m.msg = T.manaInsuficiente(c.name); render(); return; }
    const action: Action = c.type === 'unit'
      ? { t: 'summon', hand: m.sel, l, d }
      : { t: 'spell', hand: m.sel, tg: { side, l, d } };
    act(action, c.type === 'unit' ? T.invocou(T.voce, c.name) : T.magiaPreparada(c.name), hintFor(h.cid));
    return;
  }

  if (a === 'desprep') {
    const k = Number(t.dataset.k);
    const x = m.plan[k];
    if (!x) return;
    // volta para a mão já selecionada (como a criatura): dá para queimar ou tocar de novo para preparar
    m.sel = desfazer(m, k);
    m.msg = T.voltouMaoQueimar(name(m.base.p.hand[x.bi].cid));
    render();
    return;
  }

  if (a === 'recharge') {
    if (P.recharged) return;
    // nada selecionado e só uma magia preparada: queima ela (volta para a mão e é queimada)
    if (m.sel === null) {
      const prep = preparadasAtual(m);
      if (prep.length !== 1) return;
      m.sel = desfazer(m, prep[0].k);
    }
    const c = card(m.g.p.hand[m.sel].cid);
    act({ t: 'burn', hand: m.sel }, T.queimada(c.name));
    return;
  }

  if (a === 'undo') {
    if (!m.plan.length) return;
    const x = m.plan[m.plan.length - 1];
    desfazer(m, m.plan.length - 1);
    m.sel = null;
    m.msg = T.desfeito(name(m.base.p.hand[x.bi].cid));
    render();
    return;
  }

  if (a === 'punch') { m.paradas = 0; pararRelogio(m); void battle(); }
}

/** Magias sem escolha de casa (curar/comprar/dano no herói): o alvo é fixo, então ela é preparada direto da mão. */
function alvoAutomatico(cid: string): Target | null {
  const c = card(cid);
  if (c.type !== 'spell') return null;
  if (c.sp === 'heal' || c.sp === 'draw') return { side: 'p', l: 0, d: 0 };
  if (c.sp === 'face') return { side: 'e', l: 0, d: 0 };
  return null;
}

function hintFor(cid: string): string {
  const c = card(cid);
  if (c.type === 'unit') return T.hint.unit;
  switch (c.sp) {
    case 'dmg': case 'poison': return T.hint.inimiga;
    case 'buff': case 'shield': return T.hint.sua;
    case 'lane': return T.hint.lane;
    default: return T.hint.propria;
  }
}

export function startApp(): void {
  // jogador comum nunca fica com o Modo teste ligado
  if (!dev && prog.teste) mudarProgresso({ ...prog, teste: false });
  anotar('abriu');
  aplicarTabuleiro(prog.visual.tabuleiro);
  // compras de Gemas (Play Store): entrega as que ficaram pela metade e deixa a Loja pronta
  void iniciarPagamentos(gemas => {
    mudarProgresso({ ...prog, gemas: prog.gemas + gemas });
    tocar('vitoria');
    telaVisual = { ...telaVisual, comprando: false, msg: T.vis.recebeu(gemas) };
    if (!M) render();
  }).then(() => { if (!M && dialogo === 'visual') render(); });
  conferirAtualizacao();
  void import('@capacitor/app').then(({ App }) => App.addListener('resume', conferirAtualizacao)).catch(() => undefined);
  void iniciarAnuncios(pausarSom, () => { prog = lerProgresso(); meus = lerDecks(); perfil = lerPerfil(); if (!M) render(); }).then(() => { avisarCarregou(); if (temAnuncios() && M?.fim) render(); });
  // primeiro acesso do dia: já abre as missões com o prêmio do calendário
  emDia();
  if (prog.inicial && loginDisponivel(prog, hoje())) dialogo = 'missoes';
  atualizarLembrete();
  // convite que veio com a instalação (link da Play Store): guarda e usa quando tiver conta
  void lerConviteDaInstalacao().then(c => { if (c) { amigosCodigo = c; void tentarConvitePendente(); } });
  app().addEventListener('click', onClick);
  // conta na nuvem: atualiza a janela de Configurações; ao entrar, relê o que veio da nuvem
  void iniciarNuvem(() => { if (!M && (dialogo === 'config' || (!logado() && !convidado) || app().querySelector('.entrar'))) render(); }, () => {
    prog = lerProgresso(); meus = lerDecks(); perfil = lerPerfil(); avisoCfg = T.cfgEntrou;
    marco('entrou_conta');
    void tentarConvitePendente();
    if (!M) render();
  });
  // relógio das missões: atualiza o "Atualizam em" e, se virar o dia com a janela aberta, mostra as missões novas
  let diaVisto = hoje();
  window.setInterval(() => {
    if (M || dialogo !== 'missoes') { diaVisto = hoje(); return; }
    if (hoje() !== diaVisto) { diaVisto = hoje(); render(); return; }
    // só na aba Diárias (nas outras, o mesmo lugar mostra outra coisa)
    app().querySelectorAll('.aba-dia .ms3-cab .ms-tempo b, .aba-seq .ms-relogio').forEach(el => { el.textContent = tempoAteMeiaNoite(new Date()); });
  }, 20_000);
  // nome do deck: guarda enquanto digita, sem redesenhar (o teclado não fecha)
  app().addEventListener('input', e => {
    const t = e.target as HTMLInputElement;
    if (t.id === 'm-nome' && montagem) montagem.nome = t.value;
    if (t.id === 'cfg-nome' && nomeRascunho !== null) nomeRascunho = t.value;
    // busca da coleção: filtra enquanto digita, sem fechar o teclado
    if (t.id === 'c-busca' && tela === 'colecao') {
      telaColecao = { ...telaColecao, busca: t.value, sel: null, msg: '', menu: undefined };
      window.clearTimeout(buscaTimer);
      buscaTimer = window.setTimeout(() => {
        if (tela !== 'colecao') return;
        const ini = t.selectionStart ?? t.value.length;
        render();
        const novo = app().querySelector<HTMLInputElement>('#c-busca');
        if (novo) { novo.focus(); try { novo.setSelectionRange(ini, ini); } catch { /* tipo search */ } }
      }, 180);
    }
  });
  // atalhos de teclado (computador): Espaço = Batalha!, 1-8 = carta da mão, Q = queimar, Z = desfazer, Esc = fechar
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).matches('input, textarea')) return;
    const clicar = (sel: string): boolean => {
      const el = app().querySelector<HTMLElement>(sel);
      if (!el || (el as HTMLButtonElement).disabled) return false;
      el.click(); return true;
    };
    let feito = false;
    if (e.key === 'Escape') {
      feito = clicar('.rv-zoom-ov') || clicar('[data-act=desistir-nao]') || clicar('[data-act=cfundir-nao]') || clicar('[data-act=pcancela]')
        || clicar('[data-act=pfecha]') || clicar('[data-act=cfechar]') || clicar('.som-painel [data-act=som]') || clicar('[data-act=fechar]')
        || clicar('[data-act=rv-ok]') || clicar('.m-fecha') || clicar('[data-act=galback]') || (!M && tela !== 'hub' && clicar('[data-act=hub]'));
    } else if (M && !app().querySelector('.ov')) {
      if (e.key === ' ' || e.key === 'Enter') feito = clicar('[data-act=punch]');
      else if (e.key === 'q' || e.key === 'Q') feito = clicar('[data-act=recharge]');
      else if (e.key === 'z' || e.key === 'Z') feito = clicar('[data-act=undo]');
      else if (/^[1-8]$/.test(e.key)) feito = clicar(`.hand [data-act=hand][data-i="${Number(e.key) - 1}"]`);
    } else if (M?.fim === 'pronto' && (e.key === ' ' || e.key === 'Enter')) feito = clicar('.ov.fim .btn.go:not(.fim-anuncio)');
    if (feito) e.preventDefault();
  });
  app().addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement).matches('[role="button"]')) {
      e.preventDefault();
      (e.target as HTMLElement).click();
    }
  });
  render();
}

// a carta grande depende do tamanho da tela e da fonte carregada: reajusta quando mudam
window.addEventListener('resize', () => ajustarZooms(app()));
void document.fonts?.ready.then(() => ajustarZooms(app()));
