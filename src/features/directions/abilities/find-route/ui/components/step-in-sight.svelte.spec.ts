import { describe, expect, it, onTestFinished } from 'vitest';
import { broughtInSight } from './step-in-sight';

const LINE = 40;

const LINES_BEFORE = 20;

const lineOf = (): HTMLElement =>
  Object.assign(document.createElement('li'), { style: `display: block; block-size: ${LINE}px` });

const currentStepShown = (): HTMLElement => {
  const list = Object.assign(document.createElement('ol'), {
    style: 'position: fixed; inset: 0 0 auto; margin: 0; padding: 0; block-size: 200px; overflow-y: auto'
  });
  const current = lineOf();
  list.append(...Array.from({ length: LINES_BEFORE }, lineOf), current, ...Array.from({ length: LINES_BEFORE }, lineOf));
  document.body.append(list);
  onTestFinished(() => list.remove());
  return current;
};

describe('the step under way in the list of the steps', () => {
  it('comes to the middle of the list', () => {
    const current = currentStepShown();

    broughtInSight(current);

    expect(current.getBoundingClientRect().top).toBe((200 - LINE) / 2);
  });
});
