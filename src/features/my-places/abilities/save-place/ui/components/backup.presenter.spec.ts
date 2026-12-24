import { describe, expect, it } from 'vitest';
import {
  backupFileName,
  backupMadeText,
  backupTitle,
  fileChosen,
  filesChosen,
  lastBackupText,
  passwordChecked,
  restoredTold
} from './backup.presenter';

const CHOSEN = new File(['{}'], 'untracked-maps-my-places-2026-12-06.json');

describe('the password of a backup', () => {
  it('may be left out', () => {
    expect(passwordChecked('', '')).toStrictEqual({ ready: true, password: undefined });
  });

  it('locks the backup once typed twice', () => {
    expect(passwordChecked('rue des Martyrs', 'rue des Martyrs')).toStrictEqual({ ready: true, password: 'rue des Martyrs' });
  });

  it('has 8 characters at least', () => {
    expect(passwordChecked('Martyrs', 'Martyrs')).toStrictEqual({ ready: false, refusal: '8 characters at least' });
  });

  it('may have 8 characters', () => {
    expect(passwordChecked('Martyrs!', 'Martyrs!')).toStrictEqual({ ready: true, password: 'Martyrs!' });
  });

  it('counts a sign written in several units as one character', () => {
    expect(passwordChecked('🗺️🗺️🗺️🗺️', '🗺️🗺️🗺️🗺️')).toStrictEqual({ ready: true, password: '🗺️🗺️🗺️🗺️' });
  });

  it('counts each sign of a password too short', () => {
    expect(passwordChecked('🗺🗺🗺🗺🗺🗺🗺', '🗺🗺🗺🗺🗺🗺🗺')).toStrictEqual({ ready: false, refusal: '8 characters at least' });
  });

  it('waits for its confirmation without a refusal', () => {
    expect(passwordChecked('rue des Martyrs', '')).toStrictEqual({ ready: false, refusal: undefined });
  });

  it('tells a confirmation that differs', () => {
    expect(passwordChecked('rue des Martyrs', 'rue de Rivoli')).toStrictEqual({
      ready: false,
      refusal: 'The two passwords differ.'
    });
  });

  it('tells a confirmation typed without a password', () => {
    expect(passwordChecked('', 'rue des Martyrs')).toStrictEqual({ ready: false, refusal: '8 characters at least' });
  });
});

describe('the day of the last backup', () => {
  it('is never before the first one', () => {
    expect(lastBackupText(undefined, '2026-12-06')).toBe('Never backed up');
  });

  it('is today', () => {
    expect(lastBackupText('2026-12-06', '2026-12-06')).toBe('Last backup today');
  });

  it('is one day ago', () => {
    expect(lastBackupText('2026-12-05', '2026-12-06')).toBe('Last backup 1 day ago');
  });

  it('is counted in days', () => {
    expect(lastBackupText('2026-11-24', '2026-12-06')).toBe('Last backup 12 days ago');
  });

  it('is today when the clock of the device went back', () => {
    expect(lastBackupText('2026-12-07', '2026-12-06')).toBe('Last backup today');
  });
});

describe('a backup', () => {
  it('is a file named after its day', () => {
    expect(backupFileName('2026-12-06')).toBe('untracked-maps-my-places-2026-12-06.json');
  });

  it('is shared under its title', () => {
    expect(backupTitle()).toBe('Backup of My places');
  });

  it('tells where to keep it once made', () => {
    expect(backupMadeText()).toBe('Backup created: keep it in your iCloud, Proton Drive…');
  });

  it('tells its day once restored', () => {
    expect(restoredTold({ date: '2026-12-06', missing: { places: 0, from: [] } }).from).toBe(
      'From a backup of December 6, 2026'
    );
  });
});

describe('the file chosen to restore', () => {
  it('is the first one chosen', () => {
    expect(fileChosen([CHOSEN])).toBe(CHOSEN);
  });

  it('is none when the choice is closed', () => {
    expect(fileChosen([])).toBeUndefined();
  });

  it('is none without a list of files', () => {
    expect(fileChosen(null)).toBeUndefined();
  });
});

describe('the files chosen to import', () => {
  it('are every file chosen', () => {
    expect(filesChosen([CHOSEN, CHOSEN])).toStrictEqual([CHOSEN, CHOSEN]);
  });

  it('are none without a list of files', () => {
    expect(filesChosen(null)).toStrictEqual([]);
  });
});

const toldOf = (missing: Parameters<typeof restoredTold>[0]['missing']): readonly string[] =>
  restoredTold({ date: '2026-12-06', missing }).told;

describe('the places of a backup the app no longer knows', () => {
  it('are not told when there is none', () => {
    expect(toldOf({ places: 0, from: [] })).toStrictEqual([]);
  });

  it('are told with the list they were in', () => {
    expect(toldOf({ places: 1, from: [{ name: 'Museums' }] })).toStrictEqual([
      '1 place no longer exists in Untracked Maps, not added. It was in: Museums'
    ]);
  });

  it('are told with every list and shortcut they were in', () => {
    expect(toldOf({ places: 3, from: [{ name: 'Museums' }, 'home', 'work'] })).toStrictEqual([
      '3 places no longer exist in Untracked Maps, not added. They were in: Museums, Home, and Work'
    ]);
  });
});
