import { map, type Observable, of } from 'rxjs';
import { m } from '#i18n/messages';
import type { LineDepartures } from '../../domain/next-departures';
import type { Station, StationView } from '../../domain/show-station';

const LINES_IN_A_ROW = 4;

const TIMES_IN_A_ROW = 2;

const cut = (line: LineDepartures): LineDepartures => ({ ...line, times: line.times.slice(0, TIMES_IN_A_ROW) });

const rowLinesOf = (view: StationView): readonly LineDepartures[] =>
  view.status === 'open' && view.departures.status === 'known' ? view.departures.lines.slice(0, LINES_IN_A_ROW).map(cut) : [];

const isMetro = ({ tags }: Station['lines'][number]): boolean => tags['route_master'] === 'subway';

const stationTypeText = ({ lines }: Station): string =>
  lines.length > 0 && lines.every(isMetro) ? m.station_type_metro() : m.place_sheet_type_station();

const untimedText = (type: string): string => m.station_row_untimed({ type });

const NONE: StationView = { status: 'none' };

const timedViewOf = (
  id: string,
  timetabled: boolean,
  viewOf: (id: string) => Observable<StationView>
): Observable<StationView> => (timetabled ? viewOf(id) : of(NONE));

const untimedLineOf = (
  id: string,
  timetabled: boolean,
  stationOf: (id: string) => Observable<Station>
): Observable<string | undefined> =>
  timetabled ? of(undefined) : stationOf(id).pipe(map((station) => untimedText(stationTypeText(station))));

export { rowLinesOf, timedViewOf, untimedLineOf, untimedText };
