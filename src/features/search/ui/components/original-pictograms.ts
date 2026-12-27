import myPlaces from '@material-symbols/svg-400/rounded/favorite.svg?raw';
import cafes from '@material-symbols/svg-400/rounded/local_cafe.svg?raw';
import pharmacies from '@material-symbols/svg-400/rounded/medication.svg?raw';
import restaurants from '@material-symbols/svg-400/rounded/restaurant.svg?raw';
import metro from '@material-symbols/svg-400/rounded/subway.svg?raw';
import type { RowKey } from '../../domain/categories';

type OriginalKey = 'my-places' | 'restaurants' | 'cafes' | 'metro' | 'pharmacies';

type Pictograms = Readonly<Partial<Record<RowKey, string>>>;

const ORIGINAL_PICTOGRAMS: Pictograms = {
  'my-places': myPlaces,
  restaurants,
  cafes,
  pharmacies,
  metro
} satisfies Record<OriginalKey, string>;

export { ORIGINAL_PICTOGRAMS, type OriginalKey, type Pictograms };
