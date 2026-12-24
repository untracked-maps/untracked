import { BehaviorSubject, NEVER, type Observable, of, Subject, throwError } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { FindLink, SharedLink } from './linked-place';
import { readMapLink } from './read-map-link';

const PIN: SharedLink = { kind: 'pin', at: { latitude: 48.854_04, longitude: 2.332_63 } };

const LINK = 'https://www.google.com/maps?q=48.85404,2.33263';

const findsPin: FindLink = (text) => (text === LINK ? PIN : undefined);

const expected = (run: (helpers: Parameters<Parameters<TestScheduler['run']>[0]>[0]) => void): void =>
  new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted)).run(run);

const reading = (
  query: Observable<string>,
  entered: Observable<string> = NEVER,
  find: FindLink = findsPin
): ReturnType<ReturnType<typeof readMapLink>> =>
  readMapLink({ loadLinkFinder: () => of(find) })({ query, entered, received: entered });

const linkIn = (text: string, find: FindLink = (): SharedLink => PIN): unknown => {
  const seen = new BehaviorSubject<unknown>(undefined);
  reading(of(text), NEVER, find).link.subscribe(seen);
  return seen.value;
};

describe('the link read in the search', () => {
  it('is none before anything is typed', () => {
    expected(({ cold, expectObservable }) => {
      expectObservable(reading(cold('')).link).toBe('u', { u: undefined });
    });
  });

  it('is what the link points to', () => {
    expected(({ cold, expectObservable }) => {
      expectObservable(reading(cold('-l', { l: LINK })).link).toBe('up', { u: undefined, p: PIN });
    });
  });

  it('is none for a text that does not look like a link', () => {
    const loads: string[] = [];
    readMapLink({
      loadLinkFinder: () => {
        loads.push('loaded');
        return of(findsPin);
      }
    })({ query: of('café de flore'), entered: NEVER, received: NEVER })
      .link.subscribe()
      .unsubscribe();

    expect(loads).toEqual([]);
  });

  it('looks like a link with maps in it', () => {
    expected(({ cold, expectObservable }) => {
      expectObservable(reading(cold('-l', { l: 'maps.apple.com/?ll=1,2' }), NEVER, () => PIN).link).toBe('up', {
        u: undefined,
        p: PIN
      });
    });
  });

  it('looks like a link with goo.gl in it', () => {
    expected(({ cold, expectObservable }) => {
      expectObservable(reading(cold('-l', { l: 'GOO.GL/abc' }), NEVER, () => PIN).link).toBe('up', { u: undefined, p: PIN });
    });
  });

  it('does not take a word holding maps for a link', () => {
    expected(({ cold, expectObservable }) => {
      expectObservable(reading(cold('-l', { l: 'mapsy' }), NEVER, () => PIN).link).toBe('uu', { u: undefined });
    });
  });

  it('loads the reading of links once', () => {
    const loads: string[] = [];
    const read = readMapLink({
      loadLinkFinder: () => {
        loads.push('loaded');
        return of(findsPin);
      }
    })({ query: of(LINK, LINK), entered: of(LINK), received: of(LINK) });
    read.link.subscribe();
    read.entered.subscribe();
    read.received.subscribe();

    expect(loads).toEqual(['loaded']);
  });

  it('is none when the reading of links cannot be loaded', () => {
    expected(({ cold, expectObservable }) => {
      expectObservable(
        readMapLink({ loadLinkFinder: () => throwError(() => new Error('The chunk answered 404.')) })({
          query: cold('-l', { l: LINK }),
          entered: NEVER,
          received: NEVER
        }).link
      ).toBe('uu', { u: undefined });
    });
  });

  it('is read once the reading of links missed is asked again, for the next link typed', () => {
    expected(({ cold, expectObservable }) => {
      const answers = ['#', 'f'];
      expectObservable(
        readMapLink({ loadLinkFinder: () => cold(answers.shift() ?? '#', { f: findsPin }) })({
          query: cold('-ll', { l: LINK }),
          entered: NEVER,
          received: NEVER
        }).link
      ).toBe('uup', { u: undefined, p: PIN });
    });
  });

  it('is shared between its viewers', () => {
    const query = new Subject<string>();
    const { link } = reading(query);
    const seen: unknown[] = [];
    link.subscribe();
    query.next(LINK);
    link.subscribe((shared) => {
      seen.push(shared);
    });

    expect(seen).toEqual([PIN]);
  });
});

describe('two coordinates pasted alone', () => {
  it.each(['48.8606, 2.3376', ' -48.8606,-2.3376 ', '8.5,122.25'])('are read as a link: "%s"', (text) => {
    expect(linkIn(text)).toEqual(PIN);
  });

  it.each(['48, 2', '48.8606', '48.8606, 2', '48, 2.3376', 'n48.8606, 2.3376', '48.8606, 2.3376n'])(
    'are not read from other numbers: "%s"',
    (text) => {
      expect(linkIn(text)).toBeUndefined();
    }
  );
});

describe('a short link pasted', () => {
  const findsShort: FindLink = () => ({ kind: 'short' });

  it('is the name written before it', () => {
    expect(linkIn('Café de Flore https://maps.app.goo.gl/a', findsShort)).toEqual({ kind: 'name', name: 'Café de Flore' });
  });

  it('is short with no other word', () => {
    expect(linkIn('https://maps.app.goo.gl/a', findsShort)).toEqual({ kind: 'short' });
  });
});

describe('the link read once nobody looks', () => {
  it('stops reading the search', () => {
    const query = new Subject<string>();
    reading(query).link.subscribe().unsubscribe();

    expect(query.observed).toBe(false);
  });
});

describe('pressing Enter on a link', () => {
  const entered = (text: string, find: FindLink = findsPin): unknown => {
    const seen: unknown[] = [];
    reading(NEVER, of(text), find).entered.subscribe((outcome) => {
      seen.push(outcome);
    });
    return seen;
  };

  it('opens what the link points to', () => {
    expect(entered(LINK)).toEqual([{ kind: 'opened', link: PIN }]);
  });

  it('searches the name of a link to a name', () => {
    expect(entered(LINK, () => ({ kind: 'name', name: 'Café de Flore' }))).toEqual([
      { kind: 'searched', text: 'Café de Flore' }
    ]);
  });

  it('does nothing with a short link', () => {
    expect(entered(LINK, () => ({ kind: 'short' }))).toEqual([{ kind: 'short' }]);
  });

  it('searches the words written with a short link', () => {
    expect(entered('Café de Flore https://maps.app.goo.gl/a', () => ({ kind: 'short' }))).toEqual([
      { kind: 'searched', text: 'Café de Flore' }
    ]);
  });

  it('searches a text that is no link', () => {
    expect(entered('café de flore')).toEqual([{ kind: 'searched', text: 'café de flore' }]);
  });

  it('searches a text that looks like a link but is none', () => {
    expect(entered('https://www.example.com/maps')).toEqual([{ kind: 'searched', text: 'https://www.example.com/maps' }]);
  });
});
