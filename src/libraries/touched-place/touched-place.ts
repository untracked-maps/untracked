type TouchedPlace = {
  readonly id: string;
  readonly name: string;
  readonly at: { readonly longitude: number; readonly latitude: number };
};

type Drawn = {
  readonly properties: Readonly<Record<string, unknown>>;
  readonly geometry: { readonly type: string; readonly coordinates?: unknown };
};

const pointOf = ({ type, coordinates }: Drawn['geometry']): readonly unknown[] =>
  type === 'Point' && Array.isArray(coordinates) ? coordinates : [];

const touchedPlaceOf = ({ properties, geometry }: Drawn): TouchedPlace | undefined => {
  const [longitude, latitude] = pointOf(geometry);
  return typeof longitude === 'number' && typeof latitude === 'number'
    ? { id: String(properties['id']), name: String(properties['name']), at: { longitude, latitude } }
    : undefined;
};

export { type TouchedPlace, touchedPlaceOf };
