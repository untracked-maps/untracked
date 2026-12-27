import { filter, map, type Observable } from 'rxjs';
import { type Found, isAddress, isSpot } from '../../../domain/found';
import type { Coordinates, PostalAddress } from '../../../domain/place';

type Chosen = Pick<Found, 'kind' | 'coordinates'>;

const isDistrict = ({ kind }: Chosen): boolean => kind === 'district';

const addressesChosenAt = (chosen$: Observable<Chosen>): Observable<Coordinates> =>
  chosen$.pipe(
    filter((chosen) => isSpot(chosen) || (isAddress(chosen) && !isDistrict(chosen))),
    map(({ coordinates }) => coordinates)
  );

type ChoiceOrigin = 'search' | 'kind list';

type ChosenResult = Pick<Found, 'id' | 'name' | 'coordinates'> & {
  readonly kind: string;
  readonly address?: PostalAddress;
};

type ChosenPlace = ChosenResult & { readonly address: PostalAddress };

type ChosenOpeners = {
  readonly spot: (located: { readonly spot: Coordinates; readonly address: PostalAddress }) => void;
  readonly shared: (shared: { readonly spot: Coordinates; readonly name: string }) => void;
  readonly district: (district: {
    readonly name: string;
    readonly postalCode: string;
    readonly addressLocality: string;
    readonly coordinates: Coordinates;
  }) => void;
  readonly place: (opening: { readonly id: string; readonly from: ChoiceOrigin; readonly known: ChosenPlace }) => void;
};

const STREET_KINDS: ReadonlySet<string> = new Set(['address', 'street']);

const chosenOpened =
  (openers: ChosenOpeners) =>
  ({ id, name, kind, address, coordinates }: ChosenResult, from: ChoiceOrigin): void => {
    if (address === undefined || kind === 'shared-spot') {
      openers.shared({ spot: coordinates, name });
    } else if (STREET_KINDS.has(kind)) {
      openers.spot({ spot: coordinates, address });
    } else if (kind === 'district') {
      openers.district({ name, postalCode: address.postalCode, addressLocality: address.addressLocality, coordinates });
    } else {
      openers.place({ id, from, known: { id, name, kind, address, coordinates } });
    }
  };

export { addressesChosenAt, type ChoiceOrigin, chosenOpened };
