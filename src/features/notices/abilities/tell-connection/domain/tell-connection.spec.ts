import { from, lastValueFrom, type ObservedValueOf, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { tellConnection } from './tell-connection';

type Connection = ObservedValueOf<ReturnType<ReturnType<typeof tellConnection>>>;

const toldOver = (...states: readonly boolean[]): Promise<readonly Connection[]> =>
  lastValueFrom(tellConnection({ online: () => from(states) })().pipe(toArray()));

describe('tell the connection', () => {
  it('says nothing while the network never leaves', async () => {
    expect(await toldOver(true, true)).toEqual([]);
  });

  it('says that the network left, then that it came back', async () => {
    expect(await toldOver(true, false, true)).toEqual(['lost', 'restored']);
  });

  it('says at once that the network is missing when the app opens without it', async () => {
    expect(await toldOver(false)).toEqual(['lost']);
  });

  it('says each loss and each return once', async () => {
    expect(await toldOver(true, false, false, true, true, false)).toEqual(['lost', 'restored', 'lost']);
  });
});
