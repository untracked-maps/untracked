import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Dataset } from '../../domain/date-the-places';
import { prerenderedDataset } from './prerendered-dataset';

const URL = '/data/dataset.json';

const serving =
  (body: unknown, status = 200) =>
  (url: string): Promise<Response> =>
    Promise.resolve(url === URL ? Response.json(body, { status }) : new Response('', { status: 404 }));

const datasetServed = (body: unknown, status = 200): Promise<Dataset> =>
  firstValueFrom(prerenderedDataset(serving(body, status), URL)());

describe('the dataset of the places, read from the site', () => {
  it('gives the day the places were modified', async () => {
    await expect(
      datasetServed({ '@context': 'https://schema.org', '@type': 'Dataset', dateModified: '2026-12-14' })
    ).resolves.toEqual({ '@type': 'Dataset', dateModified: '2026-12-14' });
  });

  it.each([
    ['a time instead of a day', '2026-12-14T08:00:00Z'],
    ['a day with text before it', 'le 2026-12-14'],
    ['a number', 20_261_214],
    ['a month that does not exist', '2026-13-14'],
    ['a day that does not exist', '2026-02-30'],
    ['a day written without its zeros', '2026-1-1'],
    ['no day at all', 'mid-December']
  ])('gives no day for %s', async (_case, dateModified) => {
    await expect(datasetServed({ '@type': 'Dataset', dateModified })).resolves.toEqual({ '@type': 'Dataset' });
  });

  it.each([
    ['a value that is not an object', 'Dataset'],
    ['a value that is null', null],
    ['another type', { '@type': 'ItemList', dateModified: '2026-12-14' }]
  ])('refuses %s', async (_case, body) => {
    await expect(datasetServed(body)).rejects.toThrow('The file of the places describes no Dataset.');
  });

  it('fails when the site does not serve the file', async () => {
    await expect(datasetServed({ '@type': 'Dataset' }, 503)).rejects.toThrow('The file of the places answered 503.');
  });
});
