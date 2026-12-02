import { m } from '#i18n/messages';
import type { Zone } from '../../domain/zone';

const FIRST = 1;

const PARIS_POSTCODES = 75_000;

const zoneNameOf = ({ name, postcode }: Zone): string => {
  if (postcode === undefined) {
    return name;
  }
  const number = Number(postcode) - PARIS_POSTCODES;
  return number === FIRST ? m.search_zone_first_arrondissement() : m.search_zone_arrondissement({ number });
};

export { zoneNameOf };
