import type { Observable } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { typedExamples } from './typed-examples';

type ExampleForms = Parameters<ReturnType<typeof typedExamples>>[0];

type Helpers = Pick<Parameters<Parameters<TestScheduler['run']>[0]>[0], 'hot' | 'expectObservable'>;

type Inputs = {
  readonly forms?: ExampleForms;
  readonly fits?: boolean;
  readonly still?: boolean;
  readonly start?: string;
  readonly stop?: string;
};

const FORMS: ExampleForms = { long: ['ab', 'c'], short: ['d'] };

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

const typedIn =
  ({ hot }: Pick<Helpers, 'hot'>) =>
  ({ forms = FORMS, fits = true, still = false, start = 's', stop = '-' }: Inputs): Observable<string> =>
    typedExamples({ fits: () => fits, still })(forms)({
      start: hot(start, { s: undefined }),
      stop: hot(stop, { x: undefined })
    });

const TYPED = { a: 'a', b: 'ab', c: 'c', d: 'd', e: '' };

describe('the examples typed in the empty search field', () => {
  it('are typed letter by letter, held, then erased, one after the other', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(typedIn(helpers)({})).toBe('932ms a 31ms b 849ms a 11ms e 31ms c 849ms (ee|)', TYPED);
    });
  });

  it('are the short forms when the long ones do not fit', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(typedIn(helpers)({ fits: false })).toBe('932ms d 849ms (ee|)', TYPED);
    });
  });

  it('are the short forms when one of the long ones does not fit', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(
          typedExamples({ fits: (text) => text === 'c', still: false })(FORMS)({
            start: helpers.hot('s', { s: undefined }),
            stop: helpers.hot('-')
          })
        )
        .toBe('932ms d 849ms (ee|)', TYPED);
    });
  });

  it('wait for the start', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(typedIn(helpers)({ forms: { long: ['c'], short: [] }, start: '--s' }))
        .toBe('934ms c 849ms (ee|)', TYPED);
    });
  });

  it('are typed once', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(typedIn(helpers)({ forms: { long: ['c'], short: [] }, start: 's 1999ms s' }))
        .toBe('932ms c 849ms (ee|)', TYPED);
    });
  });

  it('stop and clear the field once the visitor wakes it', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(typedIn(helpers)({ stop: '940ms x' })).toBe('932ms a 7ms (e|)', TYPED);
    });
  });

  it('are none when the visitor prefers less motion', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(typedIn(helpers)({ still: true })).toBe('|', TYPED);
    });
  });
});
