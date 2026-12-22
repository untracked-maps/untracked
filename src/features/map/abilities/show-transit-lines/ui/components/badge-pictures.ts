type BadgeShape = 'circle' | 'square' | 'rectangle';

type BadgePicture = {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
};

type Outline = {
  readonly halfWidth: number;
  readonly halfHeight: number;
  readonly radius: number;
};

const OUTLINES: Readonly<Record<BadgeShape, Outline>> = {
  circle: { halfWidth: 10, halfHeight: 10, radius: 10 },
  square: { halfWidth: 9, halfHeight: 9, radius: 3 },
  rectangle: { halfWidth: 13, halfHeight: 8, radius: 3 }
};

const MARGIN = 4;

const CHANNELS = 4;

const OPAQUE = 255;

const EDGE = 0.75;

const REACH = 8;

const PIXEL_CENTRE = 0.5;

const distanceTo = ({ halfWidth, halfHeight, radius }: Outline, right: number, down: number): number => {
  const beyondWidth = Math.abs(right) - halfWidth + radius;
  const beyondHeight = Math.abs(down) - halfHeight + radius;
  return (
    Math.hypot(Math.max(beyondWidth, 0), Math.max(beyondHeight, 0)) + Math.min(Math.max(beyondWidth, beyondHeight), 0) - radius
  );
};

const pictureOf = (outline: Outline): BadgePicture => {
  const [middle, centre] = [outline.halfWidth + MARGIN, outline.halfHeight + MARGIN];
  const [width, height] = [middle + middle, centre + centre];
  return {
    width,
    height,
    data: Uint8ClampedArray.from({ length: width * height * CHANNELS }, (_, index) => {
      const pixel = Math.floor(index / CHANNELS);
      const right = (pixel % width) + PIXEL_CENTRE - middle;
      const down = Math.floor(pixel / width) + PIXEL_CENTRE - centre;
      return OPAQUE * (EDGE - distanceTo(outline, right, down) / REACH);
    })
  };
};

const badgePictureId = (shape: BadgeShape): string => `idfm-transit-badge-${shape}`;

const badgePictures = (): Readonly<Record<string, BadgePicture>> => ({
  [badgePictureId('circle')]: pictureOf(OUTLINES.circle),
  [badgePictureId('square')]: pictureOf(OUTLINES.square),
  [badgePictureId('rectangle')]: pictureOf(OUTLINES.rectangle)
});

export { type BadgePicture, badgePictureId, badgePictures };
