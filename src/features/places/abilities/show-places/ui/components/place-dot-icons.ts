import { placeDotSvg } from '#libraries/place-dots/place-dot';
import DRAWINGS from '../../../../ui/components/place-dot-drawings.json' with { type: 'json' };
import { PLACE_DOT_ICON_PREFIX } from './place-dot-icon';

type PlaceDotIcon = {
  readonly id: string;
  readonly svg: string;
};

const placeDotIcons: readonly PlaceDotIcon[] = Object.entries(DRAWINGS).map(([family, drawing]) => ({
  id: `${PLACE_DOT_ICON_PREFIX}${family}`,
  svg: placeDotSvg(drawing)
}));

export { placeDotIcons };
