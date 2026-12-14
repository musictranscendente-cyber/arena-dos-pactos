// Guarda o progresso do jogador no aparelho (localStorage). Se o navegador bloquear, o jogo segue sem salvar.
import { normalizar, novoProgresso, type Progresso } from '../meta/progresso';
import { reembolsoAntigo } from '../meta/cosmeticos';
import { marcarMudanca } from './nuvem';

const CHAVE = 'arena-dos-pactos:progresso';

export function lerProgresso(): Progresso {
  try {
    const raw = localStorage.getItem(CHAVE);
    if (!raw) return novoProgresso();
    const p = normalizar(JSON.parse(raw));
    // o salvo tinha visuais retirados (devolvidos em normalizar): grava já, para não devolver de novo
    const volta = reembolsoAntigo((JSON.parse(raw) as { visual?: unknown } | null)?.visual);
    if (volta.poeira || volta.gemas) salvarProgresso(p);
    return p;
  } catch {
    return novoProgresso();
  }
}

export function salvarProgresso(p: Progresso): boolean {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(p));
    marcarMudanca();
    return true;
  } catch {
    return false;
  }
}
