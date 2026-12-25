import { describe, expect, it } from 'vitest';
import { edgeOf } from './route-colours';

describe('the edge of a line', () => {
  it('keeps two figures for the darkest channels of its colour', () => {
    expect(
      edgeOf({
        line: { kind: 'subway', name: '1', color: '0A00FF', textColor: 'FFFFFF' },
        from: 'Quai',
        to: 'Gare',
        headsign: 'Terminus',
        departure: new Date('2026-12-25T10:00:00Z'),
        arrival: new Date('2026-12-25T10:10:00Z'),
        stops: []
      })
    ).toBe('#0700b3');
  });
});
