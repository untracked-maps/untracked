import { NEVER, type Observable, of, throwError } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Found, FoundAddress } from '../../../domain/found';
import type { Coordinates, Place } from '../../../domain/place';
import { bearsEveryWord } from './bearing';
import type { AskOnline } from './online-answers';
import { mineOf } from './saved-places';
import { type IndexPlaces, searchPlaces } from './search-places';
import type { SavedPlace, SearchState } from './search-state';

const CENTRE: Coordinates = { longitude: 2.3522, latitude: 48.8566 };

const ADDRESS = { postalCode: '75003', addressLocality: 'Paris', addressCountry: 'FR' };

const place = (id: string, name: string, longitude = CENTRE.longitude): Place => ({
  id,
  name,
  kind: 'cafe',
  address: ADDRESS,
  coordinates: { longitude, latitude: CENTRE.latitude },
  fame: 0
});

const FLORE = place('flore', 'Café de Flore');
const KITSUNE = place('kitsune', 'Café Kitsuné', 2.36);
const ROUGE = place('rouge', 'Café Rouge', 2.37);
const BLEU = place('bleu', 'Café Bleu', 2.38);
const VERT = place('vert', 'Café Vert', 2.39);

const RESTOS = { name: 'Restos', icon: 'utensils', colour: '#E0862F' };

const savedOf = ({ id, name, coordinates, kind }: Place): SavedPlace => ({
  id,
  name,
  coordinates,
  kind,
  address: ADDRESS,
  list: RESTOS
});

const RUE: FoundAddress = {
  id: 'rue',
  name: '12 Rue de Rivoli',
  kind: 'address',
  address: ADDRESS,
  coordinates: CENTRE
};

const passedOn: IndexPlaces = (places) => of(() => places);

type Options = {
  readonly local?: readonly Found[];
  readonly known?: Observable<readonly Place[]>;
  readonly saved?: readonly SavedPlace[];
  readonly indexSaved?: IndexPlaces | 'none';
  readonly online?: Observable<AskOnline>;
};

const statesOf = ({
  local = [FLORE],
  known = of([]),
  saved = [savedOf(KITSUNE)],
  indexSaved = passedOn,
  online
}: Options): readonly SearchState[] => {
  const told: SearchState[] = [];
  new TestScheduler((actual, expected) => expect(actual).toEqual(expected)).run(({ cold, flush }) => {
    searchPlaces({
      ...(indexSaved === 'none' ? {} : { indexMine: mineOf(indexSaved) }),
      ...(online === undefined ? {} : { loadOnline: () => online }),
      loadPlaces: () => known,
      indexPlaces: () => of(() => local),
      loadBearing: () => of(bearsEveryWord)
    })({
      saved: of(saved),
      wake: of(undefined),
      mapView: of({ center: CENTRE }),
      query: cold('-q', { q: 'café' })
    }).states.subscribe({
      next: (state) => {
        told.push(state);
      }
    });
    flush();
  });
  return told;
};

const lastOf = (options: Options): SearchState | undefined => statesOf(options).at(-1);

const idsOf = (state: SearchState | undefined): readonly string[] =>
  state?.kind === 'found' ? state.places.map(({ id }) => id) : [];

const listOf = (state: SearchState | undefined, id: string): string | undefined =>
  state?.kind === 'found' ? state.saved?.get(id)?.name : undefined;

