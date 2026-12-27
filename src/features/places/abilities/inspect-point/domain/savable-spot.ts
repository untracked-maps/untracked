import type { Coordinates, InspectedSpot, LocatedSpot, PostalAddress, SharedSpot } from './inspect-point';

type SavableSpot = {
  readonly id: string;
  readonly name: string;
  readonly coordinates: Coordinates;
  readonly kind?: string;
  readonly address?: PostalAddress;
};

type StreetOf = (address: PostalAddress) => string | undefined;

type SavedOpeners<Saved> = {
  readonly inspect: (spot: Coordinates) => void;
  readonly locate: (located: LocatedSpot) => void;
  readonly share: (shared: SharedSpot) => void;
  readonly place: (saved: Saved) => void;
};

const DECIMALS = 5;

const STREET_KINDS: ReadonlySet<string | undefined> = new Set(['address', 'street']);

const rounded = (degrees: number): number => Number(degrees.toFixed(DECIMALS));

const positionOf = ({ latitude, longitude }: Coordinates): string => `${rounded(latitude)}, ${rounded(longitude)}`;

const spotIdOf = (spot: Coordinates): string => `spot:${positionOf(spot).replace(' ', '')}`;

const addressedOf = (
  id: string,
  coordinates: Coordinates,
  address: PostalAddress,
  streetOf: StreetOf
): SavableSpot | undefined => {
  const name = streetOf(address);
  const kind = address.houseNumber === undefined ? 'street' : 'address';
  return name === undefined ? undefined : { id, name, coordinates, kind, address };
};

const savableSpotOf = (inspected: InspectedSpot, streetOf: StreetOf): SavableSpot | undefined => {
  if (inspected.kind === 'none' || inspected.kind === 'looking') {
    return;
  }
  const { spot: coordinates, shared } = inspected;
  const id = spotIdOf(coordinates);
  const addressed = inspected.kind === 'address' ? { address: inspected.address } : {};
  if (shared !== undefined && (shared.name !== undefined || shared.outside)) {
    return { id, name: shared.name ?? positionOf(coordinates), coordinates, kind: 'shared-spot', ...addressed };
  }
  return inspected.kind === 'address'
    ? addressedOf(id, coordinates, inspected.address, streetOf)
    : { id, name: positionOf(coordinates), coordinates, kind: 'spot' };
};

const savedOpened =
  <Saved extends SavableSpot>({ inspect, locate, share, place }: SavedOpeners<Saved>) =>
  (saved: Saved): void => {
    const { name, kind, coordinates: spot, address } = saved;
    if (kind === 'spot') {
      inspect(spot);
    } else if (kind === 'shared-spot') {
      share({ spot, name });
    } else if (STREET_KINDS.has(kind) && address !== undefined) {
      locate({ spot, address });
    } else {
      place(saved);
    }
  };

export { type SavableSpot, savableSpotOf, savedOpened };
