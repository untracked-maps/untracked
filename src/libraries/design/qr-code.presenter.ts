type Modules = {
  readonly size: number;
  readonly get: (x: number, y: number) => boolean;
};

type Run = {
  readonly x: number;
  readonly length: number;
};

const QUIET_ZONE = 4;

const withModule = (runs: readonly Run[], x: number): readonly Run[] => {
  const last = runs.at(-1);
  return last !== undefined && last.x + last.length === x
    ? [...runs.slice(0, -1), { x: last.x, length: last.length + 1 }]
    : [...runs, { x, length: 1 }];
};

const indexes = (size: number): readonly number[] => Array.from({ length: size }, (_, index) => index);

const rowPath = ({ size, get }: Modules, y: number): string =>
  indexes(size)
    .filter((x) => get(x, y))
    .reduce(withModule, [])
    .map(({ x, length }) => `M${x + QUIET_ZONE} ${y + QUIET_ZONE}h${length}v1h-${length}z`)
    .join('');

const qrPath = (modules: Modules): string =>
  indexes(modules.size)
    .map((y) => rowPath(modules, y))
    .join('');

type QrDrawing = {
  readonly viewBox: string;
  readonly path: string;
};

const qrDrawing = (modules: Modules): QrDrawing => {
  const side = modules.size + 2 * QUIET_ZONE;
  return { viewBox: `0 0 ${side} ${side}`, path: qrPath(modules) };
};

export { type QrDrawing, qrDrawing };
