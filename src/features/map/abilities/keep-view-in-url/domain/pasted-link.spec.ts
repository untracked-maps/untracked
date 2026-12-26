import { from, lastValueFrom, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Pasted, pastedInUrl } from './pasted-link';

const VIEW = { center: { longitude: 2.29, latitude: 48.85 }, zoom: 17 };

const pasted = (...fragments: readonly string[]): Promise<readonly Pasted[]> =>
  lastValueFrom(
    pastedInUrl({ readPasted: () => from(fragments), opensElsewhere: (fragment) => fragment.includes('to=') })().pipe(toArray())
  );

describe('a link pasted while the app is open', () => {
  it('opens the place it names, on its view', async () => {
    expect(await pasted('map=17/48.85/2.29&place=flore')).toEqual([
      {
        fragment: 'map=17/48.85/2.29&place=flore',
        opens: true,
        link: { kind: 'place', id: 'flore', at: VIEW.center },
        view: VIEW
      }
    ]);
  });

  it('opens the spot it marks, on its view', async () => {
    expect(await pasted('map=17/48.85/2.29&point=1')).toEqual([
      { fragment: 'map=17/48.85/2.29&point=1', opens: true, link: { kind: 'point', at: VIEW.center }, view: VIEW }
    ]);
  });

  it('opens what another feature reads in it', async () => {
    expect(await pasted('from=position&to=somewhere')).toEqual([{ fragment: 'from=position&to=somewhere', opens: true }]);
  });

  it('opens nothing for a view alone, which only moves the map', async () => {
    expect(await pasted('map=17/48.85/2.29')).toEqual([{ fragment: 'map=17/48.85/2.29', opens: false, view: VIEW }]);
  });

  it('opens nothing when it cannot be read', async () => {
    expect(await pasted('map=99/48.85/2.29&point=1')).toEqual([{ fragment: 'map=99/48.85/2.29&point=1', opens: false }]);
  });

  it('is followed each time, even the same twice', async () => {
    expect((await pasted('place=flore', 'place=lune', 'place=flore')).map(({ fragment }) => fragment)).toEqual([
      'place=flore',
      'place=lune',
      'place=flore'
    ]);
  });
});
