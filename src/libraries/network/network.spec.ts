import { describe, expect, it } from 'vitest';
import { onlineIn } from './network';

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
