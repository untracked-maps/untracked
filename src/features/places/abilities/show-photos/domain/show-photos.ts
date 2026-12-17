import { combineLatest, distinctUntilChanged, map, type Observable, of, startWith } from 'rxjs';

type Tags = Readonly<Partial<Record<string, string>>>;

type PhotoPlace = {
  readonly id: string;
  readonly tags?: Tags;
};

type Photos = readonly string[];

type ShowPhotosInputs = {
  readonly opened: Observable<PhotoPlace | undefined>;
  readonly reviewed?: Observable<Photos>;
};

const SITE_PATH = /^(?:[a-z0-9-]+\/)+[a-z0-9-]+\.[a-z0-9]+$/u;

const NONE: Photos = [];

const isOfTheSite = (path: string): boolean => SITE_PATH.test(path);

const photosOf = (place: PhotoPlace | undefined): Photos => {
  const image = place?.tags?.['image'];
  return image === undefined
    ? NONE
    : [
        ...new Set(
          image
            .split(';')
            .map((path) => path.trim())
            .filter(isOfTheSite)
        )
      ];
};

const samePhotos = (previous: Photos, next: Photos): boolean => previous.join(';') === next.join(';');

const firstReviewed = ([reviewed, own]: readonly [Photos, Photos]): Photos => [
  ...new Set([...reviewed.filter(isOfTheSite), ...own])
];

const showPhotos = ({ opened, reviewed = of(NONE) }: ShowPhotosInputs): Observable<Photos> =>
  combineLatest([reviewed, opened.pipe(map(photosOf))]).pipe(
    map(firstReviewed),
    startWith(NONE),
    distinctUntilChanged(samePhotos)
  );

export { type Photos, showPhotos };
