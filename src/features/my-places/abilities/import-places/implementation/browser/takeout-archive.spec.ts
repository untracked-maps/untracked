import { csvParseRows } from 'd3-dsv';
import { strToU8, unzipSync, zip } from 'fflate';
import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Takeout, TakeoutFile } from '../../domain/import-places';
import { takeoutFiles, takeoutIn, takeoutRead } from './takeout-archive';

const PROVENCE = 'Titre,Note,URL,Tags,Commentaire\n\nLes Baux,,"https://www.google.com/maps/search/43.7442,4.7953",,\n';

const PROVENCE_READ: Takeout = {
  lists: [{ name: 'Provence', places: [{ name: 'Les Baux', coordinates: { latitude: 43.7442, longitude: 4.7953 } }] }],
  starred: [],
  labelled: []
};

const NOTHING: Takeout = { lists: [], starred: [], labelled: [] };

const CENTRAL_ENTRY = 0x02_01_4b_50;

const UNCOMPRESSED_SIZE_AT = 24;

const UINT32_BYTES = 4;

const DEFLATED = 6;

const STORED = 0;

const zipped = (
  entries: Readonly<Record<string, string>>,
  level: typeof DEFLATED | typeof STORED = DEFLATED
): Promise<Uint8Array> =>
  new Promise((resolve, reject) => {
    zip(
      Object.fromEntries(Object.entries(entries).map(([name, text]) => [name, strToU8(text)])),
      { level },
      (error, archived) => (error === null ? resolve(archived) : reject(error))
    );
  });

const declaring = (archived: Uint8Array, size: number): Uint8Array => {
  const copy = archived.slice();
  const view = new DataView(copy.buffer);
  const written = Array.from({ length: copy.length - UINT32_BYTES }, (_, offset) => offset)
    .filter((offset) => view.getUint32(offset, true) === CENTRAL_ENTRY)
    .reduce((declared, offset) => {
      declared.setUint32(offset + UNCOMPRESSED_SIZE_AT, size, true);
      return declared;
    }, view);
  return new Uint8Array(written.buffer);
};

const LOCAL_ENTRY = 0x04_03_4b_50;

const COMPRESSED_SIZE_AT = 18;

const NAME_LENGTH_AT = 26;

const LOCAL_HEADER_BYTES = 30;

const damaging = (archived: Uint8Array, name: string): Uint8Array => {
  const copy = archived.slice();
  const view = new DataView(copy.buffer);
  const named = Array.from({ length: copy.length - UINT32_BYTES }, (_, offset) => offset).filter(
    (offset) =>
      view.getUint32(offset, true) === LOCAL_ENTRY &&
      new TextDecoder().decode(copy.subarray(offset + LOCAL_HEADER_BYTES, offset + LOCAL_HEADER_BYTES + name.length)) === name
  );
  return new Uint8Array(
    named.reduce((damaged, offset) => {
      const start = offset + LOCAL_HEADER_BYTES + view.getUint16(offset + NAME_LENGTH_AT, true);
      damaged.fill(0xff, start, start + view.getUint32(offset + COMPRESSED_SIZE_AT, true));
      return damaged;
    }, copy)
  );
};

const read = (files: readonly TakeoutFile[]): Takeout => takeoutIn(files, { unzip: unzipSync, parseRows: csvParseRows });

const archive = (bytes: Uint8Array): readonly TakeoutFile[] => [{ name: 'takeout.zip', bytes }];

