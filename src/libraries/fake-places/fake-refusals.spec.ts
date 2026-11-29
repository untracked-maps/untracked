import { Faker, fr } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';
import { fakeRefusals } from './fake-refusals';

const DRAWS = 40;

const drawn = (kind: 'cafe' | 'pharmacy', tags: Readonly<Record<string, string>>): readonly string[] => {
  const faker = new Faker({ locale: [fr], seed: 7 });
  return Array.from({ length: DRAWS }, () => fakeRefusals(faker, { kind }, tags)).flatMap(Object.keys);
};

describe('the fake refusals', () => {
  it('say no terrace at a café only where its terrace is not told', () => {
    expect(drawn('cafe', Object.fromEntries([['outdoor_seating', 'yes']]))).not.toContain('outdoor_seating');
  });

  it('say no terrace at some cafés', () => {
    expect(drawn('cafe', {})).toContain('outdoor_seating');
  });

  it('say no terrace at about a third of the cafés', () => {
    expect(
      drawn(
        'cafe',
        Object.fromEntries([
          ['diet:vegetarian', 'yes'],
          ['takeaway', 'yes']
        ])
      ).length
    ).toBeLessThan(DRAWS * 0.4);
  });

  it('refuse nothing at a pharmacy', () => {
    expect(drawn('pharmacy', {})).toEqual([]);
  });
});
