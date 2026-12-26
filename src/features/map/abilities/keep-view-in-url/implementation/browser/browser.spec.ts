import { firstValueFrom, lastValueFrom, takeUntil, timer, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { locationFragment, pastedFragments, replacedFragment } from './url-fragment';

const onMap = (): boolean => true;

const popped = (state: unknown): Event => Object.assign(new Event('popstate'), { state });

const pastedBy = (event: Event): Promise<readonly string[]> => {
  const target = new EventTarget();
  const pasted = lastValueFrom(pastedFragments(target, { hash: '#place=flore' })().pipe(takeUntil(timer(10)), toArray()));
  target.dispatchEvent(event);
  return pasted;
};

const pastedBeforeTheRouter = (): readonly string[] => {
  const heard: string[] = [];
  const target = new EventTarget();
  const subscription = pastedFragments(target, { hash: '#place=flore' })().subscribe((fragment) => {
    heard.push(fragment);
  });
  target.dispatchEvent(popped(null));
  subscription.unsubscribe();
  return heard;
};

describe('location fragment', () => {
  it('is the hash of the location, without its sign', async () => {
    expect(await firstValueFrom(locationFragment({ hash: '#map=13/48.8566/2.3522' })())).toBe('map=13/48.8566/2.3522');
  });

  it('is empty when the location has no hash', async () => {
    expect(await firstValueFrom(locationFragment({ hash: '' })())).toBe('');
  });
});

describe('replaced fragment', () => {
  it('gives the fragment back once the URL is replaced', async () => {
    expect(await firstValueFrom(replacedFragment(() => Promise.resolve(), onMap)('map=13/48.8566/2.3522'))).toBe(
      'map=13/48.8566/2.3522'
    );
  });

  it('replaces the URL with the fragment as its hash', async () => {
    const urls: string[] = [];

    await firstValueFrom(
      replacedFragment((url) => {
        urls.push(url);
        return Promise.resolve();
      }, onMap)('map=13/48.8566/2.3522')
    );

    expect(urls).toEqual(['#map=13/48.8566/2.3522']);
  });

  it('leaves the URL of another page alone', async () => {
    const urls: string[] = [];
    const written = replacedFragment(
      (url) => {
        urls.push(url);
        return Promise.resolve();
      },
      () => false
    )('map=13/48.8566/2.3522');

    expect([await firstValueFrom(written, { defaultValue: 'nothing' }), ...urls]).toEqual(['nothing']);
  });
});

describe('pasted fragments', () => {
  it('are the hash of an address the app did not write', async () => {
    expect(await pastedBy(popped(null))).toEqual(['place=flore']);
  });

  it('leave out the steps back and forward, on entries the app wrote', async () => {
    expect(await pastedBy(popped({ index: 1 }))).toEqual([]);
  });

  it('leave out an event that tells no state', async () => {
    expect(await pastedBy(new Event('popstate'))).toEqual([]);
  });

  it('wait until the router has handled the address', () => {
    expect(pastedBeforeTheRouter()).toEqual([]);
  });
});
