import { afterEach, describe, expect, it } from 'vitest';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import type { Earned } from '../../domain/earn-points';
import {
  colourName,
  fromText,
  kindLine,
  levelName,
  levelThanks,
  missingText,
  plusText,
  reachedText,
  reviewThanks
} from './points.presenter';

const LOCALE = getLocale;

const NO_BREAK = '\u00a0';

const EARNED: Earned = {
  status: 'earned',
  kind: 'hours',
  points: 5,
  onTheSpot: false,
  total: 5,
  reached: 'ferryman',
  progress: { level: 'lookout', missing: 15, share: 0 },
  reviews: 0,
  badge: undefined
};

afterEach(() => {
  overwriteGetLocale(LOCALE);
});

describe('the points earned', () => {
  it.each([
    { points: 1, text: '+1 point' },
    { points: 10, text: '+10 points' }
  ])('read $text', ({ points, text }) => {
    expect(plusText(points)).toBe(text);
  });

  it('are put apart from their number in French', () => {
    overwriteGetLocale(() => 'fr');
    expect(plusText(2)).toBe(`+2${NO_BREAK}points`);
  });
});

describe('the kind of a contribution', () => {
  it.each([
    { kind: 'review', text: 'Review given' },
    { kind: 'report', text: 'Problem reported' },
    { kind: 'correction', text: 'Information corrected' },
    { kind: 'hours', text: 'Opening hours added' }
  ] as const)('reads $text', ({ kind, text }) => {
    expect(kindLine({ ...EARNED, kind })).toBe(text);
  });

  it('tells the points were doubled on the spot', () => {
    expect(kindLine({ ...EARNED, onTheSpot: true })).toBe('Opening hours added · × 2 on the spot');
  });
});

describe('a level', () => {
  it.each([
    { level: 'scout', name: 'Éclaireur' },
    { level: 'ferryman', name: 'Passeur' },
    { level: 'lookout', name: 'Vigie' },
    { level: 'lighthouse', name: 'Phare' }
  ] as const)('is called $name in French', ({ level, name }) => {
    overwriteGetLocale(() => 'fr');
    expect(levelName(level)).toBe(name);
  });

  it('just reached is announced', () => {
    expect(reachedText('ferryman')).toBe('You are Ferryman!');
  });

  it.each([
    { missing: 1, text: '1 more point to become Lookout' },
    { missing: 14, text: '14 more points to become Lookout' }
  ])('to come tells $text', ({ missing, text }) => {
    expect(missingText({ level: 'lookout', missing, share: 0 })).toBe(text);
  });
});

describe('the thanks for a review', () => {
  it('stands alone when it earned nothing', () => {
    expect(reviewThanks(undefined)).toBe('Thank you! Your review is saved.');
  });

  it('tells the points earned', () => {
    expect(reviewThanks({ ...EARNED, kind: 'review', points: 1 })).toBe('Thank you! Your review is saved. +1 point');
  });

  it('tells the points earned on the spot', () => {
    expect(reviewThanks({ ...EARNED, kind: 'review', points: 2, onTheSpot: true })).toBe(
      'Thank you! Your review is saved. +2 points · × 2 on the spot'
    );
  });

  it.each([
    { reviews: 1, text: 'Thank you for your review.' },
    { reviews: 6, text: 'Thank you for your 6 reviews.' }
  ])('on a new level counts $reviews reviews', ({ reviews, text }) => {
    expect(levelThanks(reviews)).toBe(text);
  });
});

describe('a colour of the position', () => {
  it('without a level is the classic one', () => {
    expect(colourName(undefined)).toBe('Classic');
  });

  it('bears the name of its level', () => {
    expect(colourName('lookout')).toBe('Lookout');
  });

  it.each([
    { from: 1, text: 'from 1 point' },
    { from: 20, text: 'from 20 points' }
  ])('locked tells $text', ({ from, text }) => {
    expect(fromText(from)).toBe(text);
  });
});
