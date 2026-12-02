import type { Place } from '../../../domain/place';

const SERVED: readonly string[] = ['yes', 'only'];

const servesDish =
  (dish: string) =>
  ({ cuisine, tags }: Place): boolean =>
    cuisine?.split(';').includes(dish) === true || SERVED.includes(tags?.[`diet:${dish}`] ?? '');

export { servesDish };
