import { describe, expect, it } from 'vitest';
import { slowedBy, trafficBetween } from './fake-traffic';

const PARIS = { longitude: 2.35, latitude: 48.85 };
const SAINT_DENIS = { longitude: 2.36, latitude: 48.936 };
const CRETEIL = { longitude: 2.455, latitude: 48.79 };

const levelAt = (instant: string): string | undefined => {
  const traffic = trafficBetween(PARIS, PARIS, new Date(instant));
  return traffic.kind === 'usual' ? traffic.level : undefined;
};

describe('the usual traffic of the fake service', () => {
  it.each([
    ['2026-12-07T04:59Z', 'light'],
    ['2026-12-07T05:00Z', 'moderate'],
    ['2026-12-07T06:00Z', 'heavy'],
    ['2026-12-07T07:00Z', 'severe'],
    ['2026-12-07T08:00Z', 'heavy'],
    ['2026-12-07T09:00Z', 'moderate'],
    ['2026-12-07T15:59Z', 'moderate'],
    ['2026-12-07T16:00Z', 'heavy'],
    ['2026-12-07T18:59Z', 'heavy'],
    ['2026-12-07T19:00Z', 'moderate'],
    ['2026-12-07T21:00Z', 'light'],
    ['2026-12-11T17:30Z', 'heavy'],
    ['2026-12-12T08:59Z', 'light'],
    ['2026-12-12T09:00Z', 'moderate'],
    ['2026-12-12T19:00Z', 'light'],
    ['2026-12-13T14:59Z', 'light'],
    ['2026-12-13T15:00Z', 'moderate'],
    ['2026-12-13T19:00Z', 'light']
  ])('at %s is %s, in the time of Paris', (instant, level) => {
    expect(levelAt(instant)).toBe(level);
  });

  it('belongs to the hour it starts in', () => {
    expect(trafficBetween(PARIS, PARIS, new Date('2026-12-11T17:59:59Z'))).toEqual({
      kind: 'usual',
      level: 'heavy',
      hour: new Date('2026-12-11T17:00:00Z')
    });
  });

  it('is known when the trip leaves Paris', () => {
    expect(trafficBetween(PARIS, CRETEIL, new Date('2026-12-08T10:15Z')).kind).toBe('usual');
  });

  it('is known when the trip arrives in Paris', () => {
    expect(trafficBetween(SAINT_DENIS, PARIS, new Date('2026-12-08T10:15Z')).kind).toBe('usual');
  });

  it('is not known on a trip outside Paris', () => {
    expect(trafficBetween(SAINT_DENIS, CRETEIL, new Date('2026-12-08T10:15Z'))).toEqual({ kind: 'free-flow' });
  });

  it.each([
    ['on the west limit of', 'usual', { longitude: 2.22, latitude: 48.85 }],
    ['on the east limit of', 'usual', { longitude: 2.47, latitude: 48.85 }],
    ['on the south limit of', 'usual', { longitude: 2.35, latitude: 48.81 }],
    ['on the north limit of', 'usual', { longitude: 2.35, latitude: 48.91 }],
    ['west of', 'free-flow', { longitude: 2.21, latitude: 48.85 }],
    ['east of', 'free-flow', { longitude: 2.48, latitude: 48.85 }],
    ['south of', 'free-flow', { longitude: 2.35, latitude: 48.8 }],
    ['north of', 'free-flow', { longitude: 2.35, latitude: 48.92 }]
  ])('of a trip %s Paris is %s', (_, kind, place) => {
    expect(trafficBetween(place, place, new Date('2026-12-08T10:15Z')).kind).toBe(kind);
  });
});

describe('the time lost in the usual traffic', () => {
  it.each([
    ['light', 1],
    ['moderate', 1.25],
    ['heavy', 1.5],
    ['severe', 2]
  ] as const)('multiplies the time on free-flowing roads in %s traffic by %f', (level, factor) => {
    expect(slowedBy({ kind: 'usual', level, hour: new Date('2026-12-08T10:00Z') })).toBe(factor);
  });

  it('is none on free-flowing roads', () => {
    expect(slowedBy({ kind: 'free-flow' })).toBe(1);
  });
});
