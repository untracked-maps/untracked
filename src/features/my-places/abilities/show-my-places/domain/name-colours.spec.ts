import { describe, expect, it } from 'vitest';
import { nameColourOf } from './name-colours';

describe('the name of one of my places', () => {
  it('takes the colour of its list, darkened, in the light theme', () => {
    expect(nameColourOf('#D63A7A', 'light')).toBe('#a72d5f');
  });

  it('darkens the colour of a dark list as well', () => {
    expect(nameColourOf('#0E8A94', 'light')).toBe('#0b6c73');
  });

  it('takes the colour of its list, lightened, in the dark theme', () => {
    expect(nameColourOf('#2A5BD7', 'dark')).toBe('#8aa5e9');
  });
});
