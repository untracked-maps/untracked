import { describe, expect, it } from 'vitest';
import { missedStylesForgotten } from './missed-styles';

const kept = (nothing: string): string => `seen[href] = ${nothing}; }, (err) => { seen[href] = ${nothing};\n\t\tthrow err; });`;

describe('the loading of the style sheets written by the bundler', () => {
  it('forgets a style sheet that was missed, not one that loaded', () => {
    expect(missedStylesForgotten(kept('void 0'))).toBe(
      'seen[href] = void 0; }, (err) => { delete seen[href];\n\t\tthrow err; });'
    );
  });

  it('forgets it too once the bundler writes undefined in full', () => {
    expect(missedStylesForgotten(kept('undefined'))).toBe(
      'seen[href] = undefined; }, (err) => { delete seen[href];\n\t\tthrow err; });'
    );
  });

  it('is refused when the bundler no longer writes it so', () => {
    expect(() => missedStylesForgotten('seen.add(href);')).toThrow(
      'The bundler no longer keeps a missed style sheet the way the app corrects.'
    );
  });
});
