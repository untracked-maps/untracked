import { EMPTY, firstValueFrom, lastValueFrom, takeUntil, tap, timer, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { escapePresses } from './escape-presses';
import { historyEntry } from './history-entry';
import { historySteps } from './history-steps';

const keyPress = (key: string): Event => Object.assign(new Event('keydown'), { key });

const historyStep = (state: unknown): Event => Object.assign(new Event('popstate'), { state });

const pressesOf = (events: readonly Event[]): number => {
  const presses: unknown[] = [];
  const target = new EventTarget();
  const subscription = escapePresses(target).subscribe((press) => {
    presses.push(press);
  });
  events.map((event) => target.dispatchEvent(event));
  subscription.unsubscribe();
  return presses.length;
};

const stepsOf = async (events: readonly Event[]): Promise<number> => {
  const target = new EventTarget();
  const steps = lastValueFrom(historySteps(target).pipe(takeUntil(timer(10)), toArray()));
  events.map((event) => target.dispatchEvent(event));
  return (await steps).length;
};

const listenersInOrder = async (): Promise<readonly string[]> => {
  const order: string[] = [];
  const target = new EventTarget();
  const told = (): void => {
    order.push('app');
  };
  const step = firstValueFrom(historySteps(target).pipe(tap(told)));
  target.addEventListener('popstate', () => {
    order.push('router');
  });
  target.dispatchEvent(historyStep({}));
  await step;
  return order;
};

const callsOf = async (change: 'add' | 'leave' | 'none'): Promise<readonly string[]> => {
  const calls: string[] = [];
  const entry = historyEntry(
    () => {
      calls.push('pushed');
      return Promise.resolve();
    },
    {
      back: (): void => {
        calls.push('back');
      }
    }
  );
  await lastValueFrom(change === 'none' ? EMPTY : entry[change](), { defaultValue: undefined });
  return calls;
};

describe('presses of the Escape key', () => {
  it('tell each press of the Escape key', () => {
    expect(pressesOf([keyPress('Escape'), keyPress('Escape')])).toBe(2);
  });

  it('ignore the other keys', () => {
    expect(pressesOf([keyPress('Enter')])).toBe(0);
  });

  it('ignore what is not a key press', () => {
    expect(pressesOf([new Event('keydown')])).toBe(0);
  });
});

describe('history steps', () => {
  it('tell each step to an entry the app knows', async () => {
    expect(await stepsOf([historyStep({}), historyStep({})])).toBe(2);
  });

  it('ignore an address typed or pasted, which comes without a state', async () => {
    expect(await stepsOf([historyStep(null)])).toBe(0);
  });

  it('ignore what is not a step in the history', async () => {
    expect(await stepsOf([new Event('popstate')])).toBe(0);
  });

  it('are told once the router, which listens after the app, knows where it is', async () => {
    expect(await listenersInOrder()).toEqual(['router', 'app']);
  });
});

describe('the history entry', () => {
  it('is added by pushing an entry', async () => {
    expect(await callsOf('add')).toEqual(['pushed']);
  });

  it('is left by stepping back', async () => {
    expect(await callsOf('leave')).toEqual(['back']);
  });

  it('is left alone until a change is asked for', async () => {
    expect(await callsOf('none')).toEqual([]);
  });
});
