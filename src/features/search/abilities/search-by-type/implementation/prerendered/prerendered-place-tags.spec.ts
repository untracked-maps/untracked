import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import { prerenderedPlaceTags } from './prerendered-place-tags';

const CAFE: Place = {
  id: 'cafe',
  name: 'Café Soleil',
  kind: 'cafe',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.35, latitude: 48.85 },
  fame: 0
};

const answering =
  (content: unknown, status = 200) =>
  async (): Promise<Response> =>
    new Response(JSON.stringify(content), { status });

const SEATING = Object.fromEntries([['outdoor_seating', 'yes']]);

const tagsRead = async (fetchDetails: () => Promise<Response>): Promise<Place['tags']> =>
  (await firstValueFrom(prerenderedPlaceTags(() => of([CAFE]), fetchDetails)()))[0]?.tags;

describe('the tags of the places listed, read from the details file', () => {
  it('are those of the same place', async () => {
    expect(await tagsRead(answering([{ id: 'cafe', tags: SEATING }]))).toEqual(SEATING);
  });

  it('keep only texts', async () => {
    expect(await tagsRead(answering([{ id: 'cafe', tags: { ...SEATING, takeaway: 1 } }]))).toEqual(SEATING);
  });
});

describe('the tags of the places listed, when the details file says nothing of them', () => {
  it('are none for a place without details', async () => {
    expect(await tagsRead(answering([{ id: 'bar', tags: SEATING }]))).toBeUndefined();
  });

  it('are none for details without tags', async () => {
    expect(await tagsRead(answering([{ id: 'cafe', phone: '+33 1 99 00 00 00' }]))).toBeUndefined();
  });

  it('are none for details without id', async () => {
    expect(await tagsRead(answering([{ tags: SEATING }]))).toBeUndefined();
  });

  it('are none for a file that is not a list', async () => {
    expect(await tagsRead(answering({ cafe: SEATING }))).toBeUndefined();
  });

  it('are none when they are a text', async () => {
    expect(await tagsRead(answering([{ id: 'cafe', tags: 'yes' }]))).toBeUndefined();
  });

  it('are read for a place after an entry whose tags are null', async () => {
    expect(
      await tagsRead(
        answering([
          { id: 'bar', tags: null },
          { id: 'cafe', tags: SEATING }
        ])
      )
    ).toEqual(SEATING);
  });

  it('are none for an entry that is not an object', async () => {
    expect(await tagsRead(answering(['cafe']))).toBeUndefined();
  });

  it('are none when the details file cannot be reached', async () => {
    expect(await tagsRead(async () => await Promise.reject(new Error('offline')))).toBeUndefined();
  });

  it('are none when the details file answers an error', async () => {
    expect(await tagsRead(answering([{ id: 'cafe', tags: SEATING }], 500))).toBeUndefined();
  });
});

describe('the details file read for the tags', () => {
  it('is asked again for the next list once it was missed', async () => {
    const statuses = [503];
    const places = prerenderedPlaceTags(
      () => of([CAFE]),
      () => answering([{ id: 'cafe', tags: SEATING }], statuses.shift())()
    );
    await firstValueFrom(places());

    expect((await firstValueFrom(places()))[0]?.tags).toEqual(SEATING);
  });

  it('is read once for every list', async () => {
    const asked: string[] = [];
    const places = prerenderedPlaceTags(
      () => of([CAFE]),
      async () => {
        asked.push('details');
        return await answering([])();
      }
    );
    await firstValueFrom(places());
    await firstValueFrom(places());
    expect(asked).toEqual(['details']);
  });
});
