import { m } from '#i18n/messages';
import type { Zone } from '../../domain/zone';

const FIRST = 1;

const ARRONDISSEMENT_DIGITS = -2;

const zoneNameOf = ({ name, postcode }: Zone): string => {
  if (postcode === undefined) {
    return name;
  }
  const number = Number(postcode.slice(ARRONDISSEMENT_DIGITS));
  return number === FIRST ? m.search_zone_first_arrondissement() : m.search_zone_arrondissement({ number });
};

export { zoneNameOf };
