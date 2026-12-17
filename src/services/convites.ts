// Convite de amigos na nuvem (funções do Supabase em supabase/convites.sql).
// Sem conta ou sem internet: a aba Amigos explica que precisa entrar com a conta.
import { clienteNuvem, idConta } from './nuvem';

export interface MeuConvite { codigo: string; confirmados: number; pendentes: number; aPagar: number; usei: boolean; confirmei: boolean }
export type ResultadoUsar = 'ok' | 'invalido' | 'proprio' | 'ja' | 'antiga' | 'conta' | 'erro';

let cache: MeuConvite | null = null;
let estado: 'nada' | 'carregando' | 'ok' | 'erro' = 'nada';

export const conviteAtual = () => cache;
export const estadoConvite = () => estado;
export const conviteDisponivel = () => !!clienteNuvem() && !!idConta();

/** Lê o meu código e os números dos convites. */
export async function carregarConvite(): Promise<MeuConvite | null> {
  const sb = clienteNuvem();
  if (!sb || !idConta()) { estado = 'nada'; return null; }
  estado = 'carregando';
  try {
    const { data, error } = await sb.rpc('convite_meu');
    if (error || !data) throw error ?? new Error('sem dados');
    const d = data as Record<string, unknown>;
    cache = {
      codigo: String(d.codigo ?? ''), confirmados: Number(d.confirmados ?? 0), pendentes: Number(d.pendentes ?? 0),
      aPagar: Number(d.aPagar ?? 0), usei: d.usei === true, confirmei: d.confirmei === true,
    };
    estado = 'ok';
  } catch {
    estado = 'erro';
  }
  return cache;
}

/** O amigo novo digita o código de quem o convidou. */
export async function usarCodigo(codigo: string): Promise<ResultadoUsar> {
  const sb = clienteNuvem();
  if (!sb || !idConta()) return 'conta';
  const c = codigo.trim().toUpperCase();
  if (!/^[A-Z2-9]{6}$/.test(c)) return 'invalido';
  try {
    const { data, error } = await sb.rpc('convite_usar', { cod: c });
    if (error) return 'erro';
    return (['ok', 'invalido', 'proprio', 'ja', 'antiga', 'conta'].includes(String(data)) ? data : 'erro') as ResultadoUsar;
  } catch { return 'erro'; }
}

/** O amigo jogou as partidas: confirma no servidor. true = confirmou agora (dar o prêmio). */
export async function confirmarConvite(): Promise<boolean> {
  const sb = clienteNuvem();
  if (!sb || !idConta()) return false;
  try {
    const { data, error } = await sb.rpc('convite_confirmar');
    return !error && data === true;
  } catch { return false; }
}

/** Quem convidou pega os prêmios: devolve quantos amigos confirmados ainda não tinham sido pagos. */
export async function pegarConvites(): Promise<number> {
  const sb = clienteNuvem();
  if (!sb || !idConta()) return 0;
  try {
    const { data, error } = await sb.rpc('convite_pegar');
    return error ? 0 : Math.max(0, Number(data) || 0);
  } catch { return 0; }
}
