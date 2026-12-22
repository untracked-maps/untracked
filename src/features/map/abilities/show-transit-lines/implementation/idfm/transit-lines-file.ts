import { type FetchFile, type Trace, tracesFrom } from '../../../../implementation/idfm/idfm-export';
import type { TransitLine, TransitMode } from '../../domain/show-transit-lines';

const TRANSIT_LINES_DATASET = 'traces-du-reseau-ferre-idf';

const TRANSIT_LINES_QUERY = 'select=geo_shape,mode,colourweb_hexa,res_com';

const MODES: ReadonlyMap<unknown, TransitMode> = new Map([
  ['METRO', 'metro'],
  ['RER', 'rer'],
  ['TRAIN', 'train'],
  ['TER', 'train'],
  ['TRAMWAY', 'tram']
]);

const WEB_COLOUR = /^[0-9a-f]{6}$/iu;

const NUMBERED_LINE = /^(?:METRO|RER|TRAIN|(?<tram>T)RAM) (?<number>\w+)$/u;

const colourOf = (colour: unknown): string | undefined =>
  typeof colour === 'string' && WEB_COLOUR.test(colour) ? `#${colour}` : undefined;

const numberOf = (name: unknown): string | undefined => {
  const { tram = '', number } = (typeof name === 'string' ? NUMBERED_LINE.exec(name)?.groups : undefined) ?? {};
  return number === undefined ? undefined : `${tram}${number}`;
};

const lineOf = ({ properties, path }: Trace): TransitLine => ({
  mode: MODES.get(Reflect.get(properties, 'mode')) ?? 'other',
  number: numberOf(Reflect.get(properties, 'res_com')),
  colour: colourOf(Reflect.get(properties, 'colourweb_hexa')),
  path
});

const transitLinesFrom = async (fetchFile: FetchFile): Promise<readonly TransitLine[]> =>
  (await tracesFrom(fetchFile, TRANSIT_LINES_DATASET, TRANSIT_LINES_QUERY)).map(lineOf);

export { transitLinesFrom };
