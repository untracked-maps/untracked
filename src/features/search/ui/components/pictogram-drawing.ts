import type { Pictogram } from './original-pictograms';

type Drawing = {
  readonly d: string | undefined;
  readonly transform: string;
  readonly 'stroke-width': number | undefined;
};

const PATH = / d="(?<path>[^"]+)"/u;

const drawingOf = (pictogram: Pictogram | undefined): Drawing | undefined =>
  pictogram && {
    d: PATH.exec(pictogram.svg)?.groups?.['path'],
    transform: `translate(480 -480) scale(${pictogram.scale}) translate(-480 480)`,
    'stroke-width': pictogram.thickening
  };

export { drawingOf };
