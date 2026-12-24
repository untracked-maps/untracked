import type { MapLink, ReadLink } from '../../domain/map-link';
import { appleLink } from './apple-links';
import { googleLink } from './google-links';
import { coordinatesIn, groupedCoordinates, pointOf } from './link-parts';

const LINK_IN_TEXT = /\S*(?:google\.|goo\.gl|maps\.apple)\S*/iu;

const SCHEME = /^https?:\/\//iu;

const GOOGLE_HOST = /^(?:www\.|maps\.)?google(?:\.[a-z]{2,3}){1,2}$/u;

const SHORT_HOSTS: ReadonlySet<string> = new Set(['maps.app.goo.gl', 'maps.apple']);

const isShort = ({ hostname, pathname }: URL): boolean =>
  SHORT_HOSTS.has(hostname) || (hostname === 'goo.gl' && pathname.startsWith('/maps'));

const isGoogleMaps = ({ hostname, pathname }: URL): boolean =>
  GOOGLE_HOST.test(hostname) && (hostname.startsWith('maps.') || pathname.startsWith('/maps'));

const linkOf = (url: URL): MapLink | undefined => {
  if (isShort(url)) {
    return { kind: 'short' };
  }
  if (isGoogleMaps(url)) {
    return googleLink(url);
  }
  return url.hostname === 'maps.apple.com' ? appleLink(url) : undefined;
};

const mapLinkIn: ReadLink = (text) => {
  const found = LINK_IN_TEXT.exec(text)?.[0];
  const url = found === undefined ? undefined : (URL.parse(SCHEME.test(found) ? found : `https://${found}`) ?? undefined);
  return url === undefined ? pointOf(groupedCoordinates(coordinatesIn(text))) : linkOf(url);
};

export { mapLinkIn };
