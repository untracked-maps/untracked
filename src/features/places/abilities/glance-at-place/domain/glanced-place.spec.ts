import { describe, expect, it } from 'vitest';
import { glancedPlaceOf, hoursShownIn } from './glanced-place';

const AT = { longitude: 2.35, latitude: 48.86 };

describe('place glanced at', () => {
  it('is the open place, with its tags', () => {
    expect(glancedPlaceOf({ id: 'cafe', tags: { wheelchair: 'yes' }, coordinates: AT })).toEqual({
      id: 'cafe',
      coordinates: AT,
      tags: { wheelchair: 'yes' }
    });
  });

  it('is the open place alone when it has no tags', () => {
    expect(glancedPlaceOf({ id: 'bench', coordinates: AT })).toStrictEqual({ id: 'bench', coordinates: AT });
  });

  it('is none while no place is open', () => {
    expect(glancedPlaceOf(undefined)).toBeUndefined();
  });
});

describe('hours shown beside the glance', () => {
  it('are shown once they are known', () => {
    expect(hoursShownIn({ status: 'known' })).toBe(true);
  });

  it('are shown when they cannot be read', () => {
    expect(hoursShownIn({ status: 'unreadable' })).toBe(true);
  });

  it('are not shown when the place has none', () => {
    expect(hoursShownIn({ status: 'unknown' })).toBe(false);
  });

  it('are not shown while no place is open', () => {
    expect(hoursShownIn({ status: 'none' })).toBe(false);
  });
});
