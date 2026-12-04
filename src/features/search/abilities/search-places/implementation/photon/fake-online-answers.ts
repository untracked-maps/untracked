import type { LoadPlaces } from '../../../../domain/place';
import { type AskOnline, type Covers, onlineAnswers } from '../../domain/online-answers';
import { fakePhoton } from './fake-photon';
import { photonSearch } from './photon-search';

const PHOTON = 'https://photon.komoot.io';

const fakeOnlineAnswers = (loadPlaces: LoadPlaces, covers: Covers, language: string): AskOnline =>
  onlineAnswers({ searchOnline: photonSearch({ origin: PHOTON, language, fetchJson: fakePhoton(loadPlaces) }), covers });

export { fakeOnlineAnswers };
