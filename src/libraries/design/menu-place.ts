type Box = {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
};

type Size = {
  readonly width: number;
  readonly height: number;
};

type MenuSide = 'above' | 'below';

type MenuMeasures = {
  readonly button: Box;
  readonly menu: Size;
  readonly viewport: Size;
  readonly prefers?: MenuSide;
};

type MenuPlace = {
  readonly top: number;
  readonly left: number;
  readonly maxHeight: number;
};

const MARGIN = 8;

const GAP = 8;

const within = (value: number, lowest: number, highest: number): number => Math.max(lowest, Math.min(value, highest));

const lastLeft = ({ menu, viewport }: MenuMeasures): number => viewport.width - MARGIN - menu.width;

const lastTop = ({ menu, viewport }: MenuMeasures): number => viewport.height - MARGIN - menu.height;

const topAbove = ({ button, menu }: MenuMeasures): number | undefined =>
  menu.height <= button.top - GAP - MARGIN ? button.top - GAP - menu.height : undefined;

const topBelow = ({ button, menu, viewport }: MenuMeasures): number | undefined =>
  menu.height <= viewport.height - button.bottom - GAP - MARGIN ? button.bottom + GAP : undefined;

const verticalTop = (measures: MenuMeasures): number | undefined =>
  measures.prefers === 'below' ? (topBelow(measures) ?? topAbove(measures)) : (topAbove(measures) ?? topBelow(measures));

const alignedLeft = ({ button, menu, prefers }: MenuMeasures): number =>
  prefers === 'below' ? button.left : button.right - menu.width;

const besideLeft = ({ button, menu, viewport }: MenuMeasures): number =>
  button.left > viewport.width - button.right ? button.left - GAP - menu.width : button.right + GAP;

const menuPlace = (measures: MenuMeasures): MenuPlace => {
  const maxHeight = measures.viewport.height - 2 * MARGIN;
  const top = verticalTop(measures);
  return top === undefined
    ? {
        top: within(measures.button.bottom - measures.menu.height, MARGIN, lastTop(measures)),
        left: within(besideLeft(measures), MARGIN, lastLeft(measures)),
        maxHeight
      }
    : { top, left: within(alignedLeft(measures), MARGIN, lastLeft(measures)), maxHeight };
};

export { type MenuSide, menuPlace };
