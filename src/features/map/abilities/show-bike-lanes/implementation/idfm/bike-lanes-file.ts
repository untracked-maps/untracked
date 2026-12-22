import { type FetchFile, type Trace, tracesFrom } from '../../../../implementation/idfm/idfm-export';
import type { BikeLane, BikeLaneKind } from '../../domain/show-bike-lanes';
import type { Bounds } from '../../domain/squares';

const BIKE_LANES_DATASET = 'amenagements-velo-en-ile-de-france';

const PEDESTRIAN_STREET = 'rue pietonne';

const KINDS: readonly (readonly [BikeLaneKind, RegExp])[] = [
  ['track', /^(?:piste|voie verte|chemin service site propre|DSC piste)/u],
  ['lane', /^(?:bande|voie bus|chaucidou|shoulder)/u],
  ['contraflow', /^DSC/u],
  ['shared', /^(?:chemin dedie|autre chemin velo|cheminement)/u]
];

const queryIn = ({ west, south, east, north }: Bounds): string =>
  new URLSearchParams({
    select: 'geo_shape,ad,ag,nv',
    where: `in_bbox(geo_point_2d,${south},${west},${north},${east}) and (ad is not null or ag is not null or nv="${PEDESTRIAN_STREET}")`
  }).toString();

const kindOf = (properties: object): BikeLaneKind | undefined => {
  const sides = [Reflect.get(properties, 'ad'), Reflect.get(properties, 'ag')].filter((side) => typeof side === 'string');
  const [kind] = KINDS.find(([, named]) => sides.some((side) => named.test(side))) ?? [];
  return kind ?? (Reflect.get(properties, 'nv') === PEDESTRIAN_STREET ? 'shared' : undefined);
};

const laneOf = ({ properties, path }: Trace): readonly BikeLane[] => {
  const kind = kindOf(properties);
  return kind === undefined ? [] : [{ kind, path }];
};

const bikeLanesFrom = async (fetchFile: FetchFile, bounds: Bounds): Promise<readonly BikeLane[]> =>
  (await tracesFrom(fetchFile, BIKE_LANES_DATASET, queryIn(bounds))).flatMap(laneOf);

export { bikeLanesFrom };
