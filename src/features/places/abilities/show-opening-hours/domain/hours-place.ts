import type { HoursPlace } from './show-opening-hours';

type Zone = {
  readonly region: string;
  readonly timeZone: string;
};

type OpenedPlace = {
  readonly id: string;
  readonly kind?: string;
  readonly tags?: Readonly<Partial<Record<string, string>>>;
  readonly address?: { readonly addressCountry: string };
  readonly coordinates: { readonly longitude: number; readonly latitude: number };
};

const hoursPlaceOf =
  ({ region, timeZone }: Zone) =>
  (place: OpenedPlace | undefined): HoursPlace | undefined => {
    if (place === undefined) {
      return undefined;
    }
    const { id, kind, tags, address, coordinates } = place;
    const openingHours = tags?.['opening_hours'];
    return {
      id,
      ...(kind === undefined ? {} : { kind }),
      ...(openingHours === undefined ? {} : { openingHours }),
      where: { coordinates, timeZone, ...(address === undefined ? {} : { country: { code: address.addressCountry, region } }) }
    };
  };

export { hoursPlaceOf, type Zone };
