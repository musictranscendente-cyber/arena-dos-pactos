// Regra da troca do nome de invocador: o primeiro nome é livre; depois de trocar, só de novo em 14 dias.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/services/nuvem', () => ({ marcarMudanca: () => {} }));
import { diasParaTrocarNome, trocarNome } from '../src/services/perfil';

const DIA = 86_400_000;
describe('nome de invocador', () => {
  it('dar o primeiro nome não trava a troca', () => {
    const p = trocarNome({ nome: '' }, 'Sinister', 0);
    expect(p).toEqual({ nome: 'Sinister' });
    expect(diasParaTrocarNome(p, 0)).toBe(0);
  });
  it('trocar um nome trava por 14 dias', () => {
    const p = trocarNome({ nome: 'Sinister' }, 'Aurora', 1000);
    expect(p.nome).toBe('Aurora');
    expect(diasParaTrocarNome(p, 1000)).toBe(14);
    expect(diasParaTrocarNome(p, 1000 + 13.5 * DIA)).toBe(1);
    expect(trocarNome(p, 'Outro', 1000 + 13 * DIA)).toBe(p);
    expect(trocarNome(p, 'Outro', 1000 + 14 * DIA).nome).toBe('Outro');
  });
  it('nome vazio ou igual não conta como troca', () => {
    const p = { nome: 'Sinister' };
    expect(trocarNome(p, '   ', 0)).toBe(p);
    expect(trocarNome(p, 'Sinister', 0)).toBe(p);
  });
});
