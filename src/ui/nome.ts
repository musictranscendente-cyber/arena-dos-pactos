// Campo do nome de invocador (Configurações e Personalizar): fica travado até tocar no lápis; salvar pede o botão Salvar.
import { ic } from './icones';
import { T } from '../data/textos';
import { diasParaTrocarNome, DIAS_TROCA_NOME, type Perfil } from '../services/perfil';

const esc = (t: string) => t.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);

/** `rascunho`: texto sendo editado (null = só mostrando o nome). */
export function campoNomeHtml(perfil: Perfil, rascunho: string | null, agora = Date.now()): string {
  const falta = diasParaTrocarNome(perfil, agora);
  if (rascunho !== null) {
    return `<div class="nome-linha editando"><input id="cfg-nome" type="text" maxlength="16" autocomplete="off" spellcheck="false" value="${esc(rascunho)}" placeholder="${T.invocador}">`
      + `<button class="btn go nome-bt" data-act="cfg-nome-salvar">${T.cfgNomeSalvar}</button><button class="btn rc nome-bt" data-act="cfg-nome-cancelar">${T.cancelar}</button></div>`
      + `<small class="cfg-dica">${T.cfgNomeDica}${perfil.nome.trim() ? ` · ${T.cfgNomeRegra(DIAS_TROCA_NOME)}` : ''}</small>`;
  }
  return `<div class="nome-linha"><input id="cfg-nome-ver" type="text" readonly tabindex="-1" value="${esc(perfil.nome)}" placeholder="${T.invocador}" aria-label="${T.cfgNome}">`
    + `<button class="cfg-lapis" data-act="cfg-editar-nome" ${falta ? 'disabled aria-disabled="true"' : ''} aria-label="${T.cfgEditarNome}" title="${T.cfgEditarNome}">${ic(falta ? 'cadeado' : 'editar')}</button></div>`
    + `<small class="cfg-dica">${falta ? T.cfgNomeBloqueado(falta) : T.cfgNomeDica}</small>`;
}
