import { describe, expect, it } from 'vitest';
import { addressAtOpening } from './address-at-opening';

const VIEW = 'map=17/48.8606/2.3376';

describe('the address at opening', () => {
  it.each([
    ['nothing', 'without a fragment', '', undefined],
    ['nothing', 'without a fragment, after a view was written', '', VIEW],
    ['nothing', 'without a fragment, after an empty one was written', '', ''],
    ['last-view', 'on the view the app wrote', VIEW, VIEW],
    ['link', 'on a view the app never wrote', VIEW, undefined],
    ['link', 'on another view than the one the app wrote', VIEW, 'map=16/48.8606/2.3376'],
    ['link', 'on a place the app kept', `${VIEW}&place=paris-0001`, `${VIEW}&place=paris-0001`],
    ['link', 'on a list the app kept', 'list=abc', 'list=abc']
  ] as const)('is %s %s', (address, _, fragment, written) => {
    expect(addressAtOpening({ fragment, written })).toBe(address);
  });
});
