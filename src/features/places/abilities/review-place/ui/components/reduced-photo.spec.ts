import { describe, expect, it } from 'vitest';
import { reducedPhoto } from './reduced-photo';

type Image = { readonly width: number; readonly height: number; readonly close: () => void };

type Drawn = { width: number; height: number; drawn: string; closed: boolean };

type Drawing = { readonly seen: Drawn; readonly reduce: (file: Blob) => Promise<string | undefined> };

const drawing = (width: number, height: number, context = true): Drawing => {
  const seen: Drawn = { width: 0, height: 0, drawn: '', closed: false };
  const image: Image = { width, height, close: () => Object.assign(seen, { closed: true }) };
  return {
    seen,
    reduce: reducedPhoto({
      decode: (file) => (file.size > 0 ? Promise.resolve(image) : Promise.reject(new Error('not decoded'))),
      canvas: () => ({
        get width(): number {
          return seen.width;
        },
        set width(value: number) {
          seen.width = value;
        },
        get height(): number {
          return seen.height;
        },
        set height(value: number) {
          seen.height = value;
        },
        getContext: () =>
          context
            ? {
                drawImage: (...[, x, y, w, h]: readonly [Image, number, number, number, number]): Drawn =>
                  Object.assign(seen, { drawn: `${x},${y},${w},${h}` })
              }
            : null
      }),
      encode: (_canvas: unknown, type: string, quality: number): string => `data:${type};${quality}`
    })
  };
};

const PHOTO = new Blob(['photo'], { type: 'image/jpeg' });

describe('a photo added to a review', () => {
  it('is drawn again as a JPEG', async () => {
    expect(await drawing(800, 600).reduce(PHOTO)).toBe('data:image/jpeg;0.85');
  });
  it('keeps its size when small enough', async () => {
    const { seen, reduce } = drawing(800, 600);
    await reduce(PHOTO);
    expect(seen.drawn).toBe('0,0,800,600');
  });
  it('is reduced to 1,600 px on its longest side', async () => {
    const { seen, reduce } = drawing(4000, 3000);
    await reduce(PHOTO);
    expect(seen.drawn).toBe('0,0,1600,1200');
  });
  it('is reduced by its height when it stands upright', async () => {
    const { seen, reduce } = drawing(3000, 4000);
    await reduce(PHOTO);
    expect([seen.width, seen.height]).toEqual([1200, 1600]);
  });
  it('lets go of the decoded image', async () => {
    const { seen, reduce } = drawing(800, 600);
    await reduce(PHOTO);
    expect(seen.closed).toBe(true);
  });
  it('is refused when it is not an image', async () => {
    expect(await drawing(800, 600).reduce(new Blob(['text'], { type: 'text/plain' }))).toBeUndefined();
  });
  it('is refused when it cannot be decoded', async () => {
    expect(await drawing(800, 600).reduce(new Blob([], { type: 'image/heic' }))).toBeUndefined();
  });
  it('is refused when it cannot be drawn', async () => {
    expect(await drawing(800, 600, false).reduce(PHOTO)).toBeUndefined();
  });
});
