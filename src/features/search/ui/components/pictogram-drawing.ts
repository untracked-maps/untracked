import type { Pictogram } from './original-pictograms';

type Drawing = {
  readonly path?: string | undefined;
  readonly transform?: string;
  readonly thickening?: number | undefined;
};

const PATH = / d="(?<path>[^"]+)"/u;

const drawingOf = (pictogram: Pictogram | undefined): Drawing =>
  pictogram
    ? {
        path: PATH.exec(pictogram.svg)?.groups?.['path'],
        transform: `translate(480 -480) scale(${pictogram.scale}) translate(-480 480)`,
        thickening: pictogram.thickening
      }
    : {};

export { drawingOf };
