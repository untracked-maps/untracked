import type { Observable } from 'rxjs';
import { type ExampleForms, typedExamples } from './typed-examples';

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
  (forms: ExampleForms) =>
  (start: Observable<void>, stop: Observable<void>): Observable<string> =>
    typedExamples({ fits: fitsIn(browser), still: browser.media.matchMedia('(prefers-reduced-motion: reduce)').matches })(
      forms
    )({ start, stop });

export { type FieldBrowser, typedExamplesIn };
