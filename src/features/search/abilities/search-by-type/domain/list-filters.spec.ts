import { describe, expect, it } from 'vitest';
import type { Place } from '../../../domain/place';
import { offeredBy, sortedBy } from './list-filters';

const cafe = (id: string, ...tags: readonly (readonly [string, string])[]): Place => ({
  id,
  name: id,
  kind: 'cafe',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.35, latitude: 48.85 },
  fame: 0,
  ...(tags.length === 0 ? {} : { tags: Object.fromEntries(tags) })
});

const TERRACE = cafe('terrace', ['outdoor_seating', 'yes'], ['wheelchair', 'limited']);

const INDOORS = cafe('indoors', ['outdoor_seating', 'no'], ['diet:vegetarian', 'only']);

const UNTOLD = cafe('untold');

const ODD = cafe('odd', ['outdoor_seating', 'seasonal']);

const ACCESSIBLE = cafe('accessible', ['wheelchair', 'yes'], ['takeaway', 'yes']);

const namesOf = (places: readonly Place[]): readonly string[] => places.map(({ id }) => id);

describe('the table filters offered', () => {
  it('are those that a place found answers', () => {
    expect(offeredBy([TERRACE, INDOORS], [])).toEqual(['terrace', 'vegetarian']);
  });

  it('leave out the active ones', () => {
    expect(offeredBy([TERRACE, ACCESSIBLE], ['terrace'])).toEqual(['takeaway', 'wheelchair']);
  });

  it('are none when no place answers', () => {
    expect(offeredBy([UNTOLD, ODD], [])).toEqual([]);
  });
});

describe('the places kept by a table filter', () => {
  it('are those that say yes', () => {
    expect(namesOf(sortedBy(['terrace'], undefined)([TERRACE, INDOORS, UNTOLD]).kept)).toEqual(['terrace']);
  });

  it('are those that say yes to every filter', () => {
    expect(namesOf(sortedBy(['terrace', 'wheelchair'], undefined)([TERRACE, ACCESSIBLE]).kept)).toEqual([]);
  });

  it('take a limited access for a refusal', () => {
    expect(namesOf(sortedBy(['wheelchair'], undefined)([TERRACE]).apart)).toEqual([]);
  });

  it('take “only” for a yes', () => {
    expect(namesOf(sortedBy(['vegetarian'], undefined)([INDOORS]).kept)).toEqual(['indoors']);
  });

  it('are all the places without filter', () => {
    expect(namesOf(sortedBy([], undefined)([TERRACE, UNTOLD]).kept)).toEqual(['terrace', 'untold']);
  });
});

describe('the places set apart by a table filter', () => {
  it('are those that say nothing', () => {
    expect(namesOf(sortedBy(['terrace'], undefined)([TERRACE, INDOORS, UNTOLD]).apart)).toEqual(['untold']);
  });

  it('are those whose answer is not understood', () => {
    expect(namesOf(sortedBy(['terrace'], undefined)([ODD]).apart)).toEqual(['odd']);
  });

  it('leave out a place that refuses another filter', () => {
    expect(namesOf(sortedBy(['terrace', 'vegetarian'], undefined)([TERRACE, INDOORS]).apart)).toEqual(['terrace']);
  });
});

describe('the places sorted by their opening', () => {
  const openings = new Map([
    ['terrace', 'open' as const],
    ['indoors', 'closed' as const]
  ]);

  it('keep the places open', () => {
    expect(namesOf(sortedBy([], openings)([TERRACE, INDOORS, UNTOLD]).kept)).toEqual(['terrace']);
  });

  it('set apart the places whose hours are unknown', () => {
    expect(namesOf(sortedBy([], openings)([TERRACE, INDOORS, UNTOLD]).apart)).toEqual(['untold']);
  });

  it('keep a place open with a terrace', () => {
    expect(namesOf(sortedBy(['terrace'], openings)([TERRACE, UNTOLD]).kept)).toEqual(['terrace']);
  });
});

describe('the answers read by the table filters', () => {
  it.each([
    ['terrace', 'outdoor_seating', 'yes'],
    ['vegetarian', 'diet:vegetarian', 'yes'],
    ['vegetarian', 'diet:vegetarian', 'only'],
    ['takeaway', 'takeaway', 'yes'],
    ['takeaway', 'takeaway', 'only'],
    ['wheelchair', 'wheelchair', 'yes']
  ] as const)('keep a place for %s when %s is %s', (filter, key, value) => {
    expect(namesOf(sortedBy([filter], undefined)([cafe('told', [key, value])]).kept)).toEqual(['told']);
  });

  it.each([
    ['terrace', 'outdoor_seating', 'no'],
    ['vegetarian', 'diet:vegetarian', 'no'],
    ['takeaway', 'takeaway', 'no'],
    ['wheelchair', 'wheelchair', 'no'],
    ['wheelchair', 'wheelchair', 'limited']
  ] as const)('leave out a place for %s when %s is %s', (filter, key, value) => {
    expect(namesOf(Object.values(sortedBy([filter], undefined)([cafe('told', [key, value])])).flat())).toEqual([]);
  });
});
