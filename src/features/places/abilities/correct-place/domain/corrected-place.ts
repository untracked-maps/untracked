import { catchError, concatMap, filter, map, type Observable, of, startWith, switchMap, take } from 'rxjs';
import {
  type Correcting,
  type Correction,
  type CorrectPlacePorts,
  HOURS_TAG,
  type Place,
  recentOf,
  TERRACE_TAG
} from './correct-place';
import type { Lines, StreetAddress } from './typed-lines';

type CorrectedPorts = Pick<CorrectPlacePorts, 'keptCorrection' | 'now'>;

type Opened<Sheet, Opening extends Place> = {
  readonly placeOf: (sheet: Sheet) => Opening | undefined;
  readonly withPlace: (sheet: Sheet, place: Opening) => Sheet;
};

type CorrectedInputs<Sheet> = {
  readonly sheets: Observable<Sheet>;
  readonly changed: Observable<string>;
};

const addressWith = (address: NonNullable<Place['address']>, { houseNumber, street }: StreetAddress): Place['address'] => {
  const { houseNumber: _, ...rest } = address;
  return houseNumber === undefined ? { ...rest, street } : { ...rest, houseNumber, street };
};

const tagsWith = ({ terrace, wheelchair, openingHours }: Lines, tags: Place['tags']): Place['tags'] =>
  terrace === undefined && wheelchair === undefined && openingHours === undefined
    ? tags
    : {
        ...tags,
        ...(terrace === undefined ? {} : { [TERRACE_TAG]: terrace }),
        ...(wheelchair === undefined ? {} : { wheelchair }),
        ...(openingHours === undefined ? {} : { [HOURS_TAG]: openingHours })
      };

const correctedPlace = <Opening extends Place>(place: Opening, correction: Correction | undefined, now: Date): Opening => {
  const changes = recentOf(correction, now);
  const tags = tagsWith(changes, place.tags);
  return {
    ...place,
    ...(changes.name === undefined ? {} : { name: changes.name }),
    ...(changes.address === undefined || place.address === undefined
      ? {}
      : { address: addressWith(place.address, changes.address) }),
    ...(changes.website === undefined ? {} : { website: changes.website }),
    ...(changes.phone === undefined ? {} : { phone: changes.phone }),
    ...(tags === undefined ? {} : { tags })
  };
};

const correctedSheets =
  <Sheet, Opening extends Place>({ keptCorrection, now }: CorrectedPorts, { placeOf, withPlace }: Opened<Sheet, Opening>) =>
  ({ sheets, changed }: CorrectedInputs<Sheet>): Observable<Sheet> =>
    sheets.pipe(
      switchMap((sheet) => {
        const place = placeOf(sheet);
        return place === undefined
          ? of(sheet)
          : changed.pipe(
              filter((id) => id === place.id),
              startWith(place.id),
              switchMap(() =>
                keptCorrection(place.id).pipe(
                  take(1),
                  catchError(() => of(undefined))
                )
              ),
              map((kept) => withPlace(sheet, correctedPlace(place, kept, now())))
            );
      })
    );

const sentOf = (correcting: Correcting): readonly string[] => (correcting.status === 'sent' ? [correcting.id] : []);

const correctedPlaces = (correcting: Observable<Correcting>): Observable<string> => correcting.pipe(concatMap(sentOf));

export { correctedPlace, correctedPlaces, correctedSheets };
