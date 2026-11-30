import { pictogramPath } from '#libraries/place-dots/place-dot';
import DRAWINGS from './place-dot-drawings.json' with { type: 'json' };

type PlaceDrawing = {
  readonly colour: string;
  readonly pictogram: string;
};

type DrawnFamily = keyof typeof DRAWINGS;

const drawingOf = (family: DrawnFamily): PlaceDrawing => ({
  colour: DRAWINGS[family].colour,
  pictogram: pictogramPath(DRAWINGS[family].pictogram)
});

export { drawingOf };
