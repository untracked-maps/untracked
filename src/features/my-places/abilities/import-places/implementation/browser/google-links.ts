import type { Coordinates } from '../../../../domain/place-lists';

type Linked = { readonly coordinates?: Coordinates; readonly searched?: string };

const POSITION = /^(?<latitude>-?\d{1,2}(?:\.\d+)?),\s*(?<longitude>-?\d{1,3}(?:\.\d+)?)$/u;

const SEARCH_PATH = /^\/maps\/search\/(?<searched>[^/]+)\/?$/u;

const GOOGLE_HOST = /(?:^|\.)google\.(?:[a-z]{2,3}|(?:co|com)\.[a-z]{2})$/u;

const LONGEST_LATITUDE = 90;

const LONGEST_LONGITUDE = 180;

const isWithin = ({ latitude, longitude }: Coordinates): boolean =>
  Math.abs(latitude) <= LONGEST_LATITUDE && Math.abs(longitude) <= LONGEST_LONGITUDE;

const positionIn = (text: string): Coordinates | undefined => {
  const groups = POSITION.exec(text)?.groups;
  const coordinates =
    groups === undefined ? undefined : { latitude: Number(groups['latitude']), longitude: Number(groups['longitude']) };
  return coordinates !== undefined && isWithin(coordinates) ? coordinates : undefined;
};

const isGoogle = ({ hostname }: URL): boolean => GOOGLE_HOST.test(hostname);

const searchedIn = (url: URL): string | undefined => {
  const path = SEARCH_PATH.exec(url.pathname)?.groups?.['searched'];
  const query = path === undefined ? url.searchParams : new URLSearchParams(`q=${path.replaceAll('&', '%26')}`);
  return query.get('q') ?? undefined;
};

const linkedOf = (searched: string): Linked => {
  const coordinates = positionIn(searched);
  return coordinates === undefined ? { searched } : { coordinates };
};

const linked = (link: string): Linked => {
  const url = URL.parse(link);
  const searched = url !== null && isGoogle(url) ? searchedIn(url) : undefined;
  return searched === undefined || searched.trim() === '' ? {} : linkedOf(searched.trim());
};

export { linked };
