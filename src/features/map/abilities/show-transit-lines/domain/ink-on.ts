import { ColorSpace, contrastWCAG21, sRGB } from 'colorjs.io/fn';

ColorSpace.register(sRGB);

const BLACK = '#000000';

const WHITE = '#ffffff';

const inkOn = (colour: string): string => {
  const [mostLegible = BLACK] = [BLACK, WHITE].toSorted(
    (ink, other) => contrastWCAG21(colour, other) - contrastWCAG21(colour, ink)
  );
  return mostLegible;
};

export { inkOn };
