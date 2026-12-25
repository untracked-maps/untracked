import { type MenuMeasures, type MenuPlace, menuPlace } from './menu-place';

const MARGIN = 8;

const GAP = 8;

const leftOf = ({ button, menu, viewport }: MenuMeasures): number =>
  Math.max(MARGIN, Math.min(button.left, viewport.width - MARGIN - menu.width));

const menuBelow = (measures: MenuMeasures): MenuPlace => {
  const { button, menu, viewport } = measures;
  const place = menuPlace(measures);
  const below = button.bottom + GAP;
  if (below + menu.height + MARGIN <= viewport.height) {
    return { ...place, top: below, left: leftOf(measures) };
  }
  return place.top === button.top - GAP - menu.height ? { ...place, left: leftOf(measures) } : place;
};

export { menuBelow };
