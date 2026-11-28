import type { GlancePlace } from './glance-at-place';

type ShownHours = {
  readonly status: 'none' | 'unknown' | 'unreadable' | 'known';
};

const glancedPlaceOf = (place: GlancePlace | undefined): GlancePlace | undefined => {
  if (place === undefined) {
    return undefined;
  }
  const { id, coordinates, tags } = place;
  return tags === undefined ? { id, coordinates } : { id, coordinates, tags };
};

const hoursShownIn = ({ status }: ShownHours): boolean => status === 'known' || status === 'unreadable';

export { glancedPlaceOf, hoursShownIn };
