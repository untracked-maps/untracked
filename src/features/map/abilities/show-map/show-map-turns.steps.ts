import { Given, When } from '@cucumber/cucumber';
import { BehaviorSubject, defer, EMPTY, lastValueFrom, of, take } from 'rxjs';
import { type FramingInputs, frameMap } from './domain/frame-map';
import type { MapMeasures } from './domain/map-measures';
import type { MapWorld } from './show-map.steps';

type TurningWorld = MapWorld & { turned: MapMeasures };

const lastMoveOf = async (world: TurningWorld, framing: Partial<FramingInputs>): Promise<void> => {
  const screen = new BehaviorSubject(world.measures);
  const turns = defer(() => {
    screen.next(world.turned);
    return of('turned');
  });
  world.move = await lastValueFrom(
    frameMap({ measure: () => screen.pipe(take(1)), turns: () => turns })({
      placesOpened: EMPTY,
      districtsOpened: EMPTY,
      placesListed: EMPTY,
      ...framing
    })
  );
};

Given(
  'the turned screen is {int} by {int} pixels, with a side panel ending {int} pixels from the left',
  function theTurnedScreenIs(this: TurningWorld, width: number, height: number, end: number) {
    this.turned = { ...this.measures, width, height, sheet: { layout: 'side', width: end, end } };
  }
);

When(
  'a place opens at {float}, {float}, then the screen turns',
  async function aPlaceOpensThenTheScreenTurns(this: TurningWorld, latitude: number, longitude: number) {
    await lastMoveOf(this, { placesOpened: of({ longitude, latitude }) });
  }
);

When(
  'the visitor touches {float}, {float}, then turns the screen',
  async function theVisitorTouchesThenTurns(this: TurningWorld, latitude: number, longitude: number) {
    await lastMoveOf(this, { spotsTouched: of({ longitude, latitude }) });
  }
);
