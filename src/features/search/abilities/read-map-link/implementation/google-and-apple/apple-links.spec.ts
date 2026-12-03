import { describe, expect, it } from 'vitest';
import { appleLink } from './apple-links';

const LONGITUDE = '2.33263';

const CAFE = encodeURIComponent('Café');

const FLORE = { latitude: 48.854_04, longitude: 2.332_63 };

const apple = (path: string): ReturnType<typeof appleLink> => appleLink(new URL(path, 'https://maps.apple.com'));

describe('the coordinates of an Apple Plans link', () => {
  it('reads a point at the pole and on the date line', () => {
    expect(apple('/?ll=90,180')).toEqual({ kind: 'point', at: { latitude: 90, longitude: 180 } });
  });

  it('reads a point at the other pole and the other side of the date line', () => {
    expect(apple('/?ll=-90,-180')).toEqual({ kind: 'point', at: { latitude: -90, longitude: -180 } });
  });

  it('reads coordinates around spaces', () => {
    expect(apple('/?ll=+48.85404,2.33263+')).toEqual({ kind: 'point', at: FLORE });
  });

  it('reads a longitude of two digits', () => {
    expect(apple('/?ll=-12.5,-77.25')).toEqual({ kind: 'point', at: { latitude: -12.5, longitude: -77.25 } });
  });

  it('reads nothing but coordinates', () => {
    expect(apple('/?ll=Paris+48.85,2.33')).toBeUndefined();
  });

  it('reads nothing after the coordinates', () => {
    expect(apple('/?ll=48.85,2.33+Paris')).toBeUndefined();
  });
});

describe('an Apple Plans link', () => {
  it('gives the point and the name', () => {
    expect(apple(`/?ll=48.85404,2.33263&q=${CAFE}%20de%20Flore`)).toEqual({
      kind: 'point',
      at: FLORE,
      name: 'Café de Flore'
    });
  });

  it('reads the coordinate and the name of the new links', () => {
    expect(apple(`/place?coordinate=48.85404,2.33263&name=${CAFE}%20de%20Flore`)).toEqual({
      kind: 'point',
      at: FLORE,
      name: 'Café de Flore'
    });
  });

  it('names the point by its address', () => {
    expect(apple('/?address=Place%20Bellecour,%20Lyon&ll=45.75778,4.83194')).toMatchObject({
      name: 'Place Bellecour, Lyon'
    });
  });

  it('gives a point without a name', () => {
    expect(apple('/?ll=48.85404,2.33263')).toEqual({ kind: 'point', at: FLORE });
  });

  it('searches a name without a point', () => {
    expect(apple(`/?q=${CAFE}%20de%20Flore`)).toEqual({ kind: 'name', name: 'Café de Flore' });
  });

  it('searches the name of a point beyond the poles', () => {
    expect(apple(`/?ll=98.85404,${LONGITUDE}&q=Flore`)).toEqual({ kind: 'name', name: 'Flore' });
  });

  it('reads nothing without a point or a name', () => {
    expect(apple('/place?place-id=I1234')).toBeUndefined();
  });
});
