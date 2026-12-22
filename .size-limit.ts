import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import type { SizeLimitConfig } from 'size-limit';
import type { Manifest } from 'vite';
import { missingChunks, onDemandChunks, startUpChunks } from '#libraries/chunk-loading/chunk-loading';

const BUILD = 'build';

const CHUNKS = `${BUILD}/_app/immutable/chunks`;

const VITE_MANIFEST = '.svelte-kit/output/client/.vite/manifest.json';

const MAPLIBRE_MARKER = 'maplibregl-canvas';

const OPENING_HOURS_MARKER = 'opening-hours/opening_hours.js';

const LEAN_QR_MARKER = 'lean-qr error';

const ARGON2_MARKER = 'must be at least 8*p bytes';

const JOSE_MARKER = 'JWE Protected Header';

const FFLATE_MARKER = 'invalid zip data';

const D3_DSV_MARKER = '] || ""';

const PHONE_MARKER = 'INVALID_COUNTRY';

type Measured = { readonly path: string; readonly size: number };

const chunksHolding = (marker: string): readonly string[] => {
  const paths = readdirSync(CHUNKS)
    .map((file) => `${CHUNKS}/${file}`)
    .filter((path) => readFileSync(path, 'utf8').includes(marker));
  if (paths.length === 0) {
    throw new Error(`No chunk of ${CHUNKS} holds ${marker}: build first, or find the library's new marker`);
  }
  return paths;
};

const filesUnder = (folder: string): readonly string[] =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => `${entry.parentPath}/${entry.name}`);

const measured = (path: string): Measured => ({ path, size: gzipSync(readFileSync(path)).length });

const heavier = (one: Measured, other: Measured): Measured => (other.size > one.size ? other : one);

const heaviestFileUnder = (folder: string): string => {
  const [first, ...others] = filesUnder(folder).map(measured);
  if (first === undefined) {
    throw new Error(`No file under ${folder}: build first`);
  }
  return others.reduce(heavier, first).path;
};

const everyChunkDescribed = (read: Manifest): Manifest => {
  const missing = missingChunks(read);
  if (missing.length > 0) {
    throw new Error(`${VITE_MANIFEST} does not describe ${missing.join(', ')}: no cap would count them`);
  }
  return read;
};

const manifest: Manifest = everyChunkDescribed(JSON.parse(readFileSync(VITE_MANIFEST, 'utf8')));

const inBuild = (file: string): string => `${BUILD}/${file}`;

const mapLibreChunks: readonly string[] = chunksHolding(MAPLIBRE_MARKER);

const openingHoursChunks: readonly string[] = chunksHolding(OPENING_HOURS_MARKER);

const leanQrChunks: readonly string[] = chunksHolding(LEAN_QR_MARKER);

const argon2Chunks: readonly string[] = chunksHolding(ARGON2_MARKER);

const joseChunks: readonly string[] = chunksHolding(JOSE_MARKER);

const fflateChunks: readonly string[] = chunksHolding(FFLATE_MARKER);

const d3DsvChunks: readonly string[] = chunksHolding(D3_DSV_MARKER);

const phoneChunks: readonly string[] = chunksHolding(PHONE_MARKER);

const libraryChunks: readonly string[] = [
  ...mapLibreChunks,
  ...openingHoursChunks,
  ...leanQrChunks,
  ...argon2Chunks,
  ...joseChunks,
  ...fflateChunks,
  ...d3DsvChunks,
  ...phoneChunks
];

const appChunks = (files: readonly string[]): string[] => files.map(inBuild).filter((path) => !libraryChunks.includes(path));

const config: SizeLimitConfig = [
  { name: 'MapLibre, at start-up', path: [...mapLibreChunks], limit: '292 kB', gzip: true },
  { name: 'The opening-hours library, preloaded at start-up', path: [...openingHoursChunks], limit: '115 kB', gzip: true },
  { name: 'The rest of the code at start-up', path: appChunks(startUpChunks(manifest)), limit: '184.542 kB', gzip: true },
  { name: 'The QR code library, loaded on demand', path: [...leanQrChunks], limit: '2.1 kB', gzip: true },
  { name: 'The key derivation library, loaded on demand', path: [...argon2Chunks], limit: '5.7 kB', gzip: true },
  { name: 'The JSON Web Encryption library, loaded on demand', path: [...joseChunks], limit: '9.2 kB', gzip: true },
  { name: 'The ZIP library, loaded on demand', path: [...fflateChunks], limit: '2.8 kB', gzip: true },
  { name: 'The CSV library, loaded on demand', path: [...d3DsvChunks], limit: '1.1 kB', gzip: true },
  { name: 'The phone number library, loaded on demand', path: [...phoneChunks], limit: '30 kB', gzip: true },
  { name: 'The code loaded on demand', path: appChunks(onDemandChunks(manifest)), limit: '245.425 kB', gzip: true },
  { name: 'The places file', path: [`${BUILD}/data/places.json`], limit: '78 kB', gzip: true },
  { name: 'The details of the places', path: [`${BUILD}/data/place-details.json`], limit: '60.738 kB', gzip: true },
  { name: 'The addresses', path: [`${BUILD}/data/addresses.json`], limit: '37 kB', gzip: true },
  { name: 'The districts', path: [`${BUILD}/data/districts.json`], limit: '2 kB', gzip: true },
  { name: 'The heaviest station', path: [heaviestFileUnder(`${BUILD}/data/stations`)], limit: '1 kB', gzip: true },
  { name: 'The heaviest street view', path: [heaviestFileUnder(`${BUILD}/data/panoramax`)], limit: '1 kB', gzip: true },
  { name: 'The heaviest glyph range', path: [heaviestFileUnder(`${BUILD}/glyphs`)], limit: '74 kB', gzip: true },
  { name: 'The heaviest sprite file', path: [heaviestFileUnder(`${BUILD}/sprites`)], limit: '15 kB', gzip: true }
];

export default config;
