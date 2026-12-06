import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Backup, Opened } from '../../domain/back-up-places';
import { backupRead, writtenBackup } from './backup-file';

const BACKUP: Backup = {
  link: {
    lists: [{ name: 'Musées', icon: 'book', colour: '#2A5BD7', places: [{ id: 'paris-0001' }] }],
    home: { id: 'paris-0001' },
    own: []
  },
  date: '2026-12-06'
};

const PLACE = { '@type': 'Place', identifier: 'paris-0001' };

const FILE = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  itemListElement: [{ '@type': 'ItemList', name: 'Musées', icon: 'book', colour: '#2A5BD7', itemListElement: [PLACE] }],
  shortcuts: { '@type': 'ItemList', itemListElement: [{ '@type': 'ListItem', identifier: 'home', item: PLACE }] },
  dateCreated: '2026-12-06'
};

const read = (value: unknown): Promise<Opened> => firstValueFrom(backupRead(JSON.stringify(value)));

describe('the file of a backup', () => {
  it('is the schema.org list of a transfer with its day, indented to be read', async () => {
    expect(await firstValueFrom(writtenBackup(BACKUP))).toBe(JSON.stringify(FILE, null, 2));
  });

  it('gives back the backup it holds', async () => {
    expect(await read(FILE)).toStrictEqual({ kind: 'plain', backup: BACKUP });
  });

  it('tells a locked backup', async () => {
    expect(await read({ format: 'untracked-maps.locked-backup' })).toStrictEqual({ kind: 'locked' });
  });

  it('refuses a list without the schema.org context', async () => {
    await expect(read({ ...FILE, '@context': 'https://example.org' })).rejects.toThrow('incomplete');
  });

  it('refuses a list without a day', async () => {
    await expect(read({ ...FILE, dateCreated: 20_261_206 })).rejects.toThrow('incomplete');
  });

  it('refuses a day written otherwise', async () => {
    await expect(read({ ...FILE, dateCreated: '6 décembre 2026' })).rejects.toThrow('incomplete');
  });

  it('refuses a day inside a longer text', async () => {
    await expect(read({ ...FILE, dateCreated: 'le 2026-12-06 !' })).rejects.toThrow('incomplete');
  });

  it('refuses a day followed by an hour', async () => {
    await expect(read({ ...FILE, dateCreated: '2026-12-06T10:00' })).rejects.toThrow('incomplete');
  });

  it('refuses a text that is not JSON', async () => {
    await expect(firstValueFrom(backupRead('holiday.jpg'))).rejects.toThrow(SyntaxError);
  });
});
