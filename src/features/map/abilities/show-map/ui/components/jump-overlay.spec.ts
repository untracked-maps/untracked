import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { jumpOverlay } from './jump-overlay';

type JumpingMap = Parameters<ReturnType<typeof jumpOverlay>>[0];

const jumped = (): readonly unknown[] => {
  const jumps: unknown[] = [];
  const map: JumpingMap = {
    jumpTo: ({ center, zoom }, { originalEvent }) => {
      jumps.push({ center, zoom, asVisitor: originalEvent !== undefined });
    }
  };
  jumpOverlay(of({ center: { longitude: 2.29, latitude: 48.85 }, zoom: 17 }))(map).subscribe();
  return jumps;
};

describe('jump overlay', () => {
  it('moves the map to the view at once, as the visitor', () => {
    expect(jumped()).toEqual([{ center: [2.29, 48.85], zoom: 17, asVisitor: true }]);
  });
});
