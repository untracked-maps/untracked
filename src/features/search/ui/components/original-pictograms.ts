import myPlaces from '@material-symbols/svg-400/rounded/favorite-fill.svg?raw';
import cafes from '@material-symbols/svg-400/rounded/local_cafe-fill.svg?raw';
import pharmacies from '@material-symbols/svg-400/rounded/medication-fill.svg?raw';
import restaurants from '@material-symbols/svg-400/rounded/restaurant-fill.svg?raw';
import metro from '@material-symbols/svg-400/rounded/subway-fill.svg?raw';
import type { RowKey } from '../../domain/categories';

type OriginalKey = 'my-places' | 'restaurants' | 'cafes' | 'metro' | 'pharmacies';

type Pictogram = {
  readonly svg: string;
  readonly scale: number;
  readonly thickening?: number;
};

type Pictograms = Readonly<Partial<Record<RowKey, Pictogram>>>;

const ORIGINAL_PICTOGRAMS: Pictograms = {
  'my-places': { svg: myPlaces, scale: 0.96 },
  restaurants: { svg: restaurants, scale: 1.06, thickening: 35 },
  cafes: { svg: cafes, scale: 1 },
  pharmacies: { svg: pharmacies, scale: 1.09, thickening: 4 },
  metro: { svg: metro, scale: 0.91 }
} satisfies Record<OriginalKey, Pictogram>;

export { ORIGINAL_PICTOGRAMS, type OriginalKey, type Pictogram, type Pictograms };
