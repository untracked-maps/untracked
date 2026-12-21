import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { appIcon, ICON_NAMES } from './app-icon';

type AppIcon = NonNullable<Awaited<ReturnType<typeof appIcon>>>;

type Colour = readonly number[];

const iconOf = async (name: string): Promise<AppIcon> => {
  const icon = await appIcon(name);
  if (icon === undefined) {
    throw new Error(`No icon is named ${name}`);
  }
  return icon;
};

const pixelsOf = async (name: string): Promise<{ readonly width: number; readonly at: (x: number, y: number) => Colour }> => {
  const { body } = await iconOf(name);
  const { data, info } = await sharp(Buffer.from(body)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x: number, y: number): Colour => {
    const first = (Math.round(y * info.height) * info.width + Math.round(x * info.width)) * info.channels;
    return [...data.subarray(first, first + info.channels)];
  };
  return { width: info.width, at };
};

const brightnessOf = ([red = 0, green = 0, blue = 0]: Colour): number => (red + green + blue) / 3;

const SQUARE = /M[\d.]+ [\d.]+h[\d.]+v[\d.]+h-[\d.]+z/gu;

const WHOLE_PART_THEN_SQUARES = /^M-20-20H108\.93L-20 108\.93Z(?:M[\d.]+ [\d.]+h[\d.]+v[\d.]+h-[\d.]+z)+$/u;

const CUT_OUT = /<clipPath id="left"><path d="(?<path>[^"]*)"/u;

const cutOut = async (): Promise<string> => CUT_OUT.exec(String((await iconOf('icon.svg')).body))?.groups?.['path'] ?? '';

describe('the icons of the app', () => {
  it('are one for the tab and four for the installed app', () => {
    expect(ICON_NAMES).toEqual(['icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png']);
  });

  it('are not drawn under another name', async () => {
    expect(await appIcon('favicon.ico')).toBeUndefined();
  });

  it.each([
    ['icon-192.png', 192],
    ['icon-512.png', 512],
    ['icon-maskable-512.png', 512],
    ['apple-touch-icon.png', 180]
  ])('%s is %i pixels wide', async (name, width) => {
    expect((await pixelsOf(name)).width).toBe(width);
  });

  it.each([
    ['icon.svg', 'image/svg+xml'],
    ['icon-192.png', 'image/png']
  ])('%s is served as %s', async (name, type) => {
    expect((await iconOf(name)).type).toBe(type);
  });

  it.each(['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'])(
    '%s fills its corners, which the phone cuts itself',
    async (name) => {
      expect((await pixelsOf(name)).at(0, 0)).toEqual([1, 2, 18, 255]);
    }
  );

  it('stay light, since the browser reads one at the first view', async () => {
    expect((await iconOf('icon-192.png')).body.length).toBeLessThan(9000);
  });

  it('has round corners in the tab', async () => {
    expect((await pixelsOf('icon.svg')).at(0, 0)).toEqual([0, 0, 0, 0]);
  });
});

describe('the drawing of the icon', () => {
  it('shows a white pin whose left side is whole', async () => {
    expect(brightnessOf((await pixelsOf('icon-512.png')).at(0.3, 0.4))).toBeGreaterThan(200);
  });

  it('holds a dark disc in the pin', async () => {
    expect((await pixelsOf('icon-512.png')).at(0.5, 0.39)).toEqual([4, 20, 82, 255]);
  });

  it('is smaller where the phone may cut it round', async () => {
    expect(brightnessOf((await pixelsOf('icon-maskable-512.png')).at(0.5, 0.13))).toBeLessThan(40);
  });

  it('reaches higher where the phone cuts nothing', async () => {
    expect(brightnessOf((await pixelsOf('icon-512.png')).at(0.5, 0.13))).toBeGreaterThan(200);
  });

  it('has sharp edges at every size', async () => {
    const { at } = await pixelsOf('icon-512.png');
    const row = Array.from({ length: 200 }, (_, column) => brightnessOf(at(column / 512, 0.4)));

    expect(Math.max(...row.slice(1).map((brightness, column) => Math.abs(brightness - (row[column] ?? 0))))).toBeGreaterThan(
      80
    );
  });
});

describe('the pin that breaks up', () => {
  it('is cut out by a whole part, then by squares alone', async () => {
    expect(await cutOut()).toMatch(WHOLE_PART_THEN_SQUARES);
  });

  it('has as many squares as its drawing', async () => {
    expect((await cutOut()).match(SQUARE)).toHaveLength(222);
  });

  it.each(['M62.4 22.8h2.9v2.9h-2.9z', 'M48 75.6h2.9v2.9h-2.9z', 'M67.2 30h1.7v1.7h-1.7z', 'M51.6 69.6h1.7v1.7h-1.7z'])(
    'has the square %s',
    async (square) => {
      expect(await cutOut()).toContain(square);
    }
  );
});
