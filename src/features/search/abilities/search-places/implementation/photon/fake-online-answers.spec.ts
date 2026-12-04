import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import { fakeOnlineAnswers } from './fake-online-answers';

const PETIT_PALAIS: Place = {
  id: 'petit-palais',
  name: 'Petit Palais',
  kind: 'museum',
  address: { postalCode: '75008', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.3149, latitude: 48.866 },
  fame: 0
};

describe('the online answers of the fake Photon', () => {
  it('answers the places of the app as places found online', async () => {
    const answers = fakeOnlineAnswers(
      () => of([PETIT_PALAIS]),
      () => true,
      'fr'
    );
    const [found] = await firstValueFrom(
      answers({ query: 'palais', near: PETIT_PALAIS.coordinates, local: [], strong: false })
    );
    expect(found).toEqual({ ...PETIT_PALAIS, id: 'Npetit-palais' });
  });
});
