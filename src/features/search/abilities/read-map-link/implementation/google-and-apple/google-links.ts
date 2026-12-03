import type { Coordinates } from '../../../../domain/place';
import type { MapLink } from '../../domain/map-link';
import { coordinatesIn, coordinatesOf, groupedCoordinates, namedLink, pointOf } from './link-parts';

const PLACE_POINT = /!3d(?<latitude>-?\d+(?:\.\d+)?)!4d(?<longitude>-?\d+(?:\.\d+)?)/u;

const VIEW = /\/maps\/@(?<latitude>-?\d+(?:\.\d+)?),(?<longitude>-?\d+(?:\.\d+)?),(?<zoom>\d+(?:\.\d+)?)z/u;

const PLACE_NAME = /\/maps\/place\/(?<name>[^/]+)/u;

const DEGREES =
  /^(?<latitude>\d+)°(?<latitudeMinutes>\d+)'(?<latitudeSeconds>\d+(?:\.\d+)?)"(?<north>[NS]) *(?<longitude>\d+)°(?<longitudeMinutes>\d+)'(?<longitudeSeconds>\d+(?:\.\d+)?)"(?<east>[EW])$/u;

const MINUTES_PER_DEGREE = 60;

const SECONDS_PER_DEGREE = 3600;

const decoded = (segment: string): string => String(new URLSearchParams(`n=${segment}`).get('n'));

const degreesOf = (degrees: string | undefined, minutes: string | undefined, seconds: string | undefined): number =>
  Number(degrees) + Number(minutes) / MINUTES_PER_DEGREE + Number(seconds) / SECONDS_PER_DEGREE;

const signed = (value: number, positive: boolean): number => (positive ? value : -value);

const degreesPoint = (text: string): Coordinates | undefined => {
  const groups = DEGREES.exec(text)?.groups;
  return groups === undefined
    ? undefined
    : coordinatesOf(
        signed(degreesOf(groups['latitude'], groups['latitudeMinutes'], groups['latitudeSeconds']), groups['north'] === 'N'),
        signed(degreesOf(groups['longitude'], groups['longitudeMinutes'], groups['longitudeSeconds']), groups['east'] === 'E')
      );
};

const searchedLink = (searched: string | null): MapLink | undefined => {
  const groups = coordinatesIn(searched);
  return groups === undefined ? namedLink(searched ?? undefined) : pointOf(groupedCoordinates(groups));
};

const googlePlace = (path: string): MapLink | undefined => {
  const segment = PLACE_NAME.exec(path)?.groups?.['name'];
  if (segment === undefined) {
    return undefined;
  }
  const name = decoded(segment);
  const [placeName = name] = name.split(',');
  return (
    pointOf(groupedCoordinates(PLACE_POINT.exec(path)?.groups), DEGREES.test(name) ? undefined : placeName.trim()) ??
    pointOf(degreesPoint(name)) ??
    namedLink(placeName)
  );
};

const googleView = (path: string): MapLink | undefined => {
  const groups = VIEW.exec(path)?.groups;
  const at = groupedCoordinates(groups);
  return at === undefined ? undefined : { kind: 'view', at, zoom: Number(groups?.['zoom']) };
};

const googleLink = ({ pathname, searchParams }: URL): MapLink | undefined => {
  if (pathname.startsWith('/maps/place/')) {
    return googlePlace(pathname);
  }
  if (pathname.startsWith('/maps/@')) {
    return googleView(pathname);
  }
  return pathname.startsWith('/maps/dir') ? undefined : searchedLink(searchParams.get('q') ?? searchParams.get('query'));
};

export { googleLink };
