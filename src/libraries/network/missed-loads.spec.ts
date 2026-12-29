import { describe, expect, it } from 'vitest';
import { loadsMissedIn, tellingMissedLoads, type WhenOnline } from './network';

const asked: WhenOnline = (load) => load();

const missing = (): Promise<never> => Promise.reject(new Error('missed'));

const coming = (): Promise<'the file'> => Promise.resolve('the file');

const missedIn = (host: EventTarget): readonly unknown[] => {
  const told: unknown[] = [];
  loadsMissedIn(host).subscribe(() => {
    told.push('missed');
  });
  return told;
};

describe('the loads missed for good', () => {
  it('are told', async () => {
    const host = new EventTarget();
    const told = missedIn(host);
    await tellingMissedLoads(host, asked)(missing).catch(() => undefined);

    expect(told).toEqual(['missed']);
  });

  it('are told under the name that the page listens to', () => {
    const host = new EventTarget();
    const told = missedIn(host);
    host.dispatchEvent(new Event('load-missed'));

    expect(told).toEqual(['missed']);
  });

  it('still fail for the one who asked', async () => {
    const host = new EventTarget();

    await expect(tellingMissedLoads(host, asked)(missing)).rejects.toThrow('missed');
  });

  it('still fail as they did where nobody can be told', async () => {
    await expect(tellingMissedLoads({}, asked)(missing)).rejects.toThrow('missed');
  });

  it('do not count a load that comes', async () => {
    const host = new EventTarget();
    const told = missedIn(host);
    await tellingMissedLoads(host, asked)(coming);

    expect(told).toEqual([]);
  });

  it('give what came to the one who asked', async () => {
    const host = new EventTarget();

    expect(await tellingMissedLoads(host, asked)(coming)).toBe('the file');
  });
});
