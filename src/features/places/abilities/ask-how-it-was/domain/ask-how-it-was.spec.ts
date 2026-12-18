import { BehaviorSubject, concatMap, filter, from, map, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { askHowItWas, type Ended, type Memory, type Question } from './ask-how-it-was';

const LILAS = { identifier: 'lilas', name: 'Café des Lilas', geo: { longitude: 2.392, latitude: 48.877 } };
const CANAL = { identifier: 'canal', name: 'Librairie du Canal', geo: { longitude: 2.366, latitude: 48.871 } };
const METRES_PER_DEGREE = 111_195.08;

const northOf = (to: Ended['to'], metres: number, confirmed = false): Ended => ({
  to,
  arrived: confirmed,
  position: { longitude: to.geo.longitude, latitude: to.geo.latitude + metres / METRES_PER_DEGREE }
});

type Step =
  | { readonly kind: 'end'; readonly at: string; readonly end: Ended }
  | { readonly kind: 'return'; readonly at: string; readonly free?: boolean }
  | { readonly kind: 'answer' };
type Run = { readonly question: Question; readonly memory: Memory };
const NONE: Question = { kind: 'none' };
const EMPTY: Memory = { arrivals: [], asked: [] };
const timeOf = (step: Step): Date => new Date('at' in step ? step.at : 0);
const endsOf = (step: Step): readonly Ended[] => (step.kind === 'end' ? [step.end] : []);
const isFreeAt = (step: Step): boolean => step.kind !== 'return' || step.free !== false;

const ran = (steps: readonly Step[], rated: readonly string[] = [], kept: Memory = EMPTY): Run => {
  const memory = new BehaviorSubject<Memory>(kept);
  const played = new Subject<Step>();
  const now = new BehaviorSubject(new Date(0));
  const question = new BehaviorSubject<Question>(NONE);
  played.pipe(map(timeOf)).subscribe(now);
  const free = new BehaviorSubject(true);
  played.pipe(map(isFreeAt)).subscribe(free);
  askHowItWas({
    remembered: () => memory.value,
    remember: (next): void => memory.next(next),
    rated: (identifier) => of(rated.includes(identifier)),
    now: () => now.value
  })({
    ends: played.pipe(concatMap(endsOf)),
    returns: played.pipe(filter(({ kind }) => kind === 'return')),
    free,
    answers: played.pipe(filter(({ kind }) => kind === 'answer'))
  }).subscribe(question);
  from(steps).subscribe(played);
  return { question: question.value, memory: memory.value };
};

const arrived = (to: Ended['to'], at: string, metres = 0): Step => ({ kind: 'end', at, end: northOf(to, metres) });

const arrival = (identifier: string, at: string): Memory['arrivals'][number] => ({
  toLocation: { identifier, name: identifier },
  endTime: at
});

const back = (at: string, free = true): Step => ({ kind: 'return', at, free });

const ASKED_LILAS: Question = { kind: 'asked', place: { identifier: 'lilas', name: 'Café des Lilas' } };

describe('when the visitor is asked', () => {
  it('asks an hour after the arrival', () => {
    expect(ran([arrived(LILAS, '2026-12-18T12:00:00Z'), back('2026-12-18T13:00:00Z')]).question).toEqual(ASKED_LILAS);
  });

  it('asks nothing a second before an hour', () => {
    expect(ran([arrived(LILAS, '2026-12-18T12:00:00Z'), back('2026-12-18T12:59:59Z')]).question).toEqual(NONE);
  });

  it('asks two days after the arrival', () => {
    expect(ran([arrived(LILAS, '2026-12-18T12:00:00Z'), back('2026-12-20T12:00:00Z')]).question).toEqual(ASKED_LILAS);
  });

  it('asks nothing a second after two days', () => {
    expect(ran([arrived(LILAS, '2026-12-18T12:00:00Z'), back('2026-12-20T12:00:01Z')]).question).toEqual(NONE);
  });
});

describe('a guidance that leads to a place', () => {
  it('counts a guidance ended just under 250 metres from the place', () => {
    expect(ran([arrived(LILAS, '2026-12-18T12:00:00Z', 249.9), back('2026-12-18T13:00:00Z')]).question).toEqual(ASKED_LILAS);
  });

  it('counts an arrival confirmed 2 kilometres from the place', () => {
    const confirmed: Step = { kind: 'end', at: '2026-12-18T12:00:00Z', end: northOf(LILAS, 2000, true) };

    expect(ran([confirmed, back('2026-12-18T13:00:00Z')]).question).toEqual(ASKED_LILAS);
  });

  it('does not count a guidance ended 250 metres from the place', () => {
    expect(ran([arrived(LILAS, '2026-12-18T12:00:00Z', 250), back('2026-12-18T13:00:00Z')]).question).toEqual(NONE);
  });

  it('does not count an arrival confirmed without a known position', () => {
    const unlocated: Step = { kind: 'end', at: '2026-12-18T12:00:00Z', end: { to: LILAS, arrived: true, position: undefined } };

    expect(ran([unlocated, back('2026-12-18T13:00:00Z')]).question).toEqual(NONE);
  });
});

describe('what the device keeps', () => {
  it('asks about the first arrival at a place', () => {
    const steps = [
      arrived(LILAS, '2026-12-18T12:00:00Z'),
      arrived(LILAS, '2026-12-18T12:30:00Z'),
      back('2026-12-18T13:10:00Z')
    ];

    expect(ran(steps).question).toEqual(ASKED_LILAS);
  });

  it('does not keep an arrival at a place already asked about', () => {
    const asked: Memory = { arrivals: [], asked: ['lilas'] };

    expect(ran([arrived(LILAS, '2027-01-18T12:00:00Z')], [], asked).memory).toEqual(asked);
  });

  it('forgets an arrival older than two days when another is kept', () => {
    const steps = [arrived(LILAS, '2026-12-18T12:00:00Z'), arrived(CANAL, '2026-12-20T12:00:01Z')];

    expect(ran(steps).memory.arrivals.map(({ toLocation }) => toLocation.identifier)).toEqual(['canal']);
  });

  it('keeps an arrival of exactly two days when another is kept', () => {
    const steps = [arrived(LILAS, '2026-12-18T12:00:00Z'), arrived(CANAL, '2026-12-20T12:00:00Z')];

    expect(ran(steps).memory.arrivals.map(({ toLocation }) => toLocation.identifier)).toEqual(['lilas', 'canal']);
  });

  it('keeps the place and the time of the arrival', () => {
    expect(ran([arrived(LILAS, '2026-12-18T12:00:00Z')]).memory.arrivals).toEqual([
      { toLocation: { identifier: 'lilas', name: 'Café des Lilas' }, endTime: '2026-12-18T12:00:00.000Z' }
    ]);
  });

  it('remembers the place asked about and forgets its arrival', () => {
    expect(ran([arrived(LILAS, '2026-12-18T12:00:00Z'), back('2026-12-18T13:00:00Z')]).memory).toEqual({
      arrivals: [],
      asked: ['lilas']
    });
  });

  it('forgets the arrivals older than two days when asking about another', () => {
    const kept: Memory = {
      arrivals: [arrival('canal', '2026-12-15T12:00:00Z'), arrival('lilas', '2026-12-18T12:00:00Z')],
      asked: []
    };

    expect(ran([back('2026-12-18T13:00:00Z')], [], kept).memory.arrivals).toEqual([]);
  });

  it('keeps the other arrivals when asking about one', () => {
    const steps = [
      arrived(LILAS, '2026-12-18T10:00:00Z'),
      arrived(CANAL, '2026-12-18T12:30:00Z'),
      back('2026-12-18T13:00:00Z')
    ];

    expect(ran(steps).memory.arrivals.map(({ toLocation }) => toLocation.identifier)).toEqual(['canal']);
  });
});

describe('the place asked about', () => {
  it('asks about the most recent arrival first', () => {
    const steps = [
      arrived(CANAL, '2026-12-18T10:00:00Z'),
      arrived(LILAS, '2026-12-18T11:00:00Z'),
      back('2026-12-18T13:00:00Z')
    ];

    expect(ran(steps).question).toEqual(ASKED_LILAS);
  });

  it('asks about the next arrival when the most recent place is rated', () => {
    const steps = [
      arrived(LILAS, '2026-12-18T10:00:00Z'),
      arrived(CANAL, '2026-12-18T11:00:00Z'),
      back('2026-12-18T13:00:00Z')
    ];

    expect(ran(steps, ['canal']).question).toEqual(ASKED_LILAS);
  });

  it('remembers nothing when every place due is rated', () => {
    const steps = [arrived(LILAS, '2026-12-18T12:00:00Z'), back('2026-12-18T13:00:00Z')];

    expect(ran(steps, ['lilas']).memory.asked).toEqual([]);
  });

  it('asks nothing when something is open', () => {
    expect(ran([arrived(LILAS, '2026-12-18T12:00:00Z'), back('2026-12-18T13:00:00Z', false)]).question).toEqual(NONE);
  });

  it('stops asking once the visitor answers', () => {
    const steps: readonly Step[] = [arrived(LILAS, '2026-12-18T12:00:00Z'), back('2026-12-18T13:00:00Z'), { kind: 'answer' }];

    expect(ran(steps).question).toEqual(NONE);
  });
});
