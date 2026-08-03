import { initialsOf } from './employee.utils';

describe('initialsOf', () => {
  it('prende la prima lettera di nome e cognome, maiuscola', () => {
    expect(initialsOf('Mario Rossi')).toBe('MR');
  });

  it('gestisce una sola parola', () => {
    expect(initialsOf('Mario')).toBe('M');
  });

  it('ignora spazi multipli tra le parole', () => {
    expect(initialsOf('Mario   Rossi')).toBe('MR');
  });

  it('prende solo le prime due parole se il nome ne ha di piu', () => {
    expect(initialsOf('Mario Carlo Rossi')).toBe('MC');
  });

  it('rimuove spazi iniziali e finali', () => {
    expect(initialsOf('  Mario Rossi  ')).toBe('MR');
  });

  it('restituisce stringa vuota per input vuoto', () => {
    expect(initialsOf('')).toBe('');
  });

  it('maiuscolizza anche input gia in minuscolo', () => {
    expect(initialsOf('mario rossi')).toBe('MR');
  });
});
