import { describe, expect, it } from 'vitest';
import { menuBelow } from './menu-below';

type Measures = Parameters<typeof menuBelow>[0];

const PILL = { left: 16, top: 300, right: 180, bottom: 332 };

const LOW_PILL = { left: 16, top: 560, right: 180, bottom: 592 };

const placed = (changes: Partial<Measures> = {}): ReturnType<typeof menuBelow> =>
  menuBelow({ button: PILL, menu: { width: 340, height: 160 }, viewport: { width: 390, height: 667 }, ...changes });

describe('a menu opened below its button', () => {
  it('stands 8 px below it even with room above', () => {
    expect(placed().top).toBe(340);
  });

  it('stands below it when it fits exactly', () => {
    expect(placed({ viewport: { width: 390, height: 508 } }).top).toBe(340);
  });

  it('stands above it when it is 1 px too tall for the room below', () => {
    expect(placed({ viewport: { width: 390, height: 507 } }).top).toBe(132);
  });

  it('lines up with the left of its button when it stands above it', () => {
    expect(placed({ button: LOW_PILL }).left).toBe(16);
  });

  it('stands beside it without room below nor above', () => {
    expect(
      placed({
        button: { left: 38, top: 180, right: 217, bottom: 212 },
        viewport: { width: 844, height: 370 },
        menu: { width: 340, height: 173 }
      })
    ).toEqual({
      top: 39,
      left: 225,
      maxHeight: 354
    });
  });

  it('lines up with the left of its button', () => {
    expect(placed().left).toBe(16);
  });

  it('stays 8 px from the right of the screen', () => {
    expect(placed({ button: { ...PILL, left: 100 } }).left).toBe(42);
  });

  it('stays 8 px from the left of a screen narrower than itself', () => {
    expect(placed({ viewport: { width: 320, height: 667 } }).left).toBe(8);
  });
});
