import type { Observable } from 'rxjs';
import { type RunHelpers, TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { keepViewInUrl } from './keep-view-in-url';
import type { MapView } from './view-fragment';

const EIFFEL_TOWER: MapView = { center: { longitude: 2.294_48, latitude: 48.858_37 }, zoom: 17 };
const VIEW = 'map=17/48.85837/2.29448';
const TRIP = 'from=position';
const BOTH = `${VIEW}&${TRIP}`;
const LINK = 'place=paris-0001';

type Timeline = {
  readonly steps: string;
  readonly kept: string;
  readonly extras: string;
};

const written = (expected: string, values: Readonly<Record<string, string>>, timeline: Timeline): void => {
  new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted)).run(({ cold, hot, expectObservable }: RunHelpers) => {
    const kept$: Observable<string> = keepViewInUrl({ writeFragment: (fragment) => cold('(w|)', { w: fragment }) })(
      hot('v', { v: EIFFEL_TOWER }),
      hot(timeline.steps),
      hot(timeline.kept, { k: LINK, g: undefined }),
      hot(timeline.extras, { e: TRIP, n: '' })
    );
    expectObservable(kept$).toBe(expected, values);
  });
};

describe('keep view in URL, beside an extra part', () => {
  it('writes the extra part after the view', () => {
    written('300ms f', { f: BOTH }, { steps: '', kept: 'g', extras: 'e' });
  });

  it('writes the extra part even while a link is kept', () => {
    written('300ms f', { f: BOTH }, { steps: '', kept: 'k', extras: 'e' });
  });

  it('writes the view alone once the extra part goes', () => {
    written('300ms e 100ms f', { e: BOTH, f: VIEW }, { steps: '', kept: 'g', extras: 'e 400ms n' });
  });

  it('writes the extra part on the entry the history stepped to', () => {
    written('300ms f 99ms f', { f: BOTH }, { steps: '400ms s', kept: 'k', extras: 'e' });
  });

  it('does not write the same extra part twice', () => {
    written('300ms f', { f: BOTH }, { steps: '', kept: 'g', extras: 'e 400ms e' });
  });

  it('writes the link kept once the extra part goes', () => {
    written('300ms e 100ms l', { e: BOTH, l: LINK }, { steps: '', kept: 'k', extras: 'e 400ms n' });
  });

  it('writes the link kept on the entry the history stepped to', () => {
    written('300ms e 100ms l 98ms l', { e: BOTH, l: LINK }, { steps: '500ms s', kept: 'k', extras: 'e 400ms n' });
  });

  it('writes the view alone once the link is let go after the extra part', () => {
    written('300ms e 100ms l 99ms f', { e: BOTH, l: LINK, f: VIEW }, { steps: '', kept: 'k 500ms g', extras: 'e 400ms n' });
  });
});
