import { m } from '#i18n/messages';
import { BASEMAPS, type Basemap } from '../../domain/choose-basemap';

type BasemapOption = {
  readonly value: Basemap;
  readonly label: string;
};

const LABELS: Readonly<Record<Basemap, () => string>> = {
  plan: m.basemap_plan,
  satellite: m.basemap_satellite
};

const basemapOptions = (): readonly BasemapOption[] => BASEMAPS.map((value) => ({ value, label: LABELS[value]() }));

const creditsSatellite = (basemap: Basemap): boolean => basemap === 'satellite';

export { basemapOptions, creditsSatellite };
