import { defer, EMPTY, NEVER, type Observable, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { prepareToReceive, receiveShare } from './receive-share';

const seenIn = (values: Observable<unknown>): readonly unknown[] => {
  const seen: unknown[] = [];
  values.subscribe({
    next: (value) => {
      seen.push(value);
    },
    complete: () => {
      seen.push('done');
    }
  });
  return seen;
};

describe('getting ready to receive a shared text', () => {
  it('says nothing but that it is done in the installed app', () => {
    const ready = prepareToReceive({ isInstalledApp: () => true, installs: () => NEVER, prepare: () => of('ready') })();

    expect(seenIn(ready)).toEqual(['done']);
  });

  it('waits for the app to be installed', () => {
    const prepared = new Subject<void>();
    prepareToReceive({ isInstalledApp: () => false, installs: () => NEVER, prepare: () => prepared })().subscribe();

    expect(prepared.observed).toBe(false);
  });

  it('happens once, however often the browser says that the app is installed', () => {
    const prepared = new Subject<string>();
    const seen = seenIn(prepared);
    prepareToReceive({
      isInstalledApp: () => false,
      installs: () => of(1, 2),
      prepare: () =>
        defer(() => {
          prepared.next('prepared');
          return EMPTY;
        })
    })().subscribe();

    expect(seen).toEqual(['prepared']);
  });
});

describe('a text shared to the app', () => {
  it('is received', () => {
    expect(seenIn(receiveShare({ sharedText: () => 'Louvre', forget: () => undefined })())).toEqual(['Louvre', 'done']);
  });

  it('is not received when there is none', () => {
    expect(seenIn(receiveShare({ sharedText: () => undefined, forget: () => undefined })())).toEqual(['done']);
  });

  it('is forgotten as soon as it is received', () => {
    const forgotten = new Subject<void>();
    const seen = seenIn(forgotten);
    receiveShare({ sharedText: () => 'Louvre', forget: () => forgotten.complete() })().subscribe();

    expect(seen).toEqual(['done']);
  });
});
