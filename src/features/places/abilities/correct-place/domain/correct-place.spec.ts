import { lastValueFrom, type Observable, of, throwError, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Account, type Ask, type Correcting, type Correction, correctPlace, recentOf, type Sent } from './correct-place';

const NOW = new Date('2026-12-18T12:00:00.000Z');

const ACCOUNT: Account = { displayName: 'Hérisson des Lilas' };

const ASK: Ask = { id: 'cafe', changes: { phone: '+33 1 45 51 00 01' } };

type Served = Parameters<typeof correctPlace>[0] & { readonly sent: Correction[] };

const serving = ({
  answer = of<Sent>('sent'),
  kept,
  signedIn = true
}: {
  readonly answer?: Observable<Sent>;
  readonly kept?: Correction;
  readonly signedIn?: boolean;
} = {}): Served => {
  const sent: Correction[] = [];
  return {
    sent,
    sendCorrection: (_id: string, correction: Correction): Observable<Sent> => {
      sent.push(correction);
      return answer;
    },
    keptCorrection: (): Observable<Correction | undefined> => of(kept, undefined),
    account: (): Observable<Account | undefined> => of(signedIn === true ? ACCOUNT : undefined, ACCOUNT),
    now: (): Date => NOW
  };
};

const statesOf = (served: Served, ...asks: readonly Ask[]): Promise<readonly Correcting[]> =>
  lastValueFrom(correctPlace(served)({ asked: of(...asks) }).pipe(toArray()));

describe('a correction kept', () => {
  it.each([
    { hours: 167, changes: { name: 'Café du Canal' } },
    { hours: 168, changes: {} }
  ])('$hours hours ago shows $changes', ({ hours, changes }) => {
    const dateModified = new Date(NOW.getTime() - hours * 3_600_000).toISOString();
    expect(recentOf({ dateModified, changes: { name: 'Café du Canal' } }, NOW)).toStrictEqual(changes);
  });

  it('shows nothing when there is none', () => {
    expect(recentOf(undefined, NOW)).toStrictEqual({});
  });
});

describe('a correction asked', () => {
  it('is sent dated now', async () => {
    const served = serving();
    await statesOf(served, ASK);
    expect(served.sent).toStrictEqual([{ dateModified: '2026-12-18T12:00:00.000Z', changes: ASK.changes }]);
  });

  it('is told sending, then sent', async () => {
    expect(await statesOf(serving(), ASK)).toStrictEqual([
      { status: 'idle' },
      { status: 'sending' },
      { status: 'sent', id: 'cafe', changes: ASK.changes }
    ]);
  });

  it('adds the lines of the former correction', async () => {
    const served = serving({
      kept: { dateModified: '2026-12-17T12:00:00.000Z', changes: { name: 'Café du Canal', phone: '0' } }
    });
    await statesOf(served, ASK);
    expect(served.sent[0]?.changes).toStrictEqual({ name: 'Café du Canal', phone: '+33 1 45 51 00 01' });
  });

  it('forgets a former correction of 7 days', async () => {
    const served = serving({ kept: { dateModified: '2026-12-11T12:00:00.000Z', changes: { name: 'Café du Canal' } } });
    await statesOf(served, ASK);
    expect(served.sent[0]?.changes).toStrictEqual(ASK.changes);
  });

  it('is not sent without an account', async () => {
    expect(await statesOf(serving({ signedIn: false }), ASK)).toStrictEqual([{ status: 'idle' }, { status: 'signed out' }]);
  });

  it('is not sent without a change', async () => {
    const served = serving();
    await statesOf(served, { id: 'cafe', changes: {} });
    expect(served.sent).toStrictEqual([]);
  });

  it('is told of a conflict', async () => {
    expect((await statesOf(serving({ answer: of('conflict') }), ASK)).at(-1)).toStrictEqual({ status: 'conflict' });
  });

  it('is told of a failure', async () => {
    expect((await statesOf(serving({ answer: throwError(() => new Error('down')) }), ASK)).at(-1)).toStrictEqual({
      status: 'failed'
    });
  });

  it('takes the first answer of the service', async () => {
    expect((await statesOf(serving({ answer: of<Sent[]>('conflict', 'sent') }), ASK)).at(-1)).toStrictEqual({
      status: 'conflict'
    });
  });

  it('may be sent again once answered', async () => {
    const served = serving();
    await statesOf(served, ASK, ASK);
    expect(served.sent).toHaveLength(2);
  });
});
