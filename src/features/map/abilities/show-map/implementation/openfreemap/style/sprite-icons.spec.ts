import { describe, expect, it } from 'vitest';
import { cityDotIcon, metroIcon } from './sprite';
import { basemapSprite } from './sprite-icons';

describe('basemap sprite', () => {
  it('holds the metro station icon', () => {
    expect(basemapSprite.icons.map(({ id }) => id)).toContain(metroIcon);
  });

  it('holds the ringed dot of the cities', () => {
    expect(basemapSprite.icons.map(({ id }) => id)).toContain(cityDotIcon);
  });
});
