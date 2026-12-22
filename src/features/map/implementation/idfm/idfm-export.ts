type FetchFile = (url: string) => Promise<Response>;

type Position = readonly [number, number];

type Trace = {
  readonly properties: object;
  readonly path: readonly Position[];
};

const DATASETS = 'https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets';

const isPosition = (value: unknown): value is Position =>
  Array.isArray(value) && typeof value[0] === 'number' && typeof value[1] === 'number';

const pathOf = (geometry: unknown): readonly Position[] =>
  geometry instanceof Object &&
  'type' in geometry &&
  geometry.type === 'LineString' &&
  'coordinates' in geometry &&
  Array.isArray(geometry.coordinates) &&
  geometry.coordinates.every(isPosition)
    ? geometry.coordinates.map(([longitude, latitude]: Position): Position => [longitude, latitude])
    : [];

const tracesOf = (feature: unknown): readonly Trace[] => {
  const path = feature instanceof Object && 'geometry' in feature ? pathOf(feature.geometry) : [];
  return path.length > 1 && feature instanceof Object && 'properties' in feature && feature.properties instanceof Object
    ? [{ properties: feature.properties, path }]
    : [];
};

const tracesIn = (file: unknown): readonly Trace[] =>
  file instanceof Object && 'features' in file && Array.isArray(file.features) ? file.features.flatMap(tracesOf) : [];

const tracesFrom = async (fetchFile: FetchFile, dataset: string, query: string): Promise<readonly Trace[]> => {
  const response = await fetchFile(`${DATASETS}/${dataset}/exports/geojson?${query}`);
  if (!response.ok) {
    throw new Error(`Île-de-France Mobilités answered ${response.status}.`);
  }
  return tracesIn(await response.json());
};

export { type FetchFile, type Trace, tracesFrom };
