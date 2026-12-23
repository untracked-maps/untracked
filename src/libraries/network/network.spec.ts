import { firstValueFrom, from, timer } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { forgetMissedStyles, onlineIn, whenOnlineIn } from './network';

type Browser = Parameters<typeof onlineIn>[0];

const browserAnswering = (states: boolean[]): Browser =>
  Object.assign(new EventTarget(), {
    navigator: {
      get onLine(): boolean {
        return states.shift() === true;
      }
    }
  });

describe('the network', () => {
  it('is followed as it goes and comes back', () => {
    const browser = browserAnswering([true, false, true]);
    const seen: boolean[] = [];
    onlineIn(browser).subscribe((online) => {
      seen.push(online);
    });
    browser.dispatchEvent(new Event('offline'));
    browser.dispatchEvent(new Event('online'));

    expect(seen).toEqual([true, false, true]);
  });
});

type Loading = { readonly load: () => Promise<string>; readonly asked: () => number };

const failingFirst = (times: number, meanwhile: () => void = (): void => undefined): Loading => {
  const answers = [...Array.from({ length: times }, () => 'missed'), 'the file'];
  const asked: string[] = [];
  return {
    asked: () => asked.length,
    load: (): Promise<string> => {
      const answer = answers[asked.length] ?? 'the file';
      asked.push(answer);
      meanwhile();
      return answer === 'missed' ? Promise.reject(new Error(answer)) : Promise.resolve(answer);
    }
  };
};

type Network = Browser & { readonly turn: (online: boolean) => void };

const networkThatIs = (first: boolean): Network => {
  const states = [first];
  const host = Object.assign(new EventTarget(), {
    navigator: {
      get onLine(): boolean {
        return states.at(-1) === true;
      }
    }
  });
  return Object.assign(host, {
    turn: (online: boolean): void => {
      states.push(online);
      host.dispatchEvent(new Event(online ? 'online' : 'offline'));
    }
  });
};

const settled = (): Promise<unknown> => firstValueFrom(timer(0));

describe('what is loaded once online', () => {
  it('comes at once with the network', async () => {
    expect(await whenOnlineIn(networkThatIs(true), 0)(failingFirst(0).load)).toBe('the file');
  });

  it('comes without the network when the browser has kept it', async () => {
    expect(await whenOnlineIn(networkThatIs(false), 0)(failingFirst(0).load)).toBe('the file');
  });

  it('is not asked again while the network is missing', async () => {
    const network = networkThatIs(false);
    const loading = failingFirst(1);
    from(whenOnlineIn(network, 0)(loading.load)).subscribe();
    await settled();
    network.turn(false);
    await settled();

    expect(loading.asked()).toBe(1);
  });

  it('comes by itself when the network returns', async () => {
    const network = networkThatIs(false);
    const loaded = whenOnlineIn(network, 0)(failingFirst(1).load);
    await settled();
    network.turn(true);

    expect(await loaded).toBe('the file');
  });

  it('is asked again when the network left while it was on its way', async () => {
    const network = networkThatIs(true);
    const loaded = whenOnlineIn(network, 0)(failingFirst(1, () => network.turn(false)).load);
    await settled();
    network.turn(true);

    expect(await loaded).toBe('the file');
  });

  it('is asked again when the network returned before the failure was known', async () => {
    const network = networkThatIs(false);

    expect(await whenOnlineIn(network, 0)(failingFirst(1, () => network.turn(true)).load)).toBe('the file');
  });

  it('waits through each loss of the network', async () => {
    const network = networkThatIs(false);
    const loaded = whenOnlineIn(network, 0)(failingFirst(2, () => network.turn(false)).load);
    await settled();
    network.turn(true);
    await settled();
    network.turn(true);

    expect(await loaded).toBe('the file');
  });
});

describe('what is still missing once online', () => {
  it('comes when the network answers only a while after its return', async () => {
    const network = networkThatIs(false);
    const loaded = whenOnlineIn(network, 0)(failingFirst(4).load);
    await settled();
    network.turn(true);

    expect(await loaded).toBe('the file');
  });

  it('fails when it is still missing after the return of the network', async () => {
    const network = networkThatIs(false);
    const loaded = whenOnlineIn(network, 0)(failingFirst(5).load);
    await settled();
    network.turn(true);

    await expect(loaded).rejects.toThrow('missed');
  });

  it('is asked again after a pause', async () => {
    const network = networkThatIs(false);
    const loading = failingFirst(3);
    from(whenOnlineIn(network, 60_000)(loading.load)).subscribe();
    await settled();
    network.turn(true);
    await settled();

    expect(loading.asked()).toBe(2);
  });

  it('fails when it is missing with the network', async () => {
    await expect(whenOnlineIn(networkThatIs(true), 0)(failingFirst(1).load)).rejects.toThrow('missed');
  });
});

type Page = Parameters<typeof forgetMissedStyles>[0];

const capturing = (target: EventTarget): Pick<EventTarget, 'addEventListener'> => {
  const listen = target.addEventListener.bind(target);
  return {
    addEventListener: (type, listener, options): void => {
      if (typeof options === 'object' && options.capture === true) {
        listen(type, listener);
      }
    }
  };
};

const linkIn = (told: string[], rel?: string): Page => {
  const link = new EventTarget();
  return Object.assign(link, capturing(link), rel === undefined ? {} : { rel }, {
    remove: (): void => {
      told.push('removed');
    }
  });
};

const removedAfter = (event: string, rel?: string): readonly string[] => {
  const told: string[] = [];
  const link = linkIn(told, rel);
  forgetMissedStyles(link).subscribe();
  link.dispatchEvent(new Event(event));
  return told;
};

describe('a style sheet that did not load', () => {
  it('leaves the page, so that it is asked again', () => {
    expect(removedAfter('error', 'stylesheet')).toEqual(['removed']);
  });

  it('stays once loaded', () => {
    expect(removedAfter('load', 'stylesheet')).toEqual([]);
  });

  it('is the only thing to leave the page', () => {
    expect([removedAfter('error', 'modulepreload'), removedAfter('error')]).toEqual([[], []]);
  });
});
