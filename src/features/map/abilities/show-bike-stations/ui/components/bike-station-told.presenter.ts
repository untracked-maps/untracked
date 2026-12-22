import { m } from '#i18n/messages';
import { getLocale } from '#i18n/runtime';
import type { TouchedStation } from '../../domain/show-bike-stations';

type ToldStation = {
  readonly text: string;
  readonly open: string;
  readonly url: string;
};

type Words = Readonly<Record<'one' | 'many', (counted: { readonly count: number }) => string>>;

const BIKES: Words = { one: m.directions_rental_bikes_one, many: m.directions_rental_bikes_many };

const ONLY_BIKES: Words = { one: m.bike_station_available_one, many: m.bike_station_available_many };

const ELECTRIC: Words = { one: m.directions_rental_electric_one, many: m.directions_rental_electric_many };

const DOCKS: Words = { one: m.directions_rental_docks_one, many: m.directions_rental_docks_many };

const counted = (words: Words, count: number): string =>
  words[new Intl.PluralRules(getLocale()).select(count) === 'one' ? 'one' : 'many']({ count });

const told = (words: Words, count: number | undefined, before = ''): string =>
  count === undefined ? '' : `${before}${counted(words, count)}`;

const countsOf = ({ vehicles, electric, docks }: TouchedStation['station']): string =>
  electric === undefined && docks === undefined
    ? counted(ONLY_BIKES, vehicles)
    : `${counted(BIKES, vehicles)}${told(ELECTRIC, electric)}${told(DOCKS, docks, ' · ')}`;

const bikeStationTold = ({ station, network }: TouchedStation): ToldStation => ({
  text: station.renting
    ? m.bike_station_told({ name: station.name, counts: countsOf(station) })
    : m.bike_station_not_renting({ name: station.name }),
  open: m.directions_rental_open({ service: network.name }),
  url: network.url
});

export { bikeStationTold };
