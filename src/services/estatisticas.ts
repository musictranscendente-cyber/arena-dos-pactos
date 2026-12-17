// Estatísticas anônimas do jogo (sem nome nem e-mail): só um código aleatório do aparelho.
// Anota quando o jogo é aberto e quando uma partida termina, numa tabela do Supabase ("eventos").
// Sem as chaves do Supabase, ou jogando no próprio computador (localhost), não anota nada.
const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const CHAVE = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const CHAVE_APARELHO = 'arena-dos-pactos:aparelho';

import { Capacitor } from '@capacitor/core';

// o app Android também roda em "localhost", mas é jogo de verdade: conta
const ligado = () => !!URL && !!CHAVE && typeof location !== 'undefined'
  && (Capacitor.isNativePlatform() || !/^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname));

function aparelho(): string {
  try {
    let id = localStorage.getItem(CHAVE_APARELHO);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(CHAVE_APARELHO, id); }
    return id;
  } catch { return 'sem-armazenamento'; }
}

/** De onde o jogo foi aberto: app instalado, navegador no celular ou no computador. */
function plataforma(): string {
  const app = matchMedia?.('(display-mode: fullscreen), (display-mode: standalone)').matches;
  const cel = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  return Capacitor.isNativePlatform() ? 'android' : app ? 'app' : cel ? 'celular' : 'computador';
}

export function anotar(tipo: 'abriu' | 'partida' | 'marco' | 'erro', dados: Record<string, unknown> = {}): void {
  if (!ligado()) return;
  try {
    void fetch(`${URL}/rest/v1/eventos`, {
      method: 'POST', keepalive: true,
      headers: { apikey: CHAVE!, Authorization: `Bearer ${CHAVE}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ aparelho: aparelho(), tipo, dados: { ...dados, plataforma: plataforma() } }),
    }).catch(() => { /* sem internet: deixa para lá */ });
  } catch { /* ignora */ }
}

/** Marcos do caminho do jogador (para ver onde as pessoas param): só a primeira vez de cada um neste aparelho. */
export type Marco = 'tutorial' | 'primeira_vitoria' | 'cinco_partidas' | 'convite_usado' | 'convite_confirmado' | 'avaliacao' | 'compartilhou' | 'volta' | 'lembrete' | 'entrou_conta';
export function marco(nome: Marco, repetir = false): void {
  const k = `arena-dos-pactos:marco-${nome}`;
  try { if (!repetir && localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch { /* sem armazenamento */ }
  anotar('marco', { nome });
}

/**
 * Aviso de erros: quando algo quebra no aparelho de alguém, anota a mensagem (sem dados pessoais) para
 * dar para corrigir. No máximo 5 por abertura do jogo e sem repetir a mesma mensagem.
 */
export function vigiarErros(): void {
  const vistos = new Set<string>();
  const enviar = (msg: string, onde = '', pilha = '') => {
    const m = (msg || 'erro').slice(0, 300);
    if (vistos.has(m) || vistos.size >= 5) return;
    // barulho de extensões de navegador e de vídeos/anúncios bloqueados não ajuda a corrigir nada
    if (/ResizeObserver loop|Script error\.?$|play\(\) request was interrupted|AbortError/i.test(m)) return;
    vistos.add(m);
    anotar('erro', { msg: m, onde: onde.slice(0, 200), pilha: pilha.slice(0, 900), build: __BUILD__, tela: `${innerWidth}x${innerHeight}` });
  };
  addEventListener('error', e => enviar(e.message, `${(e.filename || '').replace(/^.*\//, '')}:${e.lineno}:${e.colno}`, e.error?.stack ?? ''));
  addEventListener('unhandledrejection', e => {
    const r = e.reason as { message?: string; stack?: string } | string | undefined;
    enviar(typeof r === 'string' ? r : r?.message ?? String(r), 'promessa', typeof r === 'object' ? r?.stack ?? '' : '');
  });
}