describe('search places, with the places the visitor saved', () => {
  it('shows a saved place that bears the name first', () => {
    expect(idsOf(lastOf({}))).toEqual(['kitsune', 'flore']);
  });

  it('tells the list of a saved place', () => {
    expect(listOf(lastOf({}), 'kitsune')).toBe('Restos');
  });

  it('tells no list when no place shown is saved', () => {
    expect(lastOf({ saved: [savedOf(ROUGE)], indexSaved: () => of(() => []) })).not.toHaveProperty('saved');
  });

  it('shows the saved places first when an address is found with places', () => {
    expect(idsOf(lastOf({ local: [RUE, FLORE] }))).toEqual(['kitsune', 'rue', 'flore']);
  });

  it('tells the list of a saved place found at its ordinary rank', () => {
    expect(listOf(lastOf({ saved: [savedOf(KITSUNE)], indexSaved: () => of(() => []), local: [KITSUNE] }), 'kitsune')).toBe(
      'Restos'
    );
  });

  it('shows a saved place once', () => {
    expect(idsOf(lastOf({ local: [KITSUNE, FLORE] }))).toEqual(['kitsune', 'flore']);
  });

  it('shows three saved places at most first', () => {
    const saved = [ROUGE, BLEU, VERT, KITSUNE].map(savedOf);
    expect(idsOf(lastOf({ saved, local: [FLORE] }))).toEqual(['rouge', 'bleu', 'vert', 'flore']);
  });

  it('shows seven places at most', () => {
    expect(
      idsOf(lastOf({ saved: [ROUGE, BLEU, VERT].map(savedOf), local: [FLORE, KITSUNE, FLORE, KITSUNE, FLORE] }))
    ).toHaveLength(7);
  });

  it('leaves an address found exactly alone', () => {
    expect(idsOf(lastOf({ local: [RUE] }))).toEqual(['rue']);
  });

  it('shows the saved places when nothing else is found', () => {
    expect(idsOf(lastOf({ local: [] }))).toEqual(['kitsune']);
  });
});

describe('search places, with what is known of the places saved', () => {
  it('finds a saved place of the app with what the app knows of it', () => {
    expect(
      lastOf({
        known: of([KITSUNE]),
        saved: [{ id: 'kitsune', name: 'Café Kitsuné', coordinates: KITSUNE.coordinates, list: RESTOS }]
      })
    ).toMatchObject({ places: [KITSUNE, FLORE] });
  });

  it('leaves out a place saved online without a known kind', () => {
    expect(idsOf(lastOf({ saved: [{ ...savedOf(KITSUNE), kind: 'castle' }] }))).toEqual(['flore']);
  });

  it('leaves out a place saved online without a kind', () => {
    const { kind: _kind, ...withoutKind } = savedOf(KITSUNE);
    expect(idsOf(lastOf({ saved: [withoutKind] }))).toEqual(['flore']);
  });

  it('leaves out a place saved online without an address', () => {
    const { address: _address, ...withoutAddress } = savedOf(KITSUNE);
    expect(idsOf(lastOf({ saved: [withoutAddress] }))).toEqual(['flore']);
  });

  it('answers without indexing when no place is saved', () => {
    expect(idsOf(lastOf({ saved: [], indexSaved: () => NEVER }))).toEqual(['flore']);
  });

  it('shows no saved place without a way to index them', () => {
    expect(idsOf(lastOf({ indexSaved: 'none' }))).toEqual(['flore']);
  });

  it('tells that the search is unavailable when the places cannot be loaded, saved places or not', () => {
    expect(lastOf({ known: throwError(() => new Error('The places file answered 500.')) })).toEqual({ kind: 'unavailable' });
  });
});

describe('search places, with the places saved and the online search', () => {
  it('shows the saved places before the online answer', () => {
    expect(idsOf(statesOf({ local: [], online: of(() => NEVER) }).at(-1))).toEqual(['kitsune']);
  });

  it('keeps the saved places first when the online search fails', () => {
    expect(lastOf({ online: of(() => throwError(() => new Error('The online search answered 503.'))) })).toMatchObject({
      places: [{ id: 'kitsune' }, { id: 'flore' }],
      online: 'failed'
    });
  });

  it('puts the saved places before the places found online', () => {
    expect(idsOf(lastOf({ local: [], online: of(() => of([FLORE])) }))).toEqual(['kitsune', 'flore']);
  });
});