describe('reading the archive of a Google Maps export', () => {
  it('reads the lists of the archive', async () => {
    expect(read(archive(await zipped({ 'Takeout/Enregistré/Provence.csv': PROVENCE })))).toStrictEqual(PROVENCE_READ);
  });

  it('reads a list taken out of the archive', () => {
    expect(read([{ name: 'Provence.csv', bytes: strToU8(PROVENCE) }])).toStrictEqual(PROVENCE_READ);
  });

  it('reads a list whose name is written in capitals', () => {
    expect(read([{ name: 'Provence.CSV', bytes: strToU8(PROVENCE) }])).toMatchObject({ lists: [{ name: 'Provence' }] });
  });

  it('reads the starred places taken out of the archive', () => {
    const starred =
      '{"type":"FeatureCollection","features":[{"properties":{"google_maps_url":"http://maps.google.com/?q=43.7,4.6"}}]}';
    expect(read([{ name: 'Saved Places.json', bytes: strToU8(starred) }])).toMatchObject({
      starred: [{ coordinates: { latitude: 43.7, longitude: 4.6 } }]
    });
  });

  it('refuses a file that is neither an archive nor a file of the export', () => {
    expect(() => read([{ name: 'photo.png', bytes: strToU8('picture') }])).toThrow('Not an export of Google Maps.');
  });

  it('leaves out the other files of the archive', async () => {
    expect(read(archive(await zipped({ 'Takeout/Mail/All mail.mbox': 'From: someone' })))).toStrictEqual(NOTHING);
  });

  it('inflates none of the other files of the archive', async () => {
    const photos = await zipped({ 'Provence.csv': PROVENCE, 'Takeout/Photos/photo.jpg': 'JPEG'.repeat(100) });
    expect(read(archive(damaging(photos, 'Takeout/Photos/photo.jpg')))).toStrictEqual(PROVENCE_READ);
  });

  it('refuses a damaged archive', () => {
    expect(() => read(archive(strToU8('PK damaged')))).toThrow();
  });
});

describe('the limits of an archive', () => {
  it('reads an archive whose files hold 100 MB in all', async () => {
    const declared = declaring(await zipped({ 'a.csv': 'Titre', 'b.csv': 'Titre' }), 50_000_000);
    expect(read(archive(declared))).toStrictEqual(NOTHING);
  });

  it('refuses an archive whose files would hold more than 100 MB', async () => {
    const declared = declaring(await zipped({ 'a.csv': 'Titre', 'b.csv': 'Titre' }), 50_000_001);
    expect(() => read(archive(declared))).toThrow('Not an export of Google Maps.');
  });

  it('counts only the files of the export against the limit', async () => {
    const declared = declaring(await zipped({ 'a.csv': 'Titre', 'Takeout/Photos/photo.jpg': 'JPEG' }), 100_000_000);
    expect(read(archive(declared))).toStrictEqual(NOTHING);
  });

  it('refuses an archive of more than 10,000 files', async () => {
    const entries = Object.fromEntries(Array.from({ length: 10_001 }, (_, index) => [`${index}.json`, '{}']));
    const files = archive(await zipped(entries, STORED));
    expect(() => read(files)).toThrow('Not an export of Google Maps.');
  });

  it('reads an archive of 10,000 files', async () => {
    const entries = Object.fromEntries(Array.from({ length: 10_000 }, (_, index) => [`${index}.json`, '{}']));
    expect(read(archive(await zipped(entries, STORED)))).toStrictEqual(NOTHING);
  });

  it('reads no more of a file than its archive declares', async () => {
    const bomb = declaring(await zipped({ 'bomb.csv': `Titre,Note,URL\n${'a'.repeat(1_000_000)}` }), 9);
    expect(read(archive(bomb))).toStrictEqual({ ...NOTHING, lists: [] });
  });
});

describe('loading the readers of an export', () => {
  it('reads the archive once its readers are loaded', async () => {
    expect(await firstValueFrom(takeoutRead(archive(await zipped({ 'Provence.csv': PROVENCE }))))).toStrictEqual(PROVENCE_READ);
  });

  it('reads the bytes of the files chosen', async () => {
    const files = await firstValueFrom(takeoutFiles([new File(['Titre'], 'Provence.csv')]));
    expect(files).toStrictEqual([{ name: 'Provence.csv', bytes: strToU8('Titre') }]);
  });
});
