type Bitmap = {
  readonly width: number;
  readonly height: number;
  readonly close: () => void;
};

type Context<Image> = {
  readonly drawImage: (image: Image, x: number, y: number, width: number, height: number) => void;
};

type Canvas<Image> = {
  width: number;
  height: number;
  readonly getContext: (kind: '2d') => Context<Image> | null;
};

type Drawing<Image extends Bitmap, Surface extends Canvas<Image>> = {
  readonly decode: (file: Blob) => Promise<Image>;
  readonly canvas: () => Surface;
  readonly encode: (canvas: Surface, type: string, quality: number) => string;
};

const LONGEST_SIDE = 1600;

const QUALITY = 0.85;

const drawn = <Image extends Bitmap, Surface extends Canvas<Image>>(
  image: Image,
  canvas: Surface,
  encode: Drawing<Image, Surface>['encode']
): string | undefined => {
  const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height));
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext('2d');
  context?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return context === null ? undefined : encode(canvas, 'image/jpeg', QUALITY);
};

const reducedPhoto =
  <Image extends Bitmap, Surface extends Canvas<Image>>({ decode, canvas, encode }: Drawing<Image, Surface>) =>
  async (file: Blob): Promise<string | undefined> => {
    if (!file.type.startsWith('image/')) {
      return undefined;
    }
    try {
      return drawn(await decode(file), canvas(), encode);
    } catch {
      return undefined;
    }
  };

export { reducedPhoto };
