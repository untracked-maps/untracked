import { catchError, concat, exhaustMap, map, type Observable, of, startWith, switchMap, take } from 'rxjs';
import { ACCESSES, type Access, LINES, type Lines, linesRead, type StreetAddress, TERRACES, type Terrace } from './typed-lines';

type Tags = Readonly<Partial<Record<string, string>>>;

type Place = {
  readonly id: string;
  readonly name: string;
  readonly address?: { readonly houseNumber?: string; readonly street?: string; readonly addressCountry?: string };
  readonly website?: string;
  readonly phone?: string;
  readonly tags?: Tags;
};

type Correction = {
  readonly dateModified: string;
  readonly changes: Lines;
};

type Account = {
  readonly displayName: string;
};

type Ask = {
  readonly id: string;
  readonly changes: Lines;
};

type Sent = 'sent' | 'conflict';

type Correcting =
  | { readonly status: 'idle' | 'sending' | 'signed out' | 'conflict' | 'failed' }
  | { readonly status: 'sent'; readonly id: string; readonly changes: Lines };

type SendCorrection = (id: string, correction: Correction) => Observable<Sent>;

type KeptCorrection = (id: string) => Observable<Correction | undefined>;

type CorrectPlacePorts = {
  readonly sendCorrection: SendCorrection;
  readonly keptCorrection: KeptCorrection;
  readonly account: () => Observable<Account | undefined>;
  readonly now: () => Date;
};

type CorrectPlaceInputs = {
  readonly asked: Observable<Ask>;
};

const TERRACE_TAG = 'outdoor_seating';

const HOURS_TAG = 'opening_hours';

const SHOWN_FOR_DAYS = 7;

const DAY_IN_MILLISECONDS = 86_400_000;

const IDLE: Correcting = { status: 'idle' };

const SENDING: Correcting = { status: 'sending' };

const optionOf = <Option extends string>(options: readonly Option[], value: string | undefined): Option | undefined =>
  options.find((option) => option === value);

const streetAddressOf = ({ address }: Place): StreetAddress | undefined => {
  if (address?.street === undefined) {
    return undefined;
  }
  const { houseNumber, street } = address;
  return houseNumber === undefined ? { street } : { houseNumber, street };
};

const isChanged = <Value>(after: Value | undefined, before: Value | undefined): after is Value =>
  after !== undefined && JSON.stringify(after) !== JSON.stringify(before);

const linesOf = (place: Place): Lines => {
  const address = streetAddressOf(place);
  const terrace = optionOf<Terrace>(TERRACES, place.tags?.[TERRACE_TAG]);
  const wheelchair = optionOf<Access>(ACCESSES, place.tags?.['wheelchair']);
  return linesRead({
    name: place.name,
    address,
    website: place.website,
    phone: place.phone,
    openingHours: place.tags?.[HOURS_TAG],
    terrace,
    wheelchair
  });
};

const changesOf = (before: Lines, after: Lines): Lines => ({
  ...(isChanged(after.name, before.name) ? { name: after.name } : {}),
  ...(isChanged(after.address, before.address) ? { address: after.address } : {}),
  ...(isChanged(after.website, before.website) ? { website: after.website } : {}),
  ...(isChanged(after.phone, before.phone) ? { phone: after.phone } : {}),
  ...(isChanged(after.openingHours, before.openingHours) ? { openingHours: after.openingHours } : {}),
  ...(isChanged(after.terrace, before.terrace) ? { terrace: after.terrace } : {}),
  ...(isChanged(after.wheelchair, before.wheelchair) ? { wheelchair: after.wheelchair } : {})
});

const countOf = (changes: Lines): number => LINES.filter((line) => changes[line] !== undefined).length;

const isRecent = (correction: Correction, now: Date): boolean =>
  now.getTime() - Date.parse(correction.dateModified) < SHOWN_FOR_DAYS * DAY_IN_MILLISECONDS;

const recentOf = (correction: Correction | undefined, now: Date): Lines =>
  correction !== undefined && isRecent(correction, now) ? correction.changes : {};

const sentWith =
  ({ sendCorrection, keptCorrection, account, now }: CorrectPlacePorts) =>
  ({ id, changes }: Ask): Observable<Correcting> =>
    account().pipe(
      take(1),
      switchMap((signedIn) =>
        signedIn === undefined
          ? of<Correcting>({ status: 'signed out' })
          : concat(
              of(SENDING),
              keptCorrection(id).pipe(
                take(1),
                switchMap((kept) => {
                  const at = now();
                  return sendCorrection(id, { dateModified: at.toISOString(), changes: { ...recentOf(kept, at), ...changes } });
                }),
                take(1),
                map((sent): Correcting => (sent === 'sent' ? { status: 'sent', id, changes } : { status: 'conflict' })),
                catchError(() => of<Correcting>({ status: 'failed' }))
              )
            )
      )
    );

const isAsked = ({ changes }: Ask): boolean => countOf(changes) > 0;

const correctPlace =
  (ports: CorrectPlacePorts) =>
  ({ asked }: CorrectPlaceInputs): Observable<Correcting> =>
    asked.pipe(
      exhaustMap((ask) => (isAsked(ask) ? sentWith(ports)(ask) : of(IDLE))),
      startWith(IDLE)
    );

export {
  type Account,
  type Ask,
  type Correcting,
  type Correction,
  type CorrectPlacePorts,
  changesOf,
  correctPlace,
  countOf,
  HOURS_TAG,
  isRecent,
  type KeptCorrection,
  linesOf,
  type Place,
  recentOf,
  type SendCorrection,
  type Sent,
  TERRACE_TAG
};
