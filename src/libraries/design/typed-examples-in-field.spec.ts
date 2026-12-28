import { NEVER, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { type FieldBrowser, typedExamplesIn } from './typed-examples-in-field';

const LONG = 'restaurant open tomorrow 75008';

const SHORT = 'pizzeria open tonight';

const STILL = '(prefers-reduced-motion: reduce)';

const canvasOf = (width: number): NonNullable<FieldBrowser['canvas']> => ({ font: '', measureText: () => ({ width }) });

const browserOf = (canvas: FieldBrowser['canvas'], matches = false): FieldBrowser => ({
  field: { clientWidth: 100 },
  style: { font: '16px serif', paddingLeft: '10px', paddingRight: '10px' },
  canvas,
  media: { matchMedia: (query) => ({ matches: matches && query === STILL }) }
});

const framesOf = (browser: FieldBrowser): readonly string[] => {
  const frames: string[] = [];
  new TestScheduler((actual, expected) => expect(actual).toEqual(expected)).run(({ flush }) => {
    typedExamplesIn(browser)({ long: [LONG], short: [SHORT] })(of(undefined), NEVER).subscribe((frame) => {
      frames.push(frame);
    });
    flush();
  });
  return frames;
};

describe('the examples typed in the search field', () => {
  it('are the long forms when they fit the room left by the padding', () => {
    expect(framesOf(browserOf(canvasOf(80)))).toContain(LONG);
  });

  it('are the short forms when the long ones are wider than the room left by the padding', () => {
    expect(framesOf(browserOf(canvasOf(90)))).toContain(SHORT);
  });

  it('are the long forms when no text can be measured', () => {
    expect(framesOf(browserOf(null))).toContain(LONG);
  });

  it('are measured in the font of the field', () => {
    const canvas = canvasOf(0);
    framesOf(browserOf(canvas));
    expect(canvas.font).toBe('16px serif');
  });

  it('are none when the visitor prefers less motion', () => {
    expect(framesOf(browserOf(canvasOf(0), true))).toEqual([]);
  });
});
