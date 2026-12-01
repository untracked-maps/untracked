import { describe, expect, it } from 'vitest';
import { spriteFile } from '#libraries/map-sprite/sprite-files';
import { placeDotSvg } from '#libraries/place-dots/place-dot';
import { placeDotIcons } from './place-dot-icons';

const ORANGE = '#E8742F';

const BLUE = '#4169D8';

const indexOfSprite = async (): Promise<unknown> =>
  JSON.parse(new TextDecoder().decode((await spriteFile({ name: 'places', icons: placeDotIcons }, 'places.json'))?.body));

describe('place dot icons', () => {
  it('are one per family, and one for the places without a family', () => {
    expect(placeDotIcons.map(({ id }) => id)).toStrictEqual([
      'place-food',
      'place-cafe',
      'place-bar',
      'place-bakery',
      'place-shop',
      'place-culture',
      'place-sight',
      'place-nature',
      'place-health',
      'place-stay',
      'place-money',
      'place-fuel',
      'place-train',
      'place-none'
    ]);
  });

  it('draw the food family with its utensils, on its orange', () => {
    expect(placeDotIcons[0]?.svg).toBe(placeDotSvg({ colour: ORANGE, pictogram: 'utensils' }));
  });

  it('draw each family in its own colour', () => {
    expect(placeDotIcons[4]?.svg).toContain(`<circle cx="12" cy="12" r="9" fill="${BLUE}"/>`);
  });

  it('are images of 24 pixels that the sprite of the map can hold', async () => {
    expect(await indexOfSprite()).toMatchObject({ 'place-none': { width: 24, height: 24, pixelRatio: 1 } });
  });
});
