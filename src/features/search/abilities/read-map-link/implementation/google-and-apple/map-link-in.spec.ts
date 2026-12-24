import { describe, expect, it } from 'vitest';
import { mapLinkIn } from './map-link-in';

const POINT = '48.85404,2.33263';

const FLORE = { latitude: 48.854_04, longitude: 2.332_63 };

describe('the Google Maps addresses read', () => {
  it('reads Google Maps in another country', () => {
    expect(mapLinkIn('https://www.google.co.uk/maps?q=48.85404,2.33263')).toEqual({ kind: 'point', at: FLORE });
  });

  it('reads Google Maps without www', () => {
    expect(mapLinkIn('https://google.fr/maps?q=48.85404,2.33263')).toEqual({ kind: 'point', at: FLORE });
  });

  it('reads the maps host of Google', () => {
    expect(mapLinkIn('https://maps.google.fr/?q=48.85404,2.33263')).toEqual({ kind: 'point', at: FLORE });
  });

  it('reads a link written without its scheme', () => {
    expect(mapLinkIn('www.google.com/maps?q=48.85404,2.33263')).toEqual({ kind: 'point', at: FLORE });
  });

  it('reads a link written over plain HTTP', () => {
    expect(mapLinkIn('http://www.google.com/maps?q=48.85404,2.33263')).toEqual({ kind: 'point', at: FLORE });
  });

  it('reads a link in capitals', () => {
    expect(mapLinkIn('HTTPS://WWW.GOOGLE.COM/maps?q=48.85404,2.33263')).toEqual({ kind: 'point', at: FLORE });
  });
});

describe('the pages of Google Maps read', () => {
  it('reads the search page of Google Maps', () => {
    expect(mapLinkIn(`https://www.google.com/maps/search/?api=1&query=${POINT}`)).toMatchObject({ kind: 'point' });
  });

  it('adds the scheme to a link holding another link', () => {
    expect(mapLinkIn('www.google.com/maps?q=48.85404,2.33263&from=https://x.org')).toMatchObject({ kind: 'point' });
  });
});

describe('the links found in a text', () => {
  it('reads a link in the middle of a message', () => {
    expect(mapLinkIn('On se voit là https://www.google.com/maps?q=48.85404,2.33263 ce soir')).toEqual({
      kind: 'point',
      at: FLORE
    });
  });

  it('reads nothing from another page of Google', () => {
    expect(mapLinkIn('https://www.google.com/search?q=48.85404,2.33263')).toBeUndefined();
  });

  it('reads nothing from a site named like Google', () => {
    expect(mapLinkIn('https://maps.google.example.org/?q=48.85404,2.33263')).toBeUndefined();
  });

  it('reads nothing from a site ending like Google', () => {
    expect(mapLinkIn('https://notgoogle.com/maps?q=48.85404,2.33263')).toBeUndefined();
  });

  it('reads nothing from a broken address', () => {
    expect(mapLinkIn('https://google.com:99999/maps?q=48.85404,2.33263')).toBeUndefined();
  });
});

describe('a short link', () => {
  it('is short on maps.app.goo.gl', () => {
    expect(mapLinkIn('https://maps.app.goo.gl/AbCdEf123')).toEqual({ kind: 'short' });
  });

  it('is short on goo.gl/maps', () => {
    expect(mapLinkIn('https://goo.gl/maps/AbCdEf123')).toEqual({ kind: 'short' });
  });

  it('is short on maps.apple', () => {
    expect(mapLinkIn('https://maps.apple/p/AbCdEf123')).toEqual({ kind: 'short' });
  });

  it('is no map link on another page of goo.gl', () => {
    expect(mapLinkIn('https://goo.gl/AbCdEf123')).toBeUndefined();
  });
});

describe('a text that is no map link', () => {
  it('reads nothing from words', () => {
    expect(mapLinkIn('café de flore')).toBeUndefined();
  });

  it('reads nothing from a geo link', () => {
    expect(mapLinkIn('geo:48.85404,2.33263')).toBeUndefined();
  });

  it('reads nothing from another site', () => {
    expect(mapLinkIn('https://www.example.com/maps?q=48.85404,2.33263')).toBeUndefined();
  });
});

describe('two coordinates alone', () => {
  it('are the point they give', () => {
    expect(mapLinkIn(' 48.85404, 2.33263 ')).toEqual({ kind: 'point', at: FLORE });
  });

  it('are no point when they are impossible', () => {
    expect(mapLinkIn('120.5, 2.33263')).toBeUndefined();
  });
});

describe('the links read', () => {
  it('reads an Apple Plans link', () => {
    expect(mapLinkIn('https://maps.apple.com/?ll=48.85404,2.33263')).toEqual({ kind: 'point', at: FLORE });
  });
});
