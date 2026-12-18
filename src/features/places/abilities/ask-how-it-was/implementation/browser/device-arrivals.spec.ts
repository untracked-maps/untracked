import { BehaviorSubject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { deviceArrivals } from './device-arrivals';

const KEY = 'untracked-arrivals';

const storedAs = (text: string | null): Pick<Storage, 'getItem' | 'setItem'> => {
  const kept = new BehaviorSubject(text);
  return {
    getItem: (key) => (key === KEY ? kept.value : null),
    setItem: (key, value): void => kept.next(key === KEY ? value : null)
  };
};

const ARRIVAL = { toLocation: { identifier: 'fake-paris-0047', name: 'Institut Sylvie' }, endTime: '2026-12-18T12:00:00.000Z' };

describe('the arrivals kept on the device', () => {
  it('are none on a first visit', () => {
    expect(deviceArrivals(storedAs(null)).remembered()).toEqual({ arrivals: [], asked: [] });
  });

  it('are read back once kept', () => {
    const storage = storedAs(null);
    deviceArrivals(storage).remember({ arrivals: [ARRIVAL], asked: ['fake-paris-0012'] });

    expect(deviceArrivals(storage).remembered()).toEqual({ arrivals: [ARRIVAL], asked: ['fake-paris-0012'] });
  });

  it('are none when the device keeps something else than JSON', () => {
    expect(deviceArrivals(storedAs('{')).remembered()).toEqual({ arrivals: [], asked: [] });
  });

  it('are none when the device keeps something else than lists', () => {
    expect(deviceArrivals(storedAs('{"arrivals":3,"asked":"fake-paris-0012"}')).remembered()).toEqual({
      arrivals: [],
      asked: []
    });
  });

  it('leave out a place asked about without an identifier', () => {
    expect(deviceArrivals(storedAs('{"asked":["",4,"fake-paris-0012"]}')).remembered().asked).toEqual(['fake-paris-0012']);
  });

  it('leave out an arrival without a time', () => {
    const stored = JSON.stringify({ arrivals: [{ ...ARRIVAL, endTime: 'midi' }] });

    expect(deviceArrivals(storedAs(stored)).remembered().arrivals).toEqual([]);
  });

  it('leave out an arrival without a place name', () => {
    const stored = JSON.stringify({ arrivals: [{ ...ARRIVAL, toLocation: { identifier: 'fake-paris-0047', name: '' } }] });

    expect(deviceArrivals(storedAs(stored)).remembered().arrivals).toEqual([]);
  });

  it('leave out an arrival without a place identifier', () => {
    const stored = JSON.stringify({ arrivals: [{ ...ARRIVAL, toLocation: { name: 'Institut Sylvie' } }] });

    expect(deviceArrivals(storedAs(stored)).remembered().arrivals).toEqual([]);
  });

  it('are read back with their time in UTC', () => {
    const stored = JSON.stringify({ arrivals: [{ ...ARRIVAL, endTime: '2026-12-18T13:00:00+01:00' }] });

    expect(deviceArrivals(storedAs(stored)).remembered().arrivals).toEqual([ARRIVAL]);
  });
});
