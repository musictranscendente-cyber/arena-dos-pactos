import { describe, expect, it } from 'vitest';
import { diasEntre, registrarAcesso } from '../src/meta/volta';
import { novoProgresso } from '../src/meta/progresso';
import { codigoDoReferrer } from '../src/services/convitePendente';

describe('prêmio de volta', () => {
  it('conta dias entre datas (atravessa mês e ano)', () => {
    expect(diasEntre('2026-12-30', '2027-01-02')).toBe(3);
    expect(diasEntre('2026-12-17', '2026-12-17')).toBe(0);
  });
  it('só dá o prêmio para quem já jogou e ficou 3 dias ou mais fora', () => {
    const p = novoProgresso();
    const a = registrarAcesso(p, '2026-12-01');
    expect(a.volta).toBe(false);
    expect(registrarAcesso(a.p, '2026-12-03').volta).toBe(false);
    const b = registrarAcesso(a.p, '2026-12-04');
    expect(b.volta).toBe(true);
    expect(registrarAcesso(b.p, '2026-12-04').volta).toBe(false);
  });
});

describe('convite pela instalação', () => {
  it('tira o código do referrer da Play Store', () => {
    expect(codigoDoReferrer('convite=KCXDDK')).toBe('KCXDDK');
    expect(codigoDoReferrer('utm_source=google-play&convite%3Dab3k7z')).toBe('AB3K7Z');
    expect(codigoDoReferrer('utm_source=google-play&utm_medium=organic')).toBe('');
  });
});
