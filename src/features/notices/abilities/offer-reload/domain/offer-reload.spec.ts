import { from, lastValueFrom, NEVER, of, takeUntil, timer, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { offerReload } from './offer-reload';

type Situation = {
  readonly missed?: Parameters<ReturnType<typeof offerReload>>[0]['missed'];
  readonly online?: readonly boolean[];
  readonly busy?: readonly boolean[];
};

const offeredOver = ({ missed = of('a file'), online = [true], busy = [false] }: Situation): Promise<readonly boolean[]> =>
  lastValueFrom(offerReload({ online: () => from(online) })({ missed, busy: from(busy) }).pipe(takeUntil(timer(0)), toArray()));

describe('offer to reload', () => {
  it('offers nothing while every part of the app came', async () => {
    expect(await offeredOver({ missed: NEVER })).toEqual([false]);
  });

  it('offers it once a part was missed', async () => {
    expect(await offeredOver({})).toEqual([false, true]);
  });

  it('offers it once for several parts missed', async () => {
    expect(await offeredOver({ missed: of('a file', 'another file') })).toEqual([false, true]);
  });

  it('waits for the network, without which the app would be lost', async () => {
    expect(await offeredOver({ online: [false, true] })).toEqual([false, true]);
  });

  it('leaves its place to another message, then takes it again', async () => {
    expect(await offeredOver({ busy: [false, true, false] })).toEqual([false, true, false, true]);
  });
});
