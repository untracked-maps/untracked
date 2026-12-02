import { describe, expect, it } from 'vitest';
import type { Zone } from '../../../domain/zone';
import { askedOf, followsTheMap, keyOf } from './list-choice';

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
    expect(askedOf('bakeries')).toEqual({ category: 'bakeries' });
  });

  it('reads a category in a zone', () => {
    expect(askedOf({ category: 'bakeries', zone: ZONE })).toEqual({ category: 'bakeries', zone: ZONE });
  });
});

describe('a list that follows the map', () => {
  it('is a category alone', () => {
    expect(followsTheMap('bakeries')).toBe(true);
  });

  it('is a category asked with criteria', () => {
    expect(followsTheMap({ category: 'cafes', active: ['terrace'] })).toBe(true);
  });

  it('is not a category in a zone', () => {
    expect(followsTheMap({ category: 'cafes', zone: ZONE })).toBe(false);
  });

  it('is not the list of a name', () => {
    expect(followsTheMap({ name: 'garcia', places: [] })).toBe(false);
  });

  it('is not a closed list', () => {
    expect(followsTheMap(undefined)).toBe(false);
  });
});
