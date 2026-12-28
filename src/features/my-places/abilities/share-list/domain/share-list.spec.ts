import { firstValueFrom, NEVER, type Observable, of, throwError, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { SavedPlace, SharedList } from '../../../domain/place-lists';
import { type ListLink, type ReadLink, type Received, receiveLink, shareList } from './share-list';

const LOUVRE: SavedPlace = { id: 'paris-0001', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };
const RODIN: SavedPlace = {
  id: 'N42',
  name: 'Musée Rodin',
  coordinates: { longitude: 2.3158, latitude: 48.8553 },
  kind: 'museum',
  address: { postalCode: '75007', addressLocality: 'Paris', addressCountry: 'FR' }
};
const MUSEUMS: SharedList = { name: 'Musées', icon: 'book', colour: '#2A5BD7', places: [LOUVRE, RODIN] };

const linkWritten = async (list: SharedList, known: readonly SavedPlace[]): Promise<ListLink | undefined> => {
  const written: ListLink[] = [];
  await firstValueFrom(
    shareList({
      knownPlaces: () => of(known),
      writeLink: (link) => {
        written.push(link);
        return of(`#list=${link.name}`);
      }
    })(of(list))
  );
  return written.at(0);
};

const receivedFrom = (
  readLink: ReadLink,
  known: () => Observable<readonly SavedPlace[]> = () => of([LOUVRE])
): Promise<Received> => firstValueFrom(receiveLink({ knownPlaces: known, readLink, readTransfer: () => of(undefined) })());

describe('sharing a list', () => {
  it('sends a place of the app by its identifier and a place found online whole', async () => {
    expect(await linkWritten(MUSEUMS, [LOUVRE])).toStrictEqual({ ...MUSEUMS, places: [{ id: 'paris-0001' }, RODIN] });
  });

  it('sends only what a saved place holds', async () => {
    expect((await linkWritten({ ...MUSEUMS, places: [{ ...RODIN, ...{ fame: 2 } }] }, []))?.places).toStrictEqual([RODIN]);
  });

  it('gives the link written', async () => {
    expect(
      await firstValueFrom(
        shareList({ knownPlaces: () => of([]), writeLink: (link) => of(`#list=${link.name}`) })(of(MUSEUMS)).pipe(toArray())
      )
    ).toStrictEqual(['#list=Musées']);
  });
});

describe('receiving a list', () => {
  it('finds the places sent by their identifier', async () => {
    expect(await receivedFrom(() => of({ ...MUSEUMS, places: [{ id: 'paris-0001' }, RODIN] }))).toStrictEqual<Received>({
      kind: 'received',
      list: MUSEUMS
    });
  });

  it('keeps only what a saved place holds', async () => {
    expect(
      await receivedFrom(
        () => of({ ...MUSEUMS, places: [{ id: 'paris-0001' }] }),
        () => of([{ ...LOUVRE, ...{ fame: 4 } }])
      )
    ).toStrictEqual<Received>({ kind: 'received', list: { ...MUSEUMS, places: [LOUVRE] } });
  });

  it('leaves behind the note a link would bring', async () => {
    expect(await receivedFrom(() => of({ ...MUSEUMS, places: [{ ...RODIN, note: 'Le jardin' }] }))).toStrictEqual({
      kind: 'received',
      list: { ...MUSEUMS, places: [RODIN] }
    });
  });

  it('does not load the places of the app when every place is whole', async () => {
    expect(
      await receivedFrom(
        () => of({ ...MUSEUMS, places: [RODIN] }),
        () => NEVER
      )
    ).toStrictEqual<Received>({
      kind: 'received',
      list: { ...MUSEUMS, places: [RODIN] }
    });
  });

  it('receives nothing from a page without a list', async () => {
    expect(await receivedFrom(() => of(undefined))).toStrictEqual<Received>({ kind: 'none' });
  });

  it('refuses a link that cannot be read', async () => {
    expect(await receivedFrom(() => throwError(() => new Error('Cut.')))).toStrictEqual<Received>({
      kind: 'incomplete',
      link: 'list'
    });
  });

  it('refuses a link with a place the app does not know', async () => {
    expect(
      await receivedFrom(() => of({ ...MUSEUMS, places: [{ id: 'paris-0001' }, { id: 'paris-0002' }] }))
    ).toStrictEqual<Received>({ kind: 'incomplete', link: 'list' });
  });

  it('refuses a link when the places of the app cannot be loaded', async () => {
    expect(
      await receivedFrom(
        () => of({ ...MUSEUMS, places: [{ id: 'paris-0001' }] }),
        () => throwError(() => new Error('Offline.'))
      )
    ).toStrictEqual<Received>({ kind: 'incomplete', link: 'list' });
  });
});
