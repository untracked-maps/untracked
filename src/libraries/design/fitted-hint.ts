import { type ComboboxHints, hintThatFits } from './combobox.presenter';

const roomIn = (input: HTMLInputElement, style: CSSStyleDeclaration): number =>
  input.getBoundingClientRect().width - Number.parseFloat(style.paddingInlineStart) - Number.parseFloat(style.paddingInlineEnd);

const drawnWidth =
  (input: HTMLInputElement, style: CSSStyleDeclaration) =>
  (text: string): number => {
    const ruler = document.createElement('span');
    ruler.textContent = text;
    const { fontFamily, fontSize, fontWeight, fontOpticalSizing, letterSpacing } = style;
    const drawn = { fontFamily, fontSize, fontWeight, fontOpticalSizing, letterSpacing };
    Object.assign(ruler.style, drawn, { position: 'absolute', whiteSpace: 'nowrap' });
    input.after(ruler);
    const { width } = ruler.getBoundingClientRect();
    ruler.remove();
    return width;
  };

const refitted = (input: HTMLInputElement, hints: () => ComboboxHints, show: (hint: string) => void) => (): void => {
  const style = getComputedStyle(input);
  show(hintThatFits(hints(), roomIn(input, style), drawnWidth(input, style)));
};

const fittedHint =
  (hints: () => ComboboxHints, show: (hint: string) => void) =>
  (input: HTMLInputElement): (() => void) => {
    const refit = refitted(input, hints, show);
    const observer = new ResizeObserver(refit);
    observer.observe(input);
    document.fonts.ready.then(refit);
    return (): void => observer.disconnect();
  };

export { fittedHint };
