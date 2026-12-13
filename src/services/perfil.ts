// Perfil do jogador: nome de invocador (salvo no aparelho e, com login, na nuvem).
// O nome aparece no ranking: depois de trocado, só pode mudar de novo depois de DIAS_TROCA_NOME dias.
import { marcarMudanca } from './nuvem';

const CHAVE = 'arena-dos-pactos:perfil';
export interface Perfil { nome: string; /** Quando o nome foi trocado pela última vez (ms). */ trocado?: number }

export const DIAS_TROCA_NOME = 14;
const DIA_MS = 86_400_000;

export function lerPerfil(): Perfil {
  try {
    const p = JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as Partial<Perfil>;
    return { nome: typeof p.nome === 'string' ? p.nome.slice(0, 16) : '', ...(typeof p.trocado === 'number' ? { trocado: p.trocado } : {}) };
  } catch { return { nome: '' }; }
}

export function salvarPerfil(p: Perfil): void {
  try { localStorage.setItem(CHAVE, JSON.stringify({ nome: p.nome.slice(0, 16), ...(p.trocado ? { trocado: p.trocado } : {}) })); } catch { /* sem armazenamento */ }
  marcarMudanca();
}

/** Dias que faltam para poder trocar o nome de novo (0 = pode trocar agora). */
export function diasParaTrocarNome(p: Perfil, agora: number): number {
  if (!p.trocado) return 0;
  const falta = p.trocado + DIAS_TROCA_NOME * DIA_MS - agora;
  return falta > 0 ? Math.ceil(falta / DIA_MS) : 0;
}

/** Novo nome (vazio ou igual = nada muda). Dar o primeiro nome é livre; trocar um nome já escolhido começa a contar os 14 dias. */
export function trocarNome(p: Perfil, novo: string, agora: number): Perfil {
  const nome = novo.trim().slice(0, 16);
  if (!nome || nome === p.nome || diasParaTrocarNome(p, agora) > 0) return p;
  return p.nome.trim() ? { nome, trocado: agora } : { nome, ...(p.trocado ? { trocado: p.trocado } : {}) };
}
