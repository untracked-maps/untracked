import { describe, expect, it } from 'vitest';
import { FAKE_CONFLICTS, FAKE_DATA_DATE } from './fake-openstreetmap';

describe('the simulated OpenStreetMap', () => {
  it('dates its data 12 November 2026', () => {
    expect(FAKE_DATA_DATE).toBe('2026-11-12');
  });

  it('shows a conflict on Café Dupuis', () => {
    expect(FAKE_CONFLICTS).toEqual(['fake-paris-0015']);
  });
});
