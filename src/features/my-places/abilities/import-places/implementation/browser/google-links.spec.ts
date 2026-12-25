import { describe, expect, it } from 'vitest';
import { linked } from './google-links';

const SEARCH = 'https://www.google.com/maps/search/';

const QUERY = 'http://maps.google.com/?q=';

const PLACE = 'https://www.google.com/maps/place/';

describe('reading the links of a Google Maps export', () => {
  it('reads the position of a pin', () => {
    expect(linked('https://www.google.com/maps/search/43.7224713,4.803497')).toStrictEqual({
      coordinates: { latitude: 43.722_471_3, longitude: 4.803_497 }
    });
  });

  it('reads the position of a pin in the southern and western hemispheres', () => {
    expect(linked('https://www.google.fr/maps/search/-33.86,-151.2/')).toStrictEqual({
      coordinates: { latitude: -33.86, longitude: -151.2 }
    });
  });

  it('reads a position written with a space', () => {
    expect(linked('http://maps.google.com/?q=43.72,+4.59')).toStrictEqual({
      coordinates: { latitude: 43.72, longitude: 4.59 }
    });
  });

  it('reads a whole position', () => {
    expect(linked('http://maps.google.com/?q=43,4')).toStrictEqual({ coordinates: { latitude: 43, longitude: 4 } });
  });

  it('reads the text a link searches', () => {
    expect(linked(`${SEARCH}Les+Baux%2C+Provence`)).toStrictEqual({ searched: 'Les Baux, Provence' });
  });

  it('reads the text of a link whose percent sign is not encoded', () => {
    expect(linked(`${SEARCH}Dock%2C+100%`)).toStrictEqual({ searched: 'Dock, 100%' });
  });

  it('reads the text a link searches after an ampersand', () => {
    expect(linked(`${SEARCH}Bricks+&+Co`)).toStrictEqual({ searched: 'Bricks & Co' });
  });

  it('reads the text of a query', () => {
    expect(linked(`${QUERY}23+Rue+de+Lyon`)).toStrictEqual({ searched: '23 Rue de Lyon' });
  });
});

describe('the positions of the links of an export', () => {
  it('reads a latitude of 90 degrees', () => {
    expect(linked('http://maps.google.com/?q=90,180')).toStrictEqual({ coordinates: { latitude: 90, longitude: 180 } });
  });

  it('reads a latitude of -90 degrees', () => {
    expect(linked('http://maps.google.com/?q=-90,-180')).toStrictEqual({ coordinates: { latitude: -90, longitude: -180 } });
  });

  it('reads no position beyond the poles', () => {
    expect(linked('http://maps.google.com/?q=91,4')).toStrictEqual({ searched: '91,4' });
  });

  it('reads no position beyond the antimeridian', () => {
    expect(linked('http://maps.google.com/?q=43,181')).toStrictEqual({ searched: '43,181' });
  });

  it('reads no position in a longer text', () => {
    expect(linked('http://maps.google.com/?q=43.7,4.6 Arles')).toStrictEqual({ searched: '43.7,4.6 Arles' });
  });

  it('reads no position after a text', () => {
    expect(linked('http://maps.google.com/?q=Arles 43.7,4.6')).toStrictEqual({ searched: 'Arles 43.7,4.6' });
  });
});

describe('the links of an export read as nothing', () => {
  it('reads nothing of a link to a place', () => {
    expect(linked(`${PLACE}Les+Baux/data=!4m2!3m1!1s0x1:0x2`)).toStrictEqual({});
  });

  it('reads nothing of an empty query', () => {
    expect(linked('http://maps.google.com/?q=+')).toStrictEqual({});
  });

  it('reads nothing of a link to another site', () => {
    expect(linked('https://example.com/maps/search/43.7,4.6')).toStrictEqual({});
  });

  it('reads nothing of a site whose name ends like Google', () => {
    expect(linked('https://notgoogle.com/maps/search/43.7,4.6')).toStrictEqual({});
  });

  it('reads nothing of a Google host followed by another name', () => {
    expect(linked('https://google.com.example.net/?q=43.7,4.6')).toStrictEqual({});
  });

  it('reads a link of a Google site of a country', () => {
    expect(linked('https://www.google.co.uk/maps?q=43.7,4.6')).toStrictEqual({
      coordinates: { latitude: 43.7, longitude: 4.6 }
    });
  });

  it('reads nothing of a text that is no link', () => {
    expect(linked('Les Baux')).toStrictEqual({});
  });

  it('reads a position written between spaces', () => {
    expect(linked('http://maps.google.com/?q=+43,4+')).toStrictEqual({ coordinates: { latitude: 43, longitude: 4 } });
  });

  it('reads a link of Google without a subdomain', () => {
    expect(linked('https://google.fr/maps/search/43,4')).toStrictEqual({ coordinates: { latitude: 43, longitude: 4 } });
  });
});

describe('the searches of a link read as nothing', () => {
  it('reads nothing of a search under another path', () => {
    expect(linked('https://www.google.com/x/maps/search/43,4')).toStrictEqual({});
  });

  it('reads nothing of a search deeper in the path', () => {
    expect(linked('https://www.google.com/maps/search/43.7,4.6/data=x')).toStrictEqual({});
  });
});
