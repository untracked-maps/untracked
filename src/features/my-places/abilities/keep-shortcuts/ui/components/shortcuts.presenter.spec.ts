import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../../domain/place-lists';
import type { OwnShortcut } from '../../../../domain/shortcuts';
import { heldBy, iconChoices, rowOf, shortcutNotice, shortcutsNamed, shownShortcuts } from './shortcuts.presenter';

const LOUVRE: SavedPlace = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };
const GYM: OwnShortcut = { id: 'shortcut-1', name: 'Gym', icon: 'sport', place: LOUVRE };

describe('the row of shortcuts', () => {
  it('shows Home, Work, then the shortcuts of the visitor', () => {
    expect(rowOf({ work: LOUVRE, own: [GYM] })).toStrictEqual([
      { key: 'home', name: 'Home', drawn: 'home', place: undefined, shortcut: 'home' },
      { key: 'work', name: 'Work', drawn: 'work', place: LOUVRE, shortcut: 'work' },
      { key: 'shortcut-1', name: 'Gym', drawn: 'sport', place: LOUVRE, shortcut: GYM }
    ]);
  });
});

describe('what one shortcut holds', () => {
  it('is the name of its place', () => {
    expect(heldBy({ home: LOUVRE, own: [] }, 'home')).toBe('Louvre');
  });

  it('is said missing before it is set', () => {
    expect(heldBy({ home: LOUVRE, own: [] }, 'work')).toBe('Not set yet');
  });
});

describe('the icons offered', () => {
  it('are twelve, each named', () => {
    expect(iconChoices().map(({ label }) => label)).toStrictEqual([
      'Sport',
      'Nature',
      'Leisure and culture',
      'Family and friends',
      'Studies',
      'Shopping',
      'Food and drink',
      'Health',
      'Transport',
      'Travel',
      'Paperwork',
      'Other'
    ]);
  });
});

describe('the notice about the shortcuts', () => {
  it('asks for the home address', () => {
    expect(shortcutNotice({ kind: 'type', shortcut: 'home', choose: false })).toStrictEqual({
      text: 'Type your home address',
      undoable: false
    });
  });

  it('asks for the work address', () => {
    expect(shortcutNotice({ kind: 'type', shortcut: 'work', choose: false }).text).toBe('Type your work address');
  });

  it('asks for the new address of a shortcut', () => {
    expect(shortcutNotice({ kind: 'type', shortcut: { name: 'Gym' }, choose: false }).text).toBe('Type the address of “Gym”');
  });

  it('asks to type and choose the address of a new shortcut', () => {
    expect(shortcutNotice({ kind: 'type', shortcut: { name: 'Gym' }, choose: true }).text).toBe(
      'Type the address of “Gym”, then choose it in the list.'
    );
  });

  it('tells the place a shortcut takes', () => {
    expect(shortcutNotice({ kind: 'set', shortcut: 'home', place: 'Louvre', undoable: true })).toStrictEqual({
      text: 'Home: Louvre',
      undoable: true
    });
  });

  it('tells a shortcut was added', () => {
    expect(shortcutNotice({ kind: 'added', name: 'Gym' })).toStrictEqual({
      text: '“Gym” added to the shortcuts',
      undoable: false
    });
  });

  it('tells Home was removed, which can be undone', () => {
    expect(shortcutNotice({ kind: 'taken out', shortcut: 'home' })).toStrictEqual({ text: 'Home removed', undoable: true });
  });

  it('tells a shortcut could not be saved on a full device', () => {
    expect(shortcutNotice({ kind: 'refused' })).toStrictEqual({ text: 'Storage full: shortcut not saved', undoable: false });
  });

  it('tells Work was removed', () => {
    expect(shortcutNotice({ kind: 'taken out', shortcut: 'work' }).text).toBe('Work removed');
  });

  it('tells a shortcut of the visitor was removed', () => {
    expect(shortcutNotice({ kind: 'taken out', shortcut: { name: 'Gym' } }).text).toBe('Gym removed');
  });
});

describe('the shortcuts named on the sheet of a place', () => {
  it('name each shortcut holding it', () => {
    expect(shortcutsNamed({ home: LOUVRE, own: [GYM] }, LOUVRE)).toStrictEqual(['Shortcut “Home”', 'Shortcut “Gym”']);
  });
});

describe('the shortcuts shown', () => {
  it('say whether an address is awaited', () => {
    expect(shownShortcuts({ shortcuts: { own: [] }, waiting: { kind: 'fixed', shortcut: 'home' } }).waiting).toBe(true);
  });

  it('await no address once chosen', () => {
    expect(shownShortcuts({ shortcuts: { own: [] } }).waiting).toBe(false);
  });

  it('name the shortcuts that hold a place', () => {
    expect(shownShortcuts({ shortcuts: { home: LOUVRE, own: [] } }).named(LOUVRE)).toStrictEqual(['Shortcut “Home”']);
  });

  it('tell what changed', () => {
    expect(shownShortcuts({ shortcuts: { own: [] }, told: { kind: 'added', name: 'Gym' } }).told).toStrictEqual({
      text: '“Gym” added to the shortcuts',
      undoable: false
    });
  });

  it('tell that the last change can be undone', () => {
    expect(shownShortcuts({ shortcuts: { own: [] }, undoable: true }).undoable).toBe(true);
  });

  it('tell nothing when nothing changed', () => {
    expect(shownShortcuts({ shortcuts: { own: [] } })).not.toHaveProperty('told');
  });
});
