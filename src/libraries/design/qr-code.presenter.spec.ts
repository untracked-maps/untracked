import { describe, expect, it } from 'vitest';
import { qrDrawing } from './qr-code.presenter';

type Modules = Parameters<typeof qrDrawing>[0];

const modulesOf = (rows: readonly string[]): Modules => ({
  size: rows.length,
  get: (x, y) => rows[y]?.[x] === '#'
});

describe('a QR code drawn', () => {
  it('draws each run of dark modules of a row as one rectangle, inside a quiet zone of four modules', () => {
    expect(qrDrawing(modulesOf(['##.', '.#.', '#.#'])).path).toBe('M4 4h2v1h-2zM5 5h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1z');
  });

  it('draws nothing for a row without a dark module', () => {
    expect(qrDrawing(modulesOf(['..', '..'])).path).toBe('');
  });

  it('is as wide as its modules and its quiet zone', () => {
    expect(qrDrawing(modulesOf(['#'])).viewBox).toBe('0 0 9 9');
  });
});
