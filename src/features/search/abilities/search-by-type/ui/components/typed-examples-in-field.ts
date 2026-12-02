import type { Observable } from 'rxjs';
import { m } from '#i18n/messages';
import { typedExamples } from '../../domain/typed-examples';

const fitsIn = (field: HTMLInputElement): ((text: string) => boolean) => {
  const style = getComputedStyle(field);
  const context = document.createElement('canvas').getContext('2d');
  const room = field.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight);
  if (context !== null) {
    context.font = style.font;
  }
  return (text) => context === null || context.measureText(text).width <= room;
};

const typedExamplesIn = (field: HTMLInputElement, start: Observable<void>, stop: Observable<void>): Observable<string> =>
  typedExamples({ fits: fitsIn(field), still: matchMedia('(prefers-reduced-motion: reduce)').matches })({
    long: [m.search_examples_restaurant(), m.search_examples_bakery()],
    short: [m.search_examples_pizzeria_short(), m.search_examples_bakery_short()]
  })({ start, stop });

export { typedExamplesIn };
