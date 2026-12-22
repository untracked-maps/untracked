import { firstValueFrom, map } from 'rxjs';
import { expect, it } from 'vitest';
import { FAKE_BIKE_AREA, fakeBikeNetwork } from './fake-bike-network';

it('gives the network, its site and all its stations', async () => {
  const summary = fakeBikeNetwork().pipe(map(({ name, url, stations }) => [name, url, stations.length]));
  expect(await firstValueFrom(summary)).toEqual(['Vélib’', 'https://www.velib-metropole.fr/', 1260]);
});

it('has every station within its area', async () => {
  const { west, south, east, north } = FAKE_BIKE_AREA;
  const { stations } = await firstValueFrom(fakeBikeNetwork());
  const outside = stations.filter(
    ({ at: { longitude, latitude } }) => longitude < west || longitude > east || latitude < south || latitude > north
  );
  expect(outside).toEqual([]);
});
