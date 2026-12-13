// Janela de Configurações (abre tocando no medalhão do perfil): conta/nuvem, nome, som, tela e ajuda.
import { EN, IDIOMA } from '../data/idioma';
import { T } from '../data/textos';
import { emailConta, listarBackups, logado, nuvemAtiva, situacaoNuvem } from '../services/nuvem';
import type { Perfil } from '../services/perfil';
import { giroLigado } from './orientacao';
import { emPortal } from '../services/anuncios';
import { prefsSom } from './som';

const esc = (t: string) => t.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);
/** Resumo de uma cópia: cartas e Poeira. */
function resumo(d: Record<string, unknown>): string {
  const p = d.progresso as { cartas?: Record<string, unknown>; poeira?: number } | undefined;
  return `${Object.keys(p?.cartas ?? {}).length} ${T.cartasMin} · ${p?.poeira ?? 0} ✨`;
}
/** Interruptor Ligado/Desligado. */
const chave = (on: boolean) => `<b class="cfg-chave${on ? ' on' : ''}" aria-hidden="true"><span>${on ? T.ligado : T.desligado}</span><i></i></b>`;

export type AbaConfig = 'geral' | 'conta' | 'perfil' | 'som' | 'tela' | 'idioma' | 'recuperar' | 'suporte';
const ABAS: readonly { id: AbaConfig; i: string }[] = [
  { id: 'geral', i: '⚙️' }, { id: 'conta', i: '👤' }, { id: 'perfil', i: '🛡️' }, { id: 'som', i: '🎵' },
  { id: 'tela', i: '📱' }, { id: 'idioma', i: '🌐' }, { id: 'recuperar', i: '☁️' }, { id: 'suporte', i: '🎧' },
];
const SITE = 'https://musictranscendente-cyber.github.io/arena-dos-pactos/';
const PLAY = 'https://play.google.com/store/apps/details?id=com.cosmiccitadel.game';

/** Estado da tela: aba aberta e qual ação importante está esperando confirmação. */
export interface TelaConfig { aba: AbaConfig; confirma: null | 'sair' | `restaurar-${number}` }

function bloco(id: string, icone: string, titulo: string, corpo: string, extra = ''): string {
  return `<section class="cfg-bloco cfg-${id}${extra}"><h4><span class="cfg-ic" aria-hidden="true">${icone}</span>${titulo}</h4>${corpo}</section>`;
}

function contaHtml(t: TelaConfig): string {
  if (!nuvemAtiva()) return `<p class="cfg-dica">${T.cfgNuvemOff}</p>`;
  const sit = situacaoNuvem();
  const sitHtml = T.cfgSituacao[sit] ? `<p class="cfg-sit s-${sit}">${T.cfgSituacao[sit]}</p>` : '';
  if (logado()) {
    const sair = t.confirma === 'sair'
      ? `<p class="cfg-conf">${T.cfgSairConfirma}</p><div class="cfg-bts"><button class="btn go" data-act="cfg-sair">${T.cfgSair}</button><button class="btn rc" data-act="cfg-cancelar">${T.vis.nao}</button></div>`
      : `<button class="btn rc cfg-largo" data-act="cfg-sair-pede">⎋ ${T.cfgSair}</button>`;
    return `<p class="cfg-conectado">${T.cfgConectado(`<b>${esc(emailConta() ?? '')}</b>`)}</p>${sitHtml}${sair}`;
  }
  return `<p class="cfg-dica">${T.cfgEntreTexto}</p>`
    + `<button class="btn go cfg-google cfg-largo" data-act="cfg-google">${T.cfgGoogle}</button>`
    + `<div class="cfg-email"><input id="cfg-email" type="email" inputmode="email" autocomplete="email" placeholder="${T.cfgEmailDica}">`
    + `<button class="btn rc" data-act="cfg-email">${T.cfgEmailBt}</button></div>${sitHtml}`;
}

function perfilHtml(perfil: Perfil): string {
  return `<label class="cfg-campo" for="cfg-nome"><small>${T.cfgNome}</small></label>`
    + `<div class="cfg-nome-linha"><input id="cfg-nome" type="text" maxlength="16" autocomplete="off" spellcheck="false" value="${esc(perfil.nome)}" placeholder="${T.invocador}">`
    + `<button class="cfg-lapis" data-act="cfg-editar-nome" aria-label="${T.cfgEditarNome}" title="${T.cfgEditarNome}">✏️</button></div>`
    + `<small class="cfg-dica">${T.cfgNomeDica}</small>`;
}

function somHtml(): string {
  const s = prefsSom();
  return `<button class="cfg-op" data-act="som-musica" aria-pressed="${s.musica}"><span>${T.somMusica}</span>${chave(s.musica)}</button>`
    + `<button class="cfg-op" data-act="som-efeitos" aria-pressed="${s.efeitos}"><span>${T.somEfeitos}</span>${chave(s.efeitos)}</button>`;
}

function telaHtml(): string {
  return `<button class="cfg-op" data-act="cfg-giro" aria-pressed="${giroLigado()}"><span>${T.cfgGiro}</span>${chave(giroLigado())}</button>`
    + `<small class="cfg-dica">${T.cfgGiroDica}</small>`;
}

