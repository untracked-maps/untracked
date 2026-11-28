import { describe, expect, it } from 'vitest';
import { themeOptions } from './theme-switcher.presenter';

describe('the options of the theme switcher', () => {
  it('name each theme, in the order of the choices', () => {
    expect(themeOptions().map(({ value, label }) => `${value} ${label}`)).toEqual(['system Auto', 'light Light', 'dark Dark']);
  });
});
