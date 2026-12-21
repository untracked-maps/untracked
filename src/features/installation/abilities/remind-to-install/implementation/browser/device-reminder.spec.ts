import { describe, expect, it } from 'vitest';
import type { Memory } from '../../domain/remind-to-install';
import { deviceReminder } from './device-reminder';

const NOTHING_KEPT: Memory = { days: [], used: false, later: [] };

const keptAs = (text: string | null): Memory => deviceReminder({ getItem: () => text, setItem: () => undefined }).remembered();

describe('the memory of the reminder on the device', () => {
  it('is written as text under its own key', () => {
    const written: (readonly [string, string])[] = [];
    const setItem = (key: string, value: string): void => {
      written.push([key, value]);
    };
    deviceReminder({ getItem: () => null, setItem }).remember({ days: ['2026-12-21'], used: true, later: [] });

    expect(written).toEqual([['untracked-install-reminder', '{"days":["2026-12-21"],"used":true,"later":[]}']]);
  });

  it('is read under the same key', () => {
    const getItem = (key: string): string | null =>
      key === 'untracked-install-reminder' ? '{"days":["2026-12-21"],"used":true,"later":["2026-12-22"]}' : null;

    expect(deviceReminder({ getItem, setItem: () => undefined }).remembered()).toEqual({
      days: ['2026-12-21'],
      used: true,
      later: ['2026-12-22']
    });
  });

  it.each([
    ['nothing', null],
    ['a broken text', '{'],
    ['null', 'null'],
    ['another shape', '{"days":"2026-12-21","used":"yes","later":{}}'],
    ['days that are not days', '{"days":[3,"tomorrow","2026-13-45","+002026-12-21","2026-12-21T10:00Z"],"later":[null]}']
  ])('is empty when the device holds %s', (_, text) => {
    expect(keptAs(text)).toEqual(NOTHING_KEPT);
  });
});
