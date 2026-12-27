import { describe, expect, it } from 'vitest';
import { storageInMemory } from '#libraries/device-storage/device-storage';
import { lastDeparture } from './last-departure';

describe('the last departure on the device', () => {
  it('is unknown when the app has just been opened', () => {
    expect(lastDeparture(storageInMemory(), () => 5000).absence()).toBeUndefined();
  });

  it('tells for how long the visitor was away', () => {
    const session = storageInMemory();
    lastDeparture(session, () => 0).keepDeparture(2000);

    expect(lastDeparture(session, () => 5000).absence()).toBe(3000);
  });

  it('is kept under the name of the app', () => {
    const session = storageInMemory();
    lastDeparture(session, () => 0).keepDeparture(2000);

    expect(session.getItem('untracked-maps.left-at')).toBe('2000');
  });

  it('is unknown when what was kept is not a time', () => {
    const session = storageInMemory();
    session.setItem('untracked-maps.left-at', 'yesterday');

    expect(lastDeparture(session, () => 5000).absence()).toBeUndefined();
  });
});
