import { defer, type Observable, of } from 'rxjs';
import { keepIfPossible } from '#libraries/keep-if-possible/keep-if-possible';
import { COLOURS, type Colour } from '../../domain/colour';

type DeviceStorage = Pick<Storage, 'getItem' | 'setItem'>;

type DeviceColour = {
  readonly keptColour: () => Observable<Colour>;
  readonly keepColour: (colour: Colour) => Observable<unknown>;
};

const COLOUR_KEY = 'untracked-position-colour';

const colourIn = (local: DeviceStorage): Colour => COLOURS.find((colour) => colour === local.getItem(COLOUR_KEY)) ?? 'classic';

const deviceColour = (local: DeviceStorage): DeviceColour => ({
  keptColour: () => defer(() => of(colourIn(local))),
  keepColour: (colour) =>
    defer(() => {
      keepIfPossible(local, COLOUR_KEY, colour);
      return of(colour);
    })
});

export { deviceColour };
