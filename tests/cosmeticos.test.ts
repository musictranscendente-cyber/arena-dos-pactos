import { describe, expect, it } from 'vitest';
import { AVATARES, CAMPEOES, comprarVisual, efeitoDoBot, EFEITOS, EMOTES_BASICOS, MAX_EMOTES, ganharMedalhoes, itemVisual, normalizarVisual, podeComprar, TABULEIROS, temVisual, usarVisual, VISUAIS } from '../src/meta/cosmeticos';
import { escolherInicial, normalizar, novoProgresso } from '../src/meta/progresso';

const rico = () => ({ ...novoProgresso(), gemas: 500, poeira: 5000 });

describe('visuais', () => {
  it('catálogo: ids únicos, um tabuleiro e um campeão grátis (automático), medalhões por Poeira', () => {
    expect(new Set(VISUAIS.map(i => i.id)).size).toBe(VISUAIS.length);
    expect(TABULEIROS.filter(i => !i.preco && !i.exclusivo)).toHaveLength(1);
    expect(CAMPEOES.filter(i => !i.preco)).toHaveLength(1);
    expect(CAMPEOES.filter(i => i.preco).every(i => i.cid)).toBe(true);
    expect(AVATARES.filter(i => !i.preco && !i.exclusivo)).toHaveLength(0);
    expect(AVATARES.filter(i => i.id.startsWith('av-sg-') && i.preco?.m === 'poeira')).toHaveLength(12);
    expect(TABULEIROS.filter(i => i.preco).every(i => i.tab)).toBe(true);
  });
  it('itens grátis já são seus; pagos não', () => {
    const p = novoProgresso();
    expect(temVisual(p, 'tab-classico')).toBe(true);
    expect(temVisual(p, 'av-sg-leao')).toBe(false);
    expect(temVisual(p, 'tab-gelo')).toBe(false);
  });
  it('medalhão: grátis só o do signo do começo e os dos signos dos decks', () => {
    const p = escolherInicial(novoProgresso(), 'leao');
    expect(temVisual(p, 'av-sg-leao')).toBe(true);
    expect(temVisual(p, 'av-sg-touro')).toBe(false);
    const q = ganharMedalhoes(p, ['leao', 'touro']);
    expect(temVisual(q, 'av-sg-touro')).toBe(true);
    expect(q.visual.tem.filter(id => id.startsWith('av-sg-'))).toHaveLength(2);
    expect(ganharMedalhoes(q, ['touro'])).toBe(q);
    // salvo antigo: o signo do começo e o medalhão que estava em uso continuam seus
    const r = normalizar({ ...novoProgresso(), inicial: 'aries', visual: { tem: [], tabuleiro: 'tab-classico', avatar: 'av-sg-peixes', duelo: 'camp-auto' } });
    expect(temVisual(r, 'av-sg-aries')).toBe(true);
    expect(temVisual(r, 'av-sg-peixes')).toBe(true);
    expect(r.visual.avatar).toBe('av-sg-peixes');
    expect(temVisual(r, 'av-sg-libra')).toBe(false);
  });
  it('Retrato Celestial: avatar lendário por Gemas, só dos signos com arte pronta', () => {
    const r = itemVisual('av-ret-aries')!;
    expect(r.tipo).toBe('avatar');
    expect(r.preco).toEqual({ m: 'gemas', v: 40 });
    expect(temVisual(novoProgresso(), 'av-ret-aries')).toBe(false);
    expect(comprarVisual(rico(), 'av-ret-aries').visual.avatar).toBe('av-ret-aries');
  });
  it('campeões: 2 por signo (a 25 e o segundo escolhido); quem tinha um dos que saíram recebe de volta', () => {
    expect(CAMPEOES.filter(i => i.preco)).toHaveLength(24);
    expect(itemVisual('camp-leao24')).toBeDefined();
    expect(itemVisual('camp-leao22')).toBeUndefined();
    expect(itemVisual('camp-touro22')).toBeDefined();
    expect(itemVisual('camp-touro24')).toBeUndefined();
    const r = normalizar({ ...novoProgresso(), inicial: 'leao', visual: { tem: ['camp-leao22', 'camp-touro24', 'camp-leao25'], tabuleiro: 'tab-classico', avatar: '', duelo: 'camp-leao22' } });
    expect(r.poeira).toBe(900);
    expect(r.gemas).toBe(35);
    expect(r.visual.tem).toContain('camp-leao25');
    expect(r.visual.duelo).toBe('camp-auto');
  });
  it('Efeitos de Vitória: o Racho é grátis e já é seu; os outros custam Gemas; comprar já equipa', () => {
    expect(EFEITOS.filter(e => !e.preco).map(e => e.id)).toEqual(['fx-racha']);
    expect(EFEITOS.filter(e => e.preco).every(e => e.preco!.m === 'gemas' && (e.atraso ?? 0) > 0)).toBe(true);
    const p = novoProgresso();
    expect(p.visual.final).toBe('fx-racha');
    expect(temVisual(p, 'fx-racha')).toBe(true);
    const q = comprarVisual(rico(), 'fx-meteoro');
    expect(q.gemas).toBe(500 - 100);
    expect(q.visual.final).toBe('fx-meteoro');
    expect(normalizarVisual({ tem: [], tabuleiro: 'tab-classico', avatar: '', duelo: 'camp-auto', final: 'fx-meteoro' }).final).toBe('fx-racha');
    expect(efeitoDoBot(0.1)).toBe('fx-racha');
    expect(EFEITOS.some(e => e.id === efeitoDoBot(0.99) && e.preco)).toBe(true);
  });
  it('emoticons: começa com os 6 básicos escolhidos; usar tira/põe na lista, até 6 e pelo menos 1', () => {
    const p = novoProgresso();
    expect(p.visual.emotes).toEqual([...EMOTES_BASICOS]);
    expect(EMOTES_BASICOS).toHaveLength(MAX_EMOTES);
    const q = usarVisual(p, 'em-ola');
    expect(q.visual.emotes).not.toContain('em-ola');
    expect(usarVisual(q, 'em-ola').visual.emotes).toContain('em-ola');
    // lista cheia: não entra mais nenhum
    expect(usarVisual(p, 'em-ola').visual.emotes).toHaveLength(5);
    let r = p; for (const id of EMOTES_BASICOS.slice(1)) r = usarVisual(r, id);
    expect(r.visual.emotes).toEqual(['em-ola']);
    expect(usarVisual(r, 'em-ola')).toBe(r);
    // salvo antigo sem emoticons: os básicos; com lixo: só os válidos
    expect(normalizarVisual({ tem: [], tabuleiro: 'tab-classico', avatar: '', duelo: 'camp-auto' }).emotes).toEqual([...EMOTES_BASICOS]);
    expect(normalizarVisual({ tem: [], tabuleiro: 'tab-classico', avatar: '', duelo: 'camp-auto', emotes: ['em-gg', 'xx', 'em-gg'] }).emotes).toEqual(['em-gg']);
  });
  it('avatares antigos (arte das cartas) saem e quem comprou recebe a moeda de volta', () => {
    expect(itemVisual('av-leao25')).toBeUndefined();
    expect(AVATARES.filter(i => i.id.startsWith('av-ret-'))).toHaveLength(12);
    const r = normalizar({ ...novoProgresso(), inicial: 'leao', gemas: 5, visual: { tem: ['av-leao25', 'av-leao24', 'av-aries23'], tabuleiro: 'tab-classico', avatar: 'av-leao25', duelo: 'camp-auto' } });
    expect(r.gemas).toBe(5 + 40 + 25);
    expect(r.poeira).toBe(700);
    expect(r.visual.avatar).toBe('');
    expect(r.visual.tem.some(id => /^av-[a-z]+2/.test(id))).toBe(false);
  });
  it('comprar desconta a moeda certa e já passa a usar', () => {
    const p = comprarVisual(rico(), 'tab-gelo');
    expect(p.gemas).toBe(500 - itemVisual('tab-gelo')!.preco!.v);
    expect(p.poeira).toBe(5000);
    expect(p.visual.tem).toContain('tab-gelo');
    expect(p.visual.tabuleiro).toBe('tab-gelo');
    const q = comprarVisual(p, 'av-sg-leao');
    expect(q.poeira).toBe(5000 - 300);
    expect(q.visual.avatar).toBe('av-sg-leao');
  });
  it('sem moeda ou já tendo: não compra', () => {
    const pobre = novoProgresso();
    expect(podeComprar(pobre, 'tab-gelo')).toBe('gemas');
    expect(podeComprar(pobre, 'tab-ouro')).toBe('poeira');
    expect(comprarVisual(pobre, 'tab-gelo')).toBe(pobre);
    const p = comprarVisual(rico(), 'camp-leao25');
    expect(p.visual.duelo).toBe('camp-leao25');
    expect(podeComprar(p, 'camp-leao25')).toBe('tem');
    expect(comprarVisual(p, 'camp-leao25')).toBe(p);
  });
  it('só usa o que tem; trocar entre os seus', () => {
    const p = novoProgresso();
    expect(usarVisual(p, 'tab-gelo')).toBe(p);
    const q = usarVisual(comprarVisual(rico(), 'tab-gelo'), 'tab-classico');
    expect(q.visual.tabuleiro).toBe('tab-classico');
    expect(usarVisual(q, 'tab-gelo').visual.tabuleiro).toBe('tab-gelo');
  });
  it('salvo mexido: itens inexistentes ou não comprados não ficam em uso', () => {
    const v = normalizarVisual({ tem: ['tab-gelo', 'lixo', 'tab-classico'], tabuleiro: 'tab-fogo', avatar: 'av-ret-leao', duelo: 'duelo-classico' });
    expect(v.duelo).toBe('camp-auto');
    expect(v.tem).toEqual(['tab-gelo']);
    expect(v.tabuleiro).toBe('tab-classico');
    expect(v.avatar).toBe('');
    expect(normalizar({ visual: { tem: ['tab-gelo'], tabuleiro: 'tab-gelo' } }).visual.tabuleiro).toBe('tab-gelo');
    expect(normalizar({}).visual.tabuleiro).toBe('tab-classico');
  });
  it('cenários de duelo antigos (retirados): a moeda volta', () => {
    const p = normalizar({ gemas: 10, poeira: 0, visual: { tem: ['duelo-aurora', 'duelo-supernova', 'tab-gelo'], duelo: 'duelo-aurora' } });
    expect(p.gemas).toBe(90);
    expect(p.poeira).toBe(1500);
    expect(p.visual.tem).toEqual(['tab-gelo']);
    expect(p.visual.duelo).toBe('camp-auto');
  });
});

