import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { shareWorkerInBrowser } from './share-worker-in-browser';

const NOTHING = { defaultValue: 'nothing' };

const registering = (home: string): Promise<readonly unknown[]> => {
  const asked: unknown[] = [];
  shareWorkerInBrowser(
    {
      register: (...args) => {
        asked.push(...args);
        return Promise.reject(new Error('Not registered'));
      }
    },
    home
  )().subscribe();
  return Promise.resolve(asked);
};

describe('the worker that receives the shares, in this browser', () => {
  it('watches the folder of the shares alone', async () => {
    expect(await registering('/base/')).toEqual(['/base/service-worker.js', { scope: '/base/share/' }]);
  });

  it('is given up when the browser refuses it', async () => {
    const refused = shareWorkerInBrowser({ register: () => Promise.reject(new Error('Refused')) }, '/')();

    expect(await firstValueFrom(refused, NOTHING)).toBe('nothing');
  });

  it('is given up in a browser without workers', async () => {
    expect(await firstValueFrom(shareWorkerInBrowser(undefined, '/')(), NOTHING)).toBe('nothing');
  });
});
