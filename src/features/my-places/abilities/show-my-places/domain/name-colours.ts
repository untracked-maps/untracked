import { ColorSpace, mix, serialize, sRGB } from 'colorjs.io/fn';

type MyPlacesPalette = 'light' | 'dark';

const DARKENED = 0.78;

const LIGHTENED = 0.45;

const TOWARDS: Readonly<Record<MyPlacesPalette, { readonly colour: string; readonly share: number }>> = {
  light: { colour: '#000000', share: 1 - DARKENED },
  dark: { colour: '#FFFFFF', share: LIGHTENED }
};

ColorSpace.register(sRGB);

const nameColourOf = (colour: string, palette: MyPlacesPalette): string =>
  serialize(mix(colour, TOWARDS[palette].colour, TOWARDS[palette].share), { format: 'hex' });

export { type MyPlacesPalette, nameColourOf };
