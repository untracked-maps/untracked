import { map, type Observable, startWith, withLatestFrom } from 'rxjs';

type Coordinates = {
  readonly longitude: number;
  readonly latitude: number;
};

type Press = 'touch' | 'long press';

type TouchedPlace = {
  readonly id: string;
  readonly name: string;
  readonly at: Coordinates;
};

type Touch = {
  readonly press: Press;
  readonly spot: Coordinates;
  readonly place?: TouchedPlace | undefined;
  readonly bikeStation?: string | undefined;
  readonly picking?: boolean;
  readonly directing?: boolean;
};

type TouchOutcome =
  | { readonly kind: 'tell bike station'; readonly id: string }
  | { readonly kind: 'open place'; readonly id: string }
  | { readonly kind: 'inspect spot'; readonly spot: Coordinates }
  | { readonly kind: 'close sheet' }
  | { readonly kind: 'take spot'; readonly spot: Coordinates }
  | { readonly kind: 'take place'; readonly name: string; readonly at: Coordinates }
  | { readonly kind: 'nothing' };

type TouchTheMapInputs = {
  readonly touched: Observable<Touch>;
  readonly sheetOpen: Observable<boolean>;
};

const taken = ({ spot, place }: Touch): TouchOutcome =>
  place === undefined ? { kind: 'take spot', spot } : { kind: 'take place', name: place.name, at: place.at };

const outcomeOf = ([touch, sheetOpen]: readonly [Touch, boolean]): TouchOutcome => {
  const { press, spot, place, bikeStation, picking, directing } = touch;
  if (press === 'touch' && bikeStation !== undefined) {
    return { kind: 'tell bike station', id: bikeStation };
  }
  if (picking === true) {
    return taken(touch);
  }
  if (directing === true) {
    return { kind: 'nothing' };
  }
  if (place !== undefined) {
    return { kind: 'open place', id: place.id };
  }
  return press === 'touch' && sheetOpen ? { kind: 'close sheet' } : { kind: 'inspect spot', spot };
};

const touchTheMap = ({ touched, sheetOpen }: TouchTheMapInputs): Observable<TouchOutcome> =>
  touched.pipe(withLatestFrom(sheetOpen.pipe(startWith(false))), map(outcomeOf));

export { type Coordinates, type Press, type Touch, type TouchedPlace, type TouchOutcome, touchTheMap };
