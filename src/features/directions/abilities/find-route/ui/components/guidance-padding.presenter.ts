import type { MapCovers } from '#libraries/design/map-covers';

type Padding = { readonly top: number; readonly bottom: number; readonly left: number; readonly right: number };

const ROOM_OF_THE_ARROW = 120;

const topOf = ({ topBarBottom, besideSheet, sheet }: MapCovers, height: number): number =>
  sheet.layout === 'side' ? Math.max(0, Math.min(topBarBottom, height - besideSheet - ROOM_OF_THE_ARROW)) : topBarBottom;

const bottomOf = ({ aboveSheet, besideSheet, sheet }: MapCovers): number => {
  if (sheet.layout === 'side') {
    return besideSheet;
  }
  return Number.isFinite(sheet.height) ? sheet.height + aboveSheet : 0;
};

const guidancePadding = (covers: MapCovers, height: number): Padding => ({
  top: topOf(covers, height),
  bottom: bottomOf(covers),
  left: covers.sheet.layout === 'side' ? covers.sheet.end : 0,
  right: 0
});

export { guidancePadding };
