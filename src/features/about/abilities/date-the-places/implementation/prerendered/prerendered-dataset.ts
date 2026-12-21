import { defer, map, type Observable } from 'rxjs';
import type { Dataset, LoadDataset } from '../../domain/date-the-places';

type FetchFile = (url: string) => Promise<Response>;

type Fields = Readonly<Record<string, unknown>>;

const DAY_LENGTH = 10;

const isFields = (value: unknown): value is Fields => value instanceof Object;

const calendarDay = (time: number): string | undefined =>
  Number.isNaN(time) ? undefined : new Date(time).toISOString().slice(0, DAY_LENGTH);

const isDay = (value: unknown): value is string => typeof value === 'string' && calendarDay(Date.parse(value)) === value;

const datasetIn = (file: unknown): Dataset => {
  if (!(isFields(file) && file['@type'] === 'Dataset')) {
    throw new Error('The file of the places describes no Dataset.');
  }
  const { dateModified } = file;
  return isDay(dateModified) ? { '@type': 'Dataset', dateModified } : { '@type': 'Dataset' };
};

const contentOf = async (response: Response): Promise<unknown> => {
  if (!response.ok) {
    throw new Error(`The file of the places answered ${response.status}.`);
  }
  return await response.json();
};

const prerenderedDataset =
  (fetchFile: FetchFile, url: string): LoadDataset =>
  (): Observable<Dataset> =>
    defer(async () => contentOf(await fetchFile(url))).pipe(map(datasetIn));

export { prerenderedDataset };
