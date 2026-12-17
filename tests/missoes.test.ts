// Missões diárias, baú e calendário de 7 dias.
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/engine/rng';
import {
  abrirBau, bauPronto, CALENDARIO, coletar, coletarLogin, COMPARTILHAR, diaAnterior, diasSeguidos, garantirDia, missao, passoLogin, POR_DIA, registrar, sequenciaQuebrada, trocar,
} from '../src/meta/missoes';
import { novoProgresso } from '../src/meta/progresso';

describe('missões diárias', () => {
  it('cada dia: 3 missões sorteadas + compartilhar; muda no dia seguinte', () => {
    const p = garantirDia(novoProgresso(), '2026-10-10', new Rng(1));
    expect(p.missoes.lista).toHaveLength(POR_DIA + 1);
    expect(p.missoes.lista.at(-1)!.id).toBe(COMPARTILHAR.id);
    expect(new Set(p.missoes.lista.map(m => m.id)).size).toBe(POR_DIA + 1);
    expect(garantirDia(p, '2026-10-10', new Rng(2))).toBe(p);
    expect(garantirDia(p, '2026-10-11', new Rng(2)).missoes.dia).toBe('2026-10-11');
  });
  it('progresso, coletar, trocar uma vez e baú depois das 3', () => {
    let p = garantirDia(novoProgresso(), '2026-10-10', new Rng(5));
    const ids = p.missoes.lista.map(m => m.id);
    p = trocar(p, ids[0], new Rng(9));
    expect(p.missoes.trocou).toBe(true);
    expect(trocar(p, p.missoes.lista[1].id, new Rng(9))).toBe(p);
    // completa tudo
    p = registrar(p, { vitoria: 9, partida: 9, invocar: 99, magia: 9, queimar: 9, danoHeroi: 99, abater: 99, fase: 9, compartilhar: 1 });
    expect(bauPronto(p)).toBe(false);
    let total = 0;
    for (const m of p.missoes.lista) { const r = coletar(p, m.id); p = r.p; total += r.poeira; }
    expect(total).toBe(p.missoes.lista.reduce((t, m) => t + missao(m.id)!.poeira, 0));
    expect(coletar(p, p.missoes.lista[0].id).poeira).toBe(0);
    expect(bauPronto(p)).toBe(true);
    const b = abrirBau(p, new Rng(3))!;
    expect(b.cartas).toHaveLength(3);
    expect(bauPronto(b.p)).toBe(false);
  });
});

describe('calendário de 7 dias', () => {
  it('um prêmio por dia seguido; volta ao dia 1 depois do 7', () => {
    let p = novoProgresso();
    for (let i = 0; i < 7; i++) {
      const dia = `2026-10-${10 + i}`;
      expect(diasSeguidos(p, dia)).toBe(i);
      const r = coletarLogin(p, dia, new Rng(i))!;
      expect(r.premio).toBe(CALENDARIO[i]);
      expect(coletarLogin(r.p, dia, new Rng(i))).toBeNull();
      p = r.p;
    }
    expect(p.login.passo).toBe(0);
    expect(diasSeguidos(p, '2026-10-16')).toBe(7);
    expect(p.gemas).toBe(CALENDARIO.reduce((s, c) => s + (c.gemas ?? 0), 0));
  });
  it('cada dia vale mais Poeira que o anterior', () => {
    for (let i = 1; i < CALENDARIO.length; i++) expect(CALENDARIO[i].poeira!).toBeGreaterThan(CALENDARIO[i - 1].poeira!);
  });
  it('faltar um dia quebra a sequência: volta ao dia 1', () => {
    let p = novoProgresso();
    p = coletarLogin(p, '2026-10-30', new Rng(1))!.p;
    p = coletarLogin(p, '2026-10-31', new Rng(2))!.p;
    expect(passoLogin(p, '2026-11-01')).toBe(2); // virada de mês conta como dia seguido
    expect(sequenciaQuebrada(p, '2026-11-02')).toBe(true);
    expect(diasSeguidos(p, '2026-11-02')).toBe(0);
    const r = coletarLogin(p, '2026-11-02', new Rng(3))!;
    expect(r.premio).toBe(CALENDARIO[0]);
    expect(r.p.login.passo).toBe(1);
  });
  it('diaAnterior atravessa mês e ano', () => {
    expect(diaAnterior('2027-01-01')).toBe('2026-12-31');
    expect(diaAnterior('2028-03-01')).toBe('2028-02-29');
  });
});
