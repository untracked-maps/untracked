import { Subject, type Subscription } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { screenAwake } from './screen-awake';

type Page = Parameters<typeof screenAwake>[1];

type ScreenLock = { readonly release: () => Promise<void> };

type Device = {
  readonly locks: string[];
  readonly page: Page;
  readonly turn: (state: DocumentVisibilityState) => void;
  readonly awake: (refused?: boolean) => Subscription;
};

const tick = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

const device = (): Device => {
  const locks: string[] = [];
  const turns = new Subject<DocumentVisibilityState>();
  const state = new Map<'now', DocumentVisibilityState>([['now', 'visible']]);
  const listeners: (readonly [string, () => void])[] = [];
  turns.subscribe((now) => {
    state.set('now', now);
    listeners.filter(([type]) => type === 'visibilitychange').map(([, listener]) => listener());
  });
  const page: Page = {
    get visibilityState(): DocumentVisibilityState {
      return state.get('now') ?? 'visible';
    },
    addEventListener: (type, listener): void => {
      listeners.push([type, listener]);
    },
    removeEventListener: (type, listener): void => {
      listeners.splice(
        listeners.findIndex(([added, heard]) => added === type && heard === listener),
        1
      );
    }
  };
  const lockNumbered = (number: number): ScreenLock => ({
    release: (): Promise<void> => {
      locks.push(`released ${number}`);
      return Promise.reject(new Error('already released'));
    }
  });
  const request = (refused: boolean): Promise<ScreenLock> => {
    locks.push(`screen ${locks.length}`);
    return refused ? Promise.reject(new Error('not allowed')) : Promise.resolve(lockNumbered(locks.length - 1));
  };
  return {
    locks,
    page,
    turn: (now): void => {
      turns.next(now);
    },
    awake: (refused = false): Subscription => screenAwake({ request: () => request(refused) }, page).subscribe()
  };
};

describe('the screen kept on', () => {
  it('asks the device to keep the screen on', () => {
    const phone = device();
    phone.awake();
    expect(phone.locks).toStrictEqual(['screen 0']);
  });

  it('lets the screen sleep once the guidance ends', async () => {
    const phone = device();
    const awake = phone.awake();
    await tick();
    awake.unsubscribe();
    expect(phone.locks).toStrictEqual(['screen 0', 'released 0']);
  });

  it('asks again when the visitor comes back to the page', async () => {
    const phone = device();
    phone.awake();
    await tick();
    phone.turn('hidden');
    phone.turn('visible');
    expect(phone.locks).toStrictEqual(['screen 0', 'released 0', 'screen 2']);
  });

  it('keeps the guidance going when the device refuses', async () => {
    const phone = device();
    const awake = phone.awake(true);
    await tick();
    expect(awake.closed).toBe(false);
  });

  it('keeps the guidance going on a browser that cannot keep the screen on', () => {
    expect(screenAwake(undefined, device().page).subscribe().closed).toBe(false);
  });
});
