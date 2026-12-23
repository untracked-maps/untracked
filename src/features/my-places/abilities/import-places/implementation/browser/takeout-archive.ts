import { defer, type Observable } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import type { Takeout, TakeoutFile } from '../../domain/import-places';
import { isTakeoutEntry, type ParseRows, type TakeoutEntry, takeoutOf } from './takeout-files';

type EntryInfo = { readonly name: string; readonly originalSize: number };

type Unzip = (
  data: Uint8Array,
  options: { readonly filter: (entry: EntryInfo) => boolean }
) => Readonly<Record<string, Uint8Array>>;

type Readers = { readonly unzip: Unzip; readonly parseRows: ParseRows };

const ZIP_SIGNATURE = 'PK';

const MOST_ENTRIES = 10_000;

const LARGEST_CONTENT_IN_BYTES = 100_000_000;

const NOT_AN_EXPORT = 'Not an export.';

const decoded = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);

const isZip = (bytes: Uint8Array): boolean => decoded(bytes.subarray(0, ZIP_SIGNATURE.length)) === ZIP_SIGNATURE;

const refused = (): never => {
  throw new Error(NOT_AN_EXPORT);
};

const keptIn =
  (totals: number[]) =>
  ({ name, originalSize }: EntryInfo): boolean => {
    if (!isTakeoutEntry(name)) {
      return false;
    }
    const total = (totals.at(-1) ?? 0) + originalSize;
    totals.push(total);
    return (totals.length <= MOST_ENTRIES && total <= LARGEST_CONTENT_IN_BYTES) || refused();
  };

const unzipped = (bytes: Uint8Array, unzip: Unzip): readonly TakeoutEntry[] =>
  Object.entries(unzip(bytes, { filter: keptIn([]) })).map(([name, content]) => ({ name, text: decoded(content) }));

const entriesOf =
  (unzip: Unzip) =>
  ({ name, bytes }: TakeoutFile): readonly TakeoutEntry[] => {
    if (isZip(bytes)) {
      return unzipped(bytes, unzip);
    }
    return isTakeoutEntry(name) ? [{ name, text: decoded(bytes) }] : refused();
  };

const takeoutIn = (files: readonly TakeoutFile[], { unzip, parseRows }: Readers): Takeout =>
  takeoutOf(files.flatMap(entriesOf(unzip)), parseRows);

const readers = async (): Promise<Readers> => {
  const [unzip, parseRows] = await Promise.all([
    whenOnline(() => import('fflate').then(({ unzipSync }) => unzipSync)),
    whenOnline(() => import('d3-dsv').then(({ csvParseRows }) => csvParseRows))
  ]);
  return { unzip, parseRows };
};

const takeoutRead = (files: readonly TakeoutFile[]): Observable<Takeout> =>
  defer(async () => takeoutIn(files, await readers()));

const takeoutFiles = (files: readonly File[]): Observable<readonly TakeoutFile[]> =>
  defer(() => Promise.all(files.map(async (file) => ({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) }))));

export { takeoutFiles, takeoutIn, takeoutRead };
