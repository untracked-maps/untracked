import { describe, expect, it } from 'vitest';
import { checkedLine, shownValueOf, typedOf } from './line-values.presenter';

const WORDS = { yes: 'Oui', no: 'Non', limited: 'En partie' };

const NOTHING = { text: '', houseNumber: '', street: '', choice: undefined };

describe('the value shown on a line', () => {
  it('joins the number and the street of the address', () => {
    expect(shownValueOf('address', { address: { houseNumber: '12', street: 'rue des Lilas' } }, WORDS)).toBe(
      '12 rue des Lilas'
    );
  });

  it('shows the street alone when the address has no number', () => {
    expect(shownValueOf('address', { address: { street: 'rue des Lilas' } }, WORDS)).toBe('rue des Lilas');
  });

  it('shows nothing for an unknown address', () => {
    expect(shownValueOf('address', {}, WORDS)).toBeUndefined();
  });

  it('shows yes in words', () => {
    expect(shownValueOf('terrace', { terrace: 'yes' }, WORDS)).toBe('Oui');
  });

  it('shows no in words', () => {
    expect(shownValueOf('wheelchair', { wheelchair: 'no' }, WORDS)).toBe('Non');
  });

  it('shows a limited access in words', () => {
    expect(shownValueOf('wheelchair', { wheelchair: 'limited' }, WORDS)).toBe('En partie');
  });

  it('shows nothing for an unknown choice', () => {
    expect(shownValueOf('terrace', {}, WORDS)).toBeUndefined();
  });

  it('shows a text as it is', () => {
    expect(shownValueOf('name', { name: 'Café des Lilas' }, WORDS)).toBe('Café des Lilas');
  });
});

describe('a website shown on a line', () => {
  it('shows a website without its scheme nor its last slash', () => {
    expect(shownValueOf('website', { website: 'https://www.cafe.example/' }, WORDS)).toBe('cafe.example');
  });

  it('keeps the path of a website', () => {
    expect(shownValueOf('website', { website: 'http://cafe.example/www.menu/today' }, WORDS)).toBe(
      'cafe.example/www.menu/today'
    );
  });

  it('keeps a scheme written further in a website', () => {
    expect(shownValueOf('website', { website: 'cafe.example/?to=https://canal.example' }, WORDS)).toBe(
      'cafe.example/?to=https://canal.example'
    );
  });

  it('shows nothing for an unknown website', () => {
    expect(shownValueOf('website', {}, WORDS)).toBeUndefined();
  });
});

describe('what the editor starts with', () => {
  it('splits the address', () => {
    expect(typedOf('address', { address: { houseNumber: '12', street: 'rue des Lilas' } })).toStrictEqual({
      ...NOTHING,
      houseNumber: '12',
      street: 'rue des Lilas'
    });
  });

  it('starts an unknown address empty', () => {
    expect(typedOf('address', {})).toStrictEqual(NOTHING);
  });

  it('starts a choice on its answer', () => {
    expect(typedOf('terrace', { terrace: 'no' })).toStrictEqual({ ...NOTHING, choice: 'no' });
  });

  it('starts an access on its answer', () => {
    expect(typedOf('wheelchair', { wheelchair: 'yes' })).toStrictEqual({ ...NOTHING, choice: 'yes' });
  });

  it('starts a text on its value', () => {
    expect(typedOf('name', { name: 'Café des Lilas' })).toStrictEqual({ ...NOTHING, text: 'Café des Lilas' });
  });

  it('starts an unknown text empty', () => {
    expect(typedOf('phone', {})).toStrictEqual(NOTHING);
  });
});

describe('a line checked', () => {
  it('keeps a name', async () => {
    expect(await checkedLine('name', { ...NOTHING, text: ' Café  du Canal ' })).toStrictEqual({
      status: 'checked',
      value: { name: 'Café du Canal' }
    });
  });

  it('keeps a website', async () => {
    expect(await checkedLine('website', { ...NOTHING, text: 'cafe.example' })).toStrictEqual({
      status: 'checked',
      value: { website: 'https://cafe.example' }
    });
  });

  it('keeps a phone in the international format', async () => {
    expect(await checkedLine('phone', { ...NOTHING, text: '01 42 00 00 00' })).toStrictEqual({
      status: 'checked',
      value: { phone: '+33 1 42 00 00 00' }
    });
  });

  it('keeps an address', async () => {
    expect(await checkedLine('address', { ...NOTHING, houseNumber: '12', street: 'rue des Lilas' })).toStrictEqual({
      status: 'checked',
      value: { address: { houseNumber: '12', street: 'rue des Lilas' } }
    });
  });

  it('keeps a terrace', async () => {
    expect(await checkedLine('terrace', { ...NOTHING, choice: 'yes' })).toStrictEqual({
      status: 'checked',
      value: { terrace: 'yes' }
    });
  });

  it('keeps an access', async () => {
    expect(await checkedLine('wheelchair', { ...NOTHING, choice: 'limited' })).toStrictEqual({
      status: 'checked',
      value: { wheelchair: 'limited' }
    });
  });

  it('passes a refusal on', async () => {
    expect(await checkedLine('name', NOTHING)).toStrictEqual({ status: 'refused', why: 'empty' });
  });
});
