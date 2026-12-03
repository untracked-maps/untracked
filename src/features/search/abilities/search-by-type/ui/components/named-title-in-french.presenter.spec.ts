import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import { askedTitleOf } from './named-title.presenter';

const WEDNESDAY = { weekday: 3, minutes: 900 };

const LOCALE = getLocale;

describe('the title of a category asked with more, in French', () => {
  beforeEach(() => {
    overwriteGetLocale(() => 'fr');
  });

  afterEach(() => {
    overwriteGetLocale(LOCALE);
  });

  it('agrees with a feminine plural category', () => {
    expect(askedTitleOf({ category: 'bakeries', when: { kind: 'day', daysAhead: 4 } }, 'Boulangeries', WEDNESDAY)).toBe(
      'Boulangeries ouvertes dimanche'
    );
  });

  it('agrees with a feminine singular category', () => {
    expect(askedTitleOf({ category: 'fast-food', when: { kind: 'day', daysAhead: 1 } }, 'Snacks', WEDNESDAY)).toBe(
      'Snacks ouverte demain'
    );
  });

  it('agrees with a masculine singular category', () => {
    expect(
      askedTitleOf({ category: 'diy', when: { kind: 'day', daysAhead: 1 }, active: ['wheelchair'] }, 'Bricolage', WEDNESDAY)
    ).toBe('Bricolage ouvert demain accessible en fauteuil');
  });

  it('agrees with a masculine plural category', () => {
    expect(
      askedTitleOf(
        { category: 'restaurants', when: { kind: 'at', daysAhead: 0, minutes: 1200 }, active: ['vegetarian'] },
        'Restaurants',
        WEDNESDAY
      )
    ).toBe('Restaurants végétariens ouverts ce soir à 20 h');
  });
});

describe('the criteria of a title, in French', () => {
  beforeEach(() => {
    overwriteGetLocale(() => 'fr');
  });

  afterEach(() => {
    overwriteGetLocale(LOCALE);
  });

  it('agrees vegetarian with a feminine plural category', () => {
    expect(askedTitleOf({ category: 'bakeries', active: ['vegetarian'] }, 'Boulangeries', WEDNESDAY)).toBe(
      'Boulangeries végétariennes'
    );
  });

  it('agrees vegetarian with a feminine singular category', () => {
    expect(askedTitleOf({ category: 'fast-food', active: ['vegetarian'] }, 'Snacks', WEDNESDAY)).toBe('Snacks végétarienne');
  });

  it('agrees vegetarian with a masculine singular category', () => {
    expect(askedTitleOf({ category: 'diy', active: ['vegetarian'] }, 'Bricolage', WEDNESDAY)).toBe('Bricolage végétarien');
  });

  it('agrees wheelchair with a plural category', () => {
    expect(askedTitleOf({ category: 'bakeries', active: ['wheelchair'] }, 'Boulangeries', WEDNESDAY)).toBe(
      'Boulangeries accessibles en fauteuil'
    );
  });

  it('agrees wheelchair with a feminine singular category', () => {
    expect(askedTitleOf({ category: 'fast-food', active: ['wheelchair'] }, 'Snacks', WEDNESDAY)).toBe(
      'Snacks accessible en fauteuil'
    );
  });
});

describe('the dish and the day of a title, in French', () => {
  beforeEach(() => {
    overwriteGetLocale(() => 'fr');
  });

  afterEach(() => {
    overwriteGetLocale(LOCALE);
  });

  it('puts the dish after the category', () => {
    expect(askedTitleOf({ category: 'restaurants', dish: 'italian' }, 'Restaurants', WEDNESDAY)).toBe('Restaurants italiens');
  });

  it('says today for the rest of today', () => {
    expect(askedTitleOf({ category: 'bakeries', when: { kind: 'day', daysAhead: 0 } }, 'Boulangeries', WEDNESDAY)).toBe(
      'Boulangeries ouvertes aujourd’hui'
    );
  });

  it('says tomorrow for the whole of tomorrow', () => {
    expect(askedTitleOf({ category: 'bars', when: { kind: 'day', daysAhead: 1 } }, 'Bars', WEDNESDAY)).toBe(
      'Bars ouverts demain'
    );
  });
});
