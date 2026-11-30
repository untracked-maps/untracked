import type { LocaleDefinition } from '@faker-js/faker';
import type { FakePlace } from './fake-place';

type FakeCoordinates = FakePlace['coordinates'];

type FakePlaceBeyond = Pick<FakePlace, 'id' | 'name' | 'kind' | 'coordinates' | 'fame'>;

type FakeDistrictOfZone = {
  readonly name: string;
  readonly postcode: string;
  readonly coordinates: FakeCoordinates;
};

type FakeBox = {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
};

type FakeZone = {
  readonly id: string;
  readonly city: string;
  readonly country: string;
  readonly region: string;
  readonly timeZone: string;
  readonly locale: readonly LocaleDefinition[];
  readonly bounds: FakeBox;
  readonly streetViewBox: FakeBox;
  readonly postcodes: readonly string[];
  readonly landmarks: readonly FakePlace[];
  readonly transitStations: readonly FakePlace[];
  readonly beyond: readonly FakePlaceBeyond[];
  readonly districts: readonly FakeDistrictOfZone[];
};

export type { FakeBox, FakeDistrictOfZone, FakePlaceBeyond, FakeZone };
