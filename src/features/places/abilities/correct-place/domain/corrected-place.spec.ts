import { BehaviorSubject, lastValueFrom, NEVER, type Observable, of, Subject, take, throwError, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Correcting, Correction, Place } from './correct-place';
import { correctedPlace, correctedPlaces, correctedSheets } from './corrected-place';

const NOW = new Date('2026-12-18T12:00:00.000Z');

const AT = '2026-12-18T10:00:00.000Z';

type Address = {
  readonly houseNumber?: string;
  readonly street?: string;
  readonly postalCode: string;
};

type Opened = Place & { readonly address?: Address; readonly kind: string };

const PLACE: Opened = {
  id: 'cafe',
  name: 'Café des Lilas',
  kind: 'cafe',
  address: { houseNumber: '12', street: 'rue des Lilas', postalCode: '75020' },
  tags: Object.fromEntries([
    ['outdoor_seating', 'yes'],
    ['cuisine', 'french']
  ])
};

const corrected = (changes: Correction['changes'], place: Opened = PLACE): Opened =>
  correctedPlace(place, { dateModified: AT, changes }, NOW);

describe('a corrected place', () => {
  it('keeps what was not corrected', () => {
    expect(corrected({})).toStrictEqual(PLACE);
  });

  it('takes the new name', () => {
    expect(corrected({ name: 'Café du Canal' }).name).toBe('Café du Canal');
  });

  it('takes the new website', () => {
    expect(corrected({ website: 'https://cafe.fr' }).website).toBe('https://cafe.fr');
  });

  it('takes the new opening hours', () => {
    expect(corrected({ openingHours: 'Mo-Fr 09:00-19:00' }).tags?.['opening_hours']).toBe('Mo-Fr 09:00-19:00');
  });

  it('takes the new phone', () => {
    expect(corrected({ phone: '+33 1 45 51 00 01' }).phone).toBe('+33 1 45 51 00 01');
  });

  it('takes the new street address, keeping the postal code', () => {
    expect(corrected({ address: { houseNumber: '14', street: 'rue du Canal' } }).address).toStrictEqual({
      houseNumber: '14',
      street: 'rue du Canal',
      postalCode: '75020'
    });
  });

  it('loses its number when the new address has none', () => {
    expect(corrected({ address: { street: 'rue du Canal' } }).address).toStrictEqual({
      street: 'rue du Canal',
      postalCode: '75020'
    });
  });

  it('keeps no address when it had none', () => {
    const { address: _, ...place } = PLACE;
    expect(corrected({ address: { street: 'rue du Canal' } }, place)).toStrictEqual(place);
  });
});

describe('a place with corrected tags', () => {
  it('takes the new terrace and wheelchair access among its tags', () => {
    expect(corrected({ terrace: 'no', wheelchair: 'limited' }).tags).toStrictEqual(
      Object.fromEntries([
        ['outdoor_seating', 'no'],
        ['cuisine', 'french'],
        ['wheelchair', 'limited']
      ])
    );
  });

  it('takes a wheelchair access alone', () => {
    expect(corrected({ wheelchair: 'yes' }, { id: 'cafe', name: 'Café', kind: 'cafe' }).tags).toStrictEqual({
      wheelchair: 'yes'
    });
  });

  it('takes a terrace alone', () => {
    expect(corrected({ terrace: 'no' }, { id: 'cafe', name: 'Café', kind: 'cafe' }).tags).toStrictEqual(
      Object.fromEntries([['outdoor_seating', 'no']])
    );
  });

  it('keeps no tags when it had none and none were corrected', () => {
    expect(corrected({ name: 'Café' }, { id: 'cafe', name: 'Café', kind: 'cafe' })).toStrictEqual({
      id: 'cafe',
      name: 'Café',
      kind: 'cafe'
    });
  });
});

describe('a place corrected 7 days ago', () => {
  it('keeps its values', () => {
    expect(
      correctedPlace(PLACE, { dateModified: '2026-12-11T12:00:00.000Z', changes: { name: 'Café du Canal' } }, NOW)
    ).toStrictEqual(PLACE);
  });
});

type Sheet = { readonly status: 'closed' } | { readonly status: 'open'; readonly place: Opened };

const opened = {
  placeOf: (sheet: Sheet): Opened | undefined => (sheet.status === 'open' ? sheet.place : undefined),
  withPlace: (sheet: Sheet, place: Opened): Sheet => (sheet.status === 'open' ? { ...sheet, place } : sheet)
};

const keeping = (correction: Correction | undefined) => (): Observable<Correction | undefined> => of(correction, undefined);

const sheetsOf = (
  sheets: Observable<Sheet>,
  changed: Observable<string>,
  keptCorrection: (id: string) => Observable<Correction | undefined>
): Observable<Sheet> => correctedSheets({ keptCorrection, now: () => NOW }, opened)({ sheets, changed });

describe('the corrected sheets', () => {
  it('leave a closed sheet as it is', async () => {
    expect(await lastValueFrom(sheetsOf(of<Sheet>({ status: 'closed' }), NEVER, keeping(undefined)))).toStrictEqual({
      status: 'closed'
    });
  });

  it('show the place opened with its correction', async () => {
    const sheets = sheetsOf(
      of<Sheet>({ status: 'open', place: PLACE }),
      NEVER,
      keeping({ dateModified: AT, changes: { name: 'Lilas' } })
    );
    expect(await lastValueFrom(sheets.pipe(take(1)))).toStrictEqual({ status: 'open', place: { ...PLACE, name: 'Lilas' } });
  });

  it('show the place as it is when the device fails', async () => {
    const sheets = sheetsOf(of<Sheet>({ status: 'open', place: PLACE }), NEVER, () => throwError(() => new Error('no device')));
    expect(await lastValueFrom(sheets.pipe(take(1)))).toStrictEqual({ status: 'open', place: PLACE });
  });

  it('show a new correction of the place opened', async () => {
    const changed = new Subject<string>();
    const store = new BehaviorSubject<Correction | undefined>(undefined);
    const kept = (): Observable<Correction | undefined> => store.pipe(take(1));
    const shown = lastValueFrom(sheetsOf(of<Sheet>({ status: 'open', place: PLACE }), changed, kept).pipe(take(2), toArray()));
    store.next({ dateModified: AT, changes: { name: 'Autre' } });
    changed.next('other');
    store.next({ dateModified: AT, changes: { name: 'Lilas' } });
    changed.next('cafe');
    expect((await shown).map((sheet) => opened.placeOf(sheet)?.name)).toStrictEqual(['Café des Lilas', 'Lilas']);
  });
});

describe('the places corrected', () => {
  it('are those sent', async () => {
    const states: readonly Correcting[] = [
      { status: 'sending' },
      { status: 'sent', id: 'cafe', changes: { name: 'Lilas' } },
      { status: 'conflict' }
    ];
    expect(await lastValueFrom(correctedPlaces(of(...states)).pipe(toArray()))).toStrictEqual(['cafe']);
  });
});
