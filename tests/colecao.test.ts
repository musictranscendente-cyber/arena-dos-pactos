// Filtros, busca e ordenação da tela Coleção.
import { describe, expect, it } from 'vitest';
import { card } from '../src/data/cards';
import { darCartas, novoProgresso } from '../src/meta/progresso';
import { cartasDiferentes, entradasColecao, escolherOpcao, limparFiltros, temFiltro, type TelaColecao } from '../src/ui/colecao';

const base: TelaColecao = { filtro: 'todas', sel: null, msg: '' };
const p = darCartas(novoProgresso(), ['aries01', 'aries01', 'aries25', 'touro03']).p;

describe('Coleção', () => {
  it('conta cartas diferentes, não cópias', () => {
    expect(cartasDiferentes(p)).toBe(3);
  });
  it('busca pelo nome sem ligar para acentos', () => {
    const nome = card('aries25').name;
    const e = entradasColecao(p, { ...base, busca: nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase() });
    expect(e.map(x => x.id)).toContain('aries25');
    expect(e.every(x => card(x.id).name === nome)).toBe(true);
  });
  it('combina signo, raridade e tipo', () => {
    const e = entradasColecao(p, { ...base, filtro: 'aries', rar: 'l', tipo: 'unit' });
    expect(e.length).toBeGreaterThan(0);
    expect(e.every(x => card(x.id).race === 'aries' && card(x.id).r === 'l' && card(x.id).type === 'unit')).toBe(true);
  });
  it('ordena por custo, ataque e nome', () => {
    const custo = entradasColecao(p, { ...base, filtro: 'aries', ordem: 'custo' }).map(x => card(x.id).cost);
    expect(custo).toEqual([...custo].sort((a, b) => a - b));
    const atk = entradasColecao(p, { ...base, filtro: 'aries', tipo: 'unit', ordem: 'atk' }).map(x => { const c = card(x.id); return c.type === 'unit' ? c.atk : 0; });
    expect(atk).toEqual([...atk].sort((a, b) => b - a));
    const nomes = entradasColecao(p, { ...base, filtro: 'aries', ordem: 'nome' }).map(x => card(x.id).name);
    expect(nomes).toEqual([...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR')));
  });
  it('menus aceitam só valores válidos e limpar volta à coleção completa', () => {
    expect(escolherOpcao(base, 'rar', 'x').rar).toBeUndefined();
    const t = escolherOpcao(escolherOpcao(base, 'rar', 'e'), 'nivel', '3');
    expect(t.rar).toBe('e'); expect(t.nivel).toBe(3); expect(temFiltro(t)).toBe(true);
    const l = limparFiltros({ ...t, busca: 'abc', filtro: 'leao' });
    expect(temFiltro(l)).toBe(false);
    expect(entradasColecao(p, l).length).toBe(360);
  });
});
