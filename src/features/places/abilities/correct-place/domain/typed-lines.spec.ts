import { describe, expect, it } from 'vitest';
import { ACCESSES, checkedAddress, checkedChoice, checkedText, checkedWebsite, LINES, TERRACES } from './typed-lines';

describe('the lines offered', () => {
  it('go from the name to the wheelchair access', () => {
    expect(LINES).toStrictEqual(['name', 'address', 'website', 'phone', 'openingHours', 'terrace', 'wheelchair']);
  });

  it('answer a terrace by yes or no', () => {
    expect(TERRACES).toStrictEqual(['yes', 'no']);
  });

  it('answer a wheelchair access by yes, limited or no', () => {
    expect(ACCESSES).toStrictEqual(['yes', 'limited', 'no']);
  });
});

describe('a typed text', () => {
  it.each([
    { typed: '  Café   des Lilas ', kept: { status: 'checked', value: 'Café des Lilas' } },
    { typed: ' \n ', kept: { status: 'refused', why: 'empty' } },
    { typed: `${'a'.repeat(254)} b`, kept: { status: 'checked', value: 'a'.repeat(254) } },
    { typed: 'a'.repeat(256), kept: { status: 'checked', value: 'a'.repeat(255) } },
    { typed: ` ${'a'.repeat(255)}`, kept: { status: 'checked', value: 'a'.repeat(255) } }
  ])('$typed is kept as $kept.status', ({ typed, kept }) => {
    expect(checkedText(typed)).toStrictEqual(kept);
  });
});

describe('a typed website', () => {
  it.each([
    { typed: ' cafedeslilas.fr ', kept: { status: 'checked', value: 'https://cafedeslilas.fr' } },
    { typed: 'HTTPS://cafedeslilas.fr/menu', kept: { status: 'checked', value: 'HTTPS://cafedeslilas.fr/menu' } },
    { typed: 'http://cafedeslilas.fr', kept: { status: 'checked', value: 'http://cafedeslilas.fr' } },
    { typed: 'web+x://cafedeslilas.fr', kept: { status: 'refused', why: 'website' } },
    { typed: 'cafedeslilas', kept: { status: 'refused', why: 'website' } },
    { typed: '.cafedeslilas', kept: { status: 'refused', why: 'website' } },
    { typed: 'cafedeslilas.', kept: { status: 'refused', why: 'website' } },
    { typed: 'ftp://cafedeslilas.fr', kept: { status: 'refused', why: 'website' } },
    { typed: 'https://', kept: { status: 'refused', why: 'website' } },
    { typed: 'mailto:cafe@lilas.fr', kept: { status: 'refused', why: 'website' } },
    { typed: 'https://cafe@cafedeslilas.fr', kept: { status: 'refused', why: 'website' } },
    { typed: 'https://:lilas@cafedeslilas.fr', kept: { status: 'refused', why: 'website' } },
    { typed: 'cafedeslilas.fr/?go=a://b', kept: { status: 'checked', value: 'https://cafedeslilas.fr/?go=a://b' } },
    { typed: '  ', kept: { status: 'refused', why: 'empty' } }
  ])('$typed is kept as $kept', ({ typed, kept }) => {
    expect(checkedWebsite(typed)).toStrictEqual(kept);
  });
});

describe('a typed address', () => {
  it.each([
    { number: ' 12 ', street: ' rue  des Lilas ', kept: { houseNumber: '12', street: 'rue des Lilas' } },
    { number: '12 TER', street: 'rue des Lilas', kept: { houseNumber: '12 ter', street: 'rue des Lilas' } },
    { number: '12Quarter', street: 'rue des Lilas', kept: { houseNumber: '12 quarter', street: 'rue des Lilas' } },
    { number: '12b', street: 'rue des Lilas', kept: { houseNumber: '12 B', street: 'rue des Lilas' } },
    { number: '12345', street: 'rue des Lilas', kept: { houseNumber: '12345', street: 'rue des Lilas' } },
    { number: '', street: 'rue des Lilas', kept: { street: 'rue des Lilas' } }
  ])('$number $street is kept', ({ number, street, kept }) => {
    expect(checkedAddress(number, street)).toStrictEqual({ status: 'checked', value: kept });
  });

  it.each([
    { number: 'douze', street: 'rue des Lilas', why: 'number' },
    { number: '123456', street: 'rue des Lilas', why: 'number' },
    { number: 'b12', street: 'rue des Lilas', why: 'number' },
    { number: '12 bc', street: 'rue des Lilas', why: 'number' },
    { number: '12', street: '  ', why: 'street' }
  ])('$number $street is refused for its $why', ({ number, street, why }) => {
    expect(checkedAddress(number, street)).toStrictEqual({ status: 'refused', why });
  });
});

describe('a chosen answer', () => {
  it('is kept among the answers offered', () => {
    expect(checkedChoice(ACCESSES, 'limited')).toStrictEqual({ status: 'checked', value: 'limited' });
  });

  it('is refused outside them', () => {
    expect(checkedChoice(TERRACES, 'limited')).toStrictEqual({ status: 'refused', why: 'choice' });
  });

  it('is refused when none is chosen', () => {
    expect(checkedChoice(TERRACES, undefined)).toStrictEqual({ status: 'refused', why: 'choice' });
  });
});
