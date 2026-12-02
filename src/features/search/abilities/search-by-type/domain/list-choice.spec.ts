import { describe, expect, it } from 'vitest';
import type { Zone } from '../../../domain/zone';
import { keyOf, zonedOf } from './list-choice';

const ZONE: Zone = {
  name: 'Bastille',
  center: { longitude: 2.369, latitude: 48.853 },
  bounds: { west: 2.36, south: 48.84, east: 2.38, north: 48.86 }
};

describe('choice of a list', () => {
  it('keys no list when none is chosen', () => {
    expect(keyOf(undefined)).toBeUndefined();
  });

  it('keys a category by itself', () => {
    expect(keyOf('bakeries')).toBe('bakeries');
  });

  it('keys a list of a name as named', () => {
    expect(keyOf({ name: 'garcia', places: [] })).toBe('named');
  });

  it('keys a category in a zone by its category', () => {
    expect(keyOf({ category: 'bakeries', zone: ZONE })).toBe('bakeries');
  });

  it('reads a category with no zone', () => {
    expect(zonedOf('bakeries')).toEqual({ category: 'bakeries' });
  });

  it('reads a category in a zone', () => {
    expect(zonedOf({ category: 'bakeries', zone: ZONE })).toEqual({ category: 'bakeries', zone: ZONE });
  });
});