describe('prêmios exclusivos', () => {
  it('não estão à venda: só se ganham pela conquista, uma vez', async () => {
    const { ganharExclusivo, temVisual, podeComprar, tabuleiroDoBot } = await import('../src/meta/cosmeticos');
    const { novoProgresso } = await import('../src/meta/progresso');
    const p = novoProgresso();
    expect(temVisual(p, 'tab-aurora')).toBe(false);
    expect(podeComprar(p, 'tab-aurora')).toBe('invalido');
    const a = ganharExclusivo(p, 'seq7');
    expect(a.novos.map(i => i.id)).toEqual(['tab-aurora']);
    expect(temVisual(a.p, 'tab-aurora')).toBe(true);
    expect(ganharExclusivo(a.p, 'seq7').novos).toHaveLength(0);
    expect(ganharExclusivo(p, 'convite3').novos.map(i => i.id)).toEqual(['av-embaixador']);
    for (let i = 0; i < 50; i++) expect(tabuleiroDoBot(i / 50)).not.toBe('tab-aurora');
  });
});

describe('exclusivos salvos', () => {
  it('continuam na lista ao ler o progresso; sem ter, não dá para usar', async () => {
    const { normalizarVisual, ganharExclusivo, usarVisual } = await import('../src/meta/cosmeticos');
    const { novoProgresso } = await import('../src/meta/progresso');
    const p = usarVisual(ganharExclusivo(novoProgresso(), 'seq7').p, 'tab-aurora');
    const v = normalizarVisual(JSON.parse(JSON.stringify(p.visual)));
    expect(v.tem).toContain('tab-aurora');
    expect(v.tabuleiro).toBe('tab-aurora');
    expect(normalizarVisual({ ...JSON.parse(JSON.stringify(novoProgresso().visual)), avatar: 'av-embaixador' }).avatar).not.toBe('av-embaixador');
  });
});