function idiomaHtml(): string {
  return '<div class="cfg-idiomas">'
    + `<button class="cfg-op${IDIOMA === 'pt' ? ' on' : ''}" data-act="cfg-idioma" data-l="pt" aria-pressed="${IDIOMA === 'pt'}"><span>🇧🇷 Português (Brasil)</span>${IDIOMA === 'pt' ? '<b class="cfg-marca">✓</b>' : ''}</button>`
    + `<button class="cfg-op${IDIOMA === 'en' ? ' on' : ''}" data-act="cfg-idioma" data-l="en" aria-pressed="${IDIOMA === 'en'}"><span>🇺🇸 English</span>${IDIOMA === 'en' ? '<b class="cfg-marca">✓</b>' : ''}</button></div>`;
}

function recuperarHtml(t: TelaConfig): string {
  const copias = listarBackups();
  const nuvem = nuvemAtiva() && !emPortal()
    ? `<p class="cfg-dica">${logado() ? T.cfgRecNuvemLogado : T.cfgRecNuvemFora}</p>` : '';
  if (!copias.length) return nuvem + `<p class="cfg-dica">${T.cfgSemBackups}</p>`;
  return nuvem + `<p class="cfg-dica">${T.cfgBackupsDica}</p>` + copias.map((b, i) => {
    const quando = new Date(b.quando).toLocaleString(EN ? 'en-US' : 'pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    if (t.confirma === `restaurar-${i}`) {
      return `<div class="cfg-confirma"><p class="cfg-conf">${T.cfgRestaurarConfirma(quando)}</p><div class="cfg-bts">`
        + `<button class="btn go" data-act="cfg-restaurar" data-i="${i}">↺ ${T.cfgRecuperarBt}</button><button class="btn rc" data-act="cfg-cancelar">${T.vis.nao}</button></div></div>`;
    }
    return `<button class="cfg-op" data-act="cfg-restaurar-pede" data-i="${i}"><span>${quando} · ${resumo(b.dados)}</span><b class="cfg-chave sem">↺ ${T.cfgRecuperarBt}</b></button>`;
  }).join('');
}

function suporteHtml(): string {
  return '<div class="cfg-bts">'
    + `<button class="btn rc" data-act="regras">📖 ${T.comoJogar}</button><button class="btn rc" data-act="rever-tut">${T.reverTutorial}</button></div>`
    + `<p class="cfg-dica">${T.cfgSuporteTexto}</p>`
    + `<div class="cfg-bts"><a class="btn rc" href="${PLAY}" target="_blank" rel="noopener">✉️ ${T.cfgFaleConosco}</a>`
    + `<a class="btn rc" href="${SITE}privacidade.html" target="_blank" rel="noopener">🔒 ${T.cfgPrivacidade}</a></div>`
    + `<p class="cfg-dica cfg-versao" data-act="cfg-versao">${T.cfgVersao} ${__VERSAO__}</p>`;
}

/**
 * Configurações: categorias na lateral; "Geral" mostra tudo junto, as outras só a sua parte.
 * Todas as ações são as de antes (mesmos data-act); sair da conta e restaurar cópia pedem confirmação.
 */
export function configHtml(perfil: Perfil, aviso: string, t: TelaConfig = { aba: 'geral', confirma: null }): string {
  const semConta = emPortal();
  const abas = ABAS.filter(a => !(semConta && a.id === 'conta'));
  const partes: Record<Exclude<AbaConfig, 'geral'>, () => string> = {
    conta: () => bloco('conta', '👤', T.cfgConta, contaHtml(t)),
    perfil: () => bloco('perfil', '🛡️', T.cfgPerfil, perfilHtml(perfil)),
    som: () => bloco('som', '🔊', T.cfgSom, somHtml()),
    tela: () => bloco('tela', '📱', T.cfgTela, telaHtml()),
    idioma: () => bloco('idioma', '🌐', T.cfgIdioma, idiomaHtml()),
    recuperar: () => bloco('recuperar', '☁️', T.cfgRecuperar, recuperarHtml(t)),
    suporte: () => bloco('suporte', '🎧', T.cfgSuporte, suporteHtml()),
  };
  const ordem = (Object.keys(partes) as Exclude<AbaConfig, 'geral'>[]).filter(k => !(semConta && k === 'conta'));
  const conteudo = t.aba === 'geral' ? ordem.map(k => partes[k]()).join('') : partes[t.aba]();
  const nav = abas.map(a => `<button class="cfg-aba${a.id === t.aba ? ' on' : ''}" data-act="cfg-aba" data-a="${a.id}" aria-pressed="${a.id === t.aba}"><span aria-hidden="true">${a.i}</span><b>${T.cfgAbas[a.id]}</b></button>`).join('');
  return `<div class="ov config cfg-v2 cosmo-fundo"><div class="panel wide"><div class="gtop cfg-topo"><h2><span class="cfg-ic" aria-hidden="true">⚙️</span>${T.config}</h2><button class="m-fecha" data-act="fechar" aria-label="${T.fechar}">✕</button></div>`
    + `<div class="cfg-corpo"><nav class="cfg-nav" aria-label="${T.config}">${nav}</nav>`
    + `<div class="cfg-conteudo">${aviso ? `<p class="cfg-aviso" role="status">${aviso}</p>` : ''}<div class="cfg-grade${t.aba === 'geral' ? '' : ' uma'}">${conteudo}</div></div></div></div></div>`;
}
