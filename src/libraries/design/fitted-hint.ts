import { type ComboboxHints, hintThatFits } from './combobox.presenter';

const roomIn = (input: HTMLInputElement, style: CSSStyleDeclaration): number =>
  input.clientWidth - Number.parseFloat(style.paddingInlineStart) - Number.parseFloat(style.paddingInlineEnd);

const refitted = (input: HTMLInputElement, hints: () => ComboboxHints, show: (hint: string) => void) => (): void => {
  const canvas = document.createElement('canvas').getContext('2d');
  const style = getComputedStyle(input);
  if (canvas !== null) {
    canvas.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    show(hintThatFits(hints(), roomIn(input, style), (text) => canvas.measureText(text).width));
  }
};

const fittedHint =
  (hints: () => ComboboxHints, show: (hint: string) => void) =>
  (input: HTMLInputElement): (() => void) => {
    const refit = refitted(input, hints, show);
    const observer = new ResizeObserver(refit);
    observer.observe(input);
    document.fonts.ready.then(refit, refit);
    return (): void => observer.disconnect();
  };

export { fittedHint };
