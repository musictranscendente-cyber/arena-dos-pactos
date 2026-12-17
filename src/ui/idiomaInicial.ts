// Janela do primeiro acesso: escolher o idioma do jogo (o do aparelho já vem marcado).
import { ic } from './icones';
import { IDIOMA, IDIOMAS } from '../data/idioma';
import { T } from '../data/textos';

export function idiomaInicialHtml(): string {
  const bts = IDIOMAS.map(l => `<button class="ii-op${l.id === IDIOMA ? ' on' : ''}" data-act="idioma-inicial" data-l="${l.id}" lang="${l.locale}">`
    + `<span class="ii-bandeira" aria-hidden="true">${l.bandeira}</span><b>${l.nome}</b>${l.id === IDIOMA ? '<i class="ii-marca" aria-hidden="true">✓</i>' : ''}</button>`).join('');
  return `<div class="ov idioma-inicial cosmo-fundo" role="dialog" aria-modal="true" aria-labelledby="ii-tit"><div class="panel painel-cosmico">`
    + '<span class="vs2-logo ii-logo" role="img" aria-label="Cosmic Citadel"></span>'
    + `<h2 id="ii-tit" class="ii-tit">${ic('idioma')} ${T.escolhaIdioma}</h2><p class="ii-dica">${T.escolhaIdiomaDica}</p>`
    + `<div class="ii-lista">${bts}</div></div></div>`;
}
