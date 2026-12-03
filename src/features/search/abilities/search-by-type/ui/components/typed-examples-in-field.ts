import type { Observable } from 'rxjs';
import { m } from '#i18n/messages';
import { typedExamples } from '../../domain/typed-examples';

type FieldBrowser = {
  readonly field: Pick<HTMLInputElement, 'clientWidth'>;
  readonly style: Pick<CSSStyleDeclaration, 'font' | 'paddingLeft' | 'paddingRight'>;
  readonly canvas: { font: string; readonly measureText: (text: string) => { readonly width: number } } | null;
  readonly media: { readonly matchMedia: (query: string) => { readonly matches: boolean } };
};

const fitsIn = ({ field, style, canvas }: FieldBrowser): ((text: string) => boolean) => {
  const room = field.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight);
  if (canvas !== null) {
    canvas.font = style.font;
  }
  return (text) => canvas === null || canvas.measureText(text).width <= room;
};

const typedExamplesIn =
  (browser: FieldBrowser) =>
  (start: Observable<void>, stop: Observable<void>): Observable<string> =>
    typedExamples({ fits: fitsIn(browser), still: browser.media.matchMedia('(prefers-reduced-motion: reduce)').matches })({
      long: [m.search_examples_restaurant(), m.search_examples_bakery()],
      short: [m.search_examples_pizzeria_short(), m.search_examples_bakery_short()]
    })({ start, stop });

export { type FieldBrowser, typedExamplesIn };
