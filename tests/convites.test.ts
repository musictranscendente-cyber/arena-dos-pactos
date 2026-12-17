import { describe, expect, it } from 'vitest';
import { contarPartidaConvite, conviteProntoParaConfirmar, METAS_CONVITE, metasProntas, pegarMetas, premioPadrinho } from '../src/meta/convites';
import { abrirBauSemana, bauSemanaPronto, coletarSemana, garantirSemana, minutosAteSegunda, POR_SEMANA, registrar, semanaDe } from '../src/meta/missoes';
import { novoProgresso } from '../src/meta/progresso';
import { Rng } from '../src/engine/rng';

describe('missões semanais', () => {
  it('a semana começa na segunda-feira', () => {
    expect(semanaDe('2026-12-17')).toBe('2026-12-14'); // quinta
    expect(semanaDe('2026-12-14')).toBe('2026-12-14'); // segunda
    expect(semanaDe('2026-12-20')).toBe('2026-12-14'); // domingo
    expect(semanaDe('2027-01-01')).toBe('2026-12-28');
  });
  it('sorteia 4 por semana, soma o progresso, paga Poeira e Gemas e libera o baú', () => {
    let p = garantirSemana(novoProgresso(), '2026-12-17', new Rng(1));
    expect(p.semanais.lista).toHaveLength(POR_SEMANA);
    expect(garantirSemana(p, '2026-12-20', new Rng(2))).toBe(p);
    p = registrar(p, { vitoria: 99, partida: 99, invocar: 999, magia: 99, danoHeroi: 999, abater: 99 });
    let gemas = 0;
    for (const md of p.semanais.lista) { const r = coletarSemana(p, md.id); gemas += r.gemas; p = r.p; }
    expect(gemas).toBeGreaterThan(0);
    expect(bauSemanaPronto(p)).toBe(true);
    const b = abrirBauSemana(p, new Rng(3))!;
    expect(b.cartas).toHaveLength(1);
    expect(bauSemanaPronto(b.p)).toBe(false);
    expect(garantirSemana(b.p, '2026-12-21', new Rng(4)).semanais.semana).toBe('2026-12-21');
  });
  it('conta o tempo até a próxima segunda', () => {
    expect(minutosAteSegunda(new Date(2026, 11, 20, 23, 0))).toBe(60);
    expect(minutosAteSegunda(new Date(2026, 11, 21, 0, 0))).toBe(7 * 24 * 60);
  });
});

describe('convite de amigos', () => {
  it('metas de 1, 3, 5 e 10 amigos resgatam uma vez cada', () => {
    const p = novoProgresso();
    expect(metasProntas(p, 0)).toEqual([]);
    expect(metasProntas(p, 3)).toEqual([0, 1]);
    const r = pegarMetas(p, 3, new Rng(1));
    expect(r.p.poeira).toBe((METAS_CONVITE[0].premio.poeira ?? 0) + (METAS_CONVITE[1].premio.poeira ?? 0));
    expect(metasProntas(r.p, 3)).toEqual([]);
    expect(metasProntas(r.p, 10)).toEqual([2, 3]);
    expect(pegarMetas(r.p, 10, new Rng(2)).cartas).toHaveLength(3);
  });
  it('convidado confirma só depois de usar o código e jogar 3 partidas', () => {
    let p = novoProgresso();
    p = contarPartidaConvite(p, 5);
    expect(p.convite.partidas).toBe(0);
    p = { ...p, convite: { ...p.convite, usou: true } };
    p = contarPartidaConvite(p, 2);
    expect(conviteProntoParaConfirmar(p)).toBe(false);
    p = contarPartidaConvite(p, 1);
    expect(conviteProntoParaConfirmar(p)).toBe(true);
    expect(conviteProntoParaConfirmar({ ...p, convite: { ...p.convite, ganhou: true } })).toBe(false);
  });
  it('prêmio de quem convida multiplica por amigo', () => {
    expect(premioPadrinho(2)).toEqual({ poeira: 400, gemas: 60 });
  });
});
