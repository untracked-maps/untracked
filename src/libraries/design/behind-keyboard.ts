type ListBox = {
  readonly top: number;
  readonly tallest: number;
  readonly content: number;
};

type Viewport = EventTarget & Pick<VisualViewport, 'height' | 'offsetTop' | 'scale'>;

const ENDLESS: Viewport = Object.assign(new EventTarget(), { height: Number.POSITIVE_INFINITY, offsetTop: 0, scale: 1 });

const viewportOf = ({ visualViewport }: { readonly visualViewport: Viewport | null }): Viewport => visualViewport ?? ENDLESS;

const roomBehindKeyboard = (
  { top, tallest, content }: ListBox,
  { height, scale }: Pick<Viewport, 'height' | 'scale'>
): number => {
  const visibleBottom = height * scale;
  return top + content > visibleBottom ? Math.max(0, top + tallest - visibleBottom) : 0;
};

export { roomBehindKeyboard, viewportOf };
