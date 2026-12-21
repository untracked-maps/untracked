import sharp from 'sharp';
import PIXELS from './icon-pixels.json' with { type: 'json' };

type Look = {
  readonly scale: number;
  readonly cornerRadius: number;
};

type PngFile = {
  readonly name: string;
  readonly size: number;
  readonly look: Look;
};

type AppIcon = {
  readonly type: 'image/svg+xml' | 'image/png';
  readonly body: string | Uint8Array<ArrayBuffer>;
};

type Layer = (typeof PIXELS)[number];

const FULL_BLEED: Look = { scale: 1.32, cornerRadius: 0 };

const ROUNDED: Look = { scale: 1.32, cornerRadius: 22.5 };

const INSIDE_THE_SAFE_ZONE: Look = { scale: 1.12, cornerRadius: 0 };

const PNG_FILES: readonly PngFile[] = [
  { name: 'icon-192.png', size: 192, look: FULL_BLEED },
  { name: 'icon-512.png', size: 512, look: FULL_BLEED },
  { name: 'icon-maskable-512.png', size: 512, look: INSIDE_THE_SAFE_ZONE },
  { name: 'apple-touch-icon.png', size: 180, look: FULL_BLEED }
];

const SVG_FILE = 'icon.svg';

const ICON_NAMES: readonly string[] = [SVG_FILE, ...PNG_FILES.map(({ name }) => name)];

const PIN = 'M50 20C38.4 20 29 29.2 29 40.6 29 55.5 50 78 50 78S71 55.5 71 40.6C71 29.2 61.6 20 50 20Z';

const WHOLE_PART = 'M-20-20H108.93L-20 108.93Z';

const rounded = (value: number): number => Number(value.toFixed(2));

const squaresOf = ({ left, top, step, size, rows }: Layer): string =>
  rows
    .flatMap((row, line) =>
      [...row].flatMap((cell, column) =>
        cell === '#' ? [`M${rounded(left + column * step)} ${rounded(top + line * step)}h${size}v${size}h-${size}z`] : []
      )
    )
    .join('');

const svgOf = ({ scale, cornerRadius }: Look): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="night" cx=".5" cy=".68" r=".78"><stop stop-color="#0A1B6B"/><stop offset=".45" stop-color="#031047"/><stop offset=".8" stop-color="#010623"/><stop offset="1" stop-color="#010212"/></radialGradient><linearGradient id="pin" x1="34" y1="22" x2="66" y2="76" gradientUnits="userSpaceOnUse"><stop stop-color="#FFF"/><stop offset="1" stop-color="#CFDAF5"/></linearGradient><clipPath id="left"><path d="${[WHOLE_PART, ...PIXELS.map(squaresOf)].join('')}"/></clipPath></defs><rect width="100" height="100" rx="${cornerRadius}" fill="url(#night)"/><g transform="translate(50 50) scale(${scale}) translate(-50 -49)"><path d="${PIN}" fill="url(#pin)" clip-path="url(#left)"/><circle cx="50" cy="40.6" r="7.6" fill="#041452"/></g></svg>`;

const pngOf = async ({ size, look }: PngFile): Promise<Uint8Array<ArrayBuffer>> =>
  new Uint8Array(
    await sharp(Buffer.from(svgOf(look)))
      .resize(size)
      .png({ palette: true })
      .toBuffer()
  );

const appIcon = async (name: string): Promise<AppIcon | undefined> => {
  if (name === SVG_FILE) {
    return { type: 'image/svg+xml', body: svgOf(ROUNDED) };
  }
  const file = PNG_FILES.find((png) => png.name === name);
  return file === undefined ? undefined : { type: 'image/png', body: await pngOf(file) };
};

export { appIcon, ICON_NAMES };
