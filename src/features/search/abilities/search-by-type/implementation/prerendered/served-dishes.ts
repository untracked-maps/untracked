import type { Place } from '../../../../domain/place';

const SERVED: readonly string[] = ['yes', 'only'];

const servesDish =
  (dish: string) =>
  ({ cuisine, tags }: Place): boolean =>
    cuisine?.split(';').includes(dish) === true || SERVED.some((served) => tags?.[`diet:${dish}`] === served);

export { servesDish };
