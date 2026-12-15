import { type DataTable, Given } from '@cucumber/cucumber';
import { map, type Observable } from 'rxjs';
import type { Itinerary, Plan, Step, Turn } from './domain/itinerary';
import type { Coordinates } from './domain/trip';

type TurnsWorld = { turns?: readonly Step[] };

const TURNED_AT: Coordinates = { longitude: 2.35, latitude: 48.85 };

const TURNS: readonly Turn[] = ['depart', 'left', 'right'];

const turnOf = (turn: string): Turn => TURNS.find((each) => each === turn) ?? 'depart';

const turnedWith =
  (steps: readonly Step[]) =>
  ({ legs: [first, ...others], ...rest }: Itinerary): Itinerary => ({ ...rest, legs: [{ ...first, steps }, ...others] });

const turnsOr =
  (world: TurnsWorld, plan: Plan): Plan =>
  (from, to, mode, query): Observable<readonly Itinerary[]> => {
    const { turns } = world;
    const planned = plan(from, to, mode, query);
    return turns === undefined || mode !== 'walk' ? planned : planned.pipe(map((routes) => routes.map(turnedWith(turns))));
  };

Given('the routes on foot turn:', function theRoutesOnFootTurn(this: TurnsWorld, table: DataTable) {
  this.turns = table.hashes().map(({ turn = '', metres }) => ({ turn: turnOf(turn), distance: Number(metres), at: TURNED_AT }));
});

export { type TurnsWorld, turnsOr };
