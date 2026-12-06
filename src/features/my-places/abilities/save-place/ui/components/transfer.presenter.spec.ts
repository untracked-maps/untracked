import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../../domain/place-lists';
import type { TransferredList } from '../../../../domain/transfer';
import { isCoded, transferHolds, transferSent } from './transfer.presenter';

const LOUVRE: SavedPlace = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };
const ORSAY: SavedPlace = { id: 'orsay', name: 'Orsay', coordinates: { longitude: 2.3265, latitude: 48.86 } };
const MUSEUMS: TransferredList = { name: 'Musées', icon: 'book', colour: '#2A5BD7', places: [LOUVRE, ORSAY] };

describe('a transfer received', () => {
  it('counts each place once and its lists', () => {
    expect(transferHolds([MUSEUMS, { ...MUSEUMS, name: 'Sorties', places: [ORSAY] }])).toBe('2 places in 2 lists');
  });

  it('counts one place in one list', () => {
    expect(transferHolds([{ ...MUSEUMS, places: [LOUVRE] }])).toBe('1 place in 1 list');
  });
});

describe('the link of a transfer', () => {
  it('is drawn as a QR code up to 1,500 characters', () => {
    expect(isCoded('x'.repeat(1500))).toBe(true);
  });

  it('is not drawn as a QR code beyond', () => {
    expect(isCoded('x'.repeat(1501))).toBe(false);
  });
});

describe('a transfer sent', () => {
  it('is titled after My places and tells it was copied', () => {
    expect(transferSent('https://example.org/#transfer=abc')).toStrictEqual({
      title: 'My places',
      url: 'https://example.org/#transfer=abc',
      copied: 'Link copied'
    });
  });
});
