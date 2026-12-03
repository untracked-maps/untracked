import type { Place } from '../../../../domain/place';
import { type FindLink, linkFinderOf } from '../../domain/linked-place';
import { mapLinkIn } from './map-link-in';

const googleAndAppleLinks = (places: readonly Place[]): FindLink => linkFinderOf(mapLinkIn, places);

export { googleAndAppleLinks };
