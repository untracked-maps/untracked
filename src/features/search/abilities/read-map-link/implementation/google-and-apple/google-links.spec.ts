import { describe, expect, it } from 'vitest';
import { googleLink } from './google-links';

const POINT = '48.85404,2.33263';

const CAFE = encodeURIComponent('Café');

const FLORE = { latitude: 48.854_04, longitude: 2.332_63 };

const google = (path: string): ReturnType<typeof googleLink> => googleLink(new URL(path, 'https://www.google.com'));

describe('a Google Maps link to a place', () => {
  it('gives the point of the place', () => {
    expect(google(`/maps/place/${CAFE}+de+Flore/@48.854,2.332,17z/data=!3m1!8m2!3d48.85404!4d2.33263`)).toEqual({
      kind: 'point',
      at: FLORE,
      name: 'Café de Flore'
    });
  });

  it('cuts the name at its first comma', () => {
    expect(google(`/maps/place/${CAFE}+de+Flore,+172+Bd+Saint-Germain/data=!3d48.85404!4d2.33263`)).toMatchObject({
      name: 'Café de Flore'
    });
  });

  it('reads a point south and west', () => {
    expect(google('/maps/place/Lima/data=!3d-12.04637!4d-77.04279')).toMatchObject({
      at: { latitude: -12.046_37, longitude: -77.042_79 }
    });
  });

  it('reads whole degrees', () => {
    expect(google('/maps/place/Somewhere/data=!3d48!4d2')).toMatchObject({
      at: { latitude: 48, longitude: 2 }
    });
  });
});

describe('a Google Maps link to a place by its name', () => {
  it('searches the name when the link holds no point', () => {
    expect(google(`/maps/place/${CAFE}+de+Flore,+Paris/@48.854,2.332,17z`)).toEqual({
      kind: 'name',
      name: 'Café de Flore'
    });
  });

  it('reads a pin dropped in degrees, minutes and seconds', () => {
    expect(google(`/maps/place/48%C2%B051'14.5%22N+2%C2%B019'57.5%22E/@48.854,2.332,17z`)).toEqual({
      kind: 'point',
      at: { latitude: 48 + 51 / 60 + 14.5 / 3600, longitude: 2 + 19 / 60 + 57.5 / 3600 }
    });
  });

  it('reads a pin dropped south and west', () => {
    expect(google(`/maps/place/12%C2%B002'47%22S+77%C2%B002'34%22W`)).toEqual({
      kind: 'point',
      at: { latitude: -(12 + 2 / 60 + 47 / 3600), longitude: -(77 + 2 / 60 + 34 / 3600) }
    });
  });

  it('gives no name to a pin with its point', () => {
    expect(google(`/maps/place/48%C2%B051'14.5%22N+2%C2%B019'57.5%22E/data=!3d48.85404!4d2.33263`)).toEqual({
      kind: 'point',
      at: FLORE
    });
  });

  it('reads nothing from a place without a name', () => {
    expect(google('/maps/place/')).toBeUndefined();
  });

  it('reads nothing from a name of spaces', () => {
    expect(google('/maps/place/+++')).toBeUndefined();
  });
});

describe('a Google Maps link to a place without its point', () => {
  it('refuses a point beyond the poles', () => {
    expect(google('/maps/place/Nowhere/data=!3d91!4d2')).toEqual({ kind: 'name', name: 'Nowhere' });
  });
});

describe('a Google Maps link to a view in whole numbers', () => {
  it('reads whole degrees', () => {
    expect(google('/maps/@45,4,15z')).toMatchObject({ at: { latitude: 45, longitude: 4 } });
  });

  it('reads a zoom with two decimals', () => {
    expect(google('/maps/@45.7578,4.832,15.25z')).toMatchObject({ zoom: 15.25 });
  });
});

describe('a pin dropped in Google Maps, written otherwise', () => {
  it('reads seconds with two decimals', () => {
    expect(google(`/maps/place/48%C2%B051'14.25%22N+2%C2%B019'57.25%22E`)).toMatchObject({
      at: { latitude: 48 + 51 / 60 + 14.25 / 3600, longitude: 2 + 19 / 60 + 57.25 / 3600 }
    });
  });

  it('reads degrees without a space between them', () => {
    expect(google(`/maps/place/48%C2%B051'14%22N2%C2%B019'57%22E`)).toMatchObject({ kind: 'point' });
  });

  it('searches a name before the degrees', () => {
    expect(google(`/maps/place/Near+48%C2%B051'14%22N+2%C2%B019'57%22E`)).toMatchObject({ kind: 'name' });
  });

  it('searches a name after the degrees', () => {
    expect(google(`/maps/place/48%C2%B051'14%22N+2%C2%B019'57%22E+Paris`)).toMatchObject({ kind: 'name' });
  });

  it('trims the name before its comma', () => {
    expect(google('/maps/place/Flore+,+Paris/data=!3d48.85404!4d2.33263')).toMatchObject({ name: 'Flore' });
  });
});

describe('a Google Maps link to a view', () => {
  it('gives the centre and the zoom of the view', () => {
    expect(google('/maps/@45.7578,4.832,15z')).toEqual({
      kind: 'view',
      at: { latitude: 45.7578, longitude: 4.832 },
      zoom: 15
    });
  });

  it('reads a zoom with decimals', () => {
    expect(google('/maps/@45.7578,4.832,15.5z?entry=ttu')).toMatchObject({ zoom: 15.5 });
  });

  it('reads a view south and west', () => {
    expect(google('/maps/@-12.0463,-77.0427,12z')).toMatchObject({
      at: { latitude: -12.0463, longitude: -77.0427 }
    });
  });

  it('reads nothing from a view in metres', () => {
    expect(google('/maps/@45.7578,4.832,500m/data=!3m1!1e3')).toBeUndefined();
  });

  it('reads nothing from a view beyond the poles', () => {
    expect(google('/maps/@95.7578,4.832,15z')).toBeUndefined();
  });

  it('reads nothing from a view beyond the date line', () => {
    expect(google('/maps/@45.7578,184.832,15z')).toBeUndefined();
  });
});

describe('a Google Maps link to a search', () => {
  it('gives the point searched', () => {
    expect(google('/maps?q=48.85404,2.33263')).toEqual({ kind: 'point', at: FLORE });
  });

  it('reads a space after the comma', () => {
    expect(google('/?q=48.85404,+2.33263')).toEqual({ kind: 'point', at: FLORE });
  });

  it('reads the query of the search address', () => {
    expect(google(`/maps/search/?api=1&query=${POINT}`)).toEqual({ kind: 'point', at: FLORE });
  });

  it('searches a name', () => {
    expect(google(`/maps?q=${CAFE}+de+Flore`)).toEqual({ kind: 'name', name: 'Café de Flore' });
  });

  it('searches a name around its spaces', () => {
    expect(google(`/maps?q=+${CAFE}+de+Flore+`)).toEqual({ kind: 'name', name: 'Café de Flore' });
  });

  it('refuses impossible coordinates', () => {
    expect(google('/maps?q=120,2.33')).toBeUndefined();
  });

  it('reads nothing without a search', () => {
    expect(google('/maps')).toBeUndefined();
  });

  it('reads nothing from directions', () => {
    expect(google(`/maps/dir/?api=1&destination=${POINT}&q=Flore`)).toBeUndefined();
  });
});
