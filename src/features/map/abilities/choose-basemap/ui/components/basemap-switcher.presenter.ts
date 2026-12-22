import { m } from '#i18n/messages';
import { BASEMAPS, type Basemap } from '../../domain/choose-basemap';

type BasemapOption = {
  readonly value: Basemap;
  readonly label: string;
};

const LABELS: Readonly<Record<Basemap, () => string>> = {
  plan: m.basemap_plan,
  transit: m.basemap_transit,
  satellite: m.basemap_satellite,
  bike: m.basemap_bike
};

const basemapOptions = (): readonly BasemapOption[] => BASEMAPS.map((value) => ({ value, label: LABELS[value]() }));

export { basemapOptions };
