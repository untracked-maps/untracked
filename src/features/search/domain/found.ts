import type { Coordinates, Place, PostalAddress } from './place';

const ADDRESS_KINDS = ['address', 'street', 'district'] as const;

type AddressKind = (typeof ADDRESS_KINDS)[number];

type FoundAddress = {
  readonly id: string;
  readonly name: string;
  readonly kind: AddressKind;
  readonly address: PostalAddress;
  readonly coordinates: Coordinates;
};

type FoundSpot = {
  readonly id: string;
  readonly name: string;
  readonly kind: 'shared-spot';
  readonly address?: PostalAddress;
  readonly coordinates: Coordinates;
  readonly fame: number;
};

type Named = Place | FoundSpot;

type Found = Named | FoundAddress;

type FindFound = (query: string, reference: Coordinates, most?: number) => readonly Found[];

const KNOWN_ADDRESS_KINDS: ReadonlySet<string> = new Set(ADDRESS_KINDS);

const isAddress = ({ kind }: Pick<Found, 'kind'>): boolean => KNOWN_ADDRESS_KINDS.has(kind);

const isSpot = (found: Pick<Found, 'kind'>): boolean => found.kind === 'shared-spot';

const isPlace = (found: Found): found is Place => !(isAddress(found) || isSpot(found));

export { ADDRESS_KINDS, type FindFound, type Found, type FoundAddress, isAddress, isPlace, isSpot, type Named };
