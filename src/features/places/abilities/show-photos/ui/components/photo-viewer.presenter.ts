import { m } from '#i18n/messages';
import { isTaken } from '../../domain/show-photos';

const slideAt = (scrollLeft: number, width: number): number => Math.round(scrollLeft / width);

const hasPrevious = (shown: number): boolean => shown > 0;

const hasNext = (shown: number, count: number): boolean => shown < count - 1;

const sourceOf = (source: (path: string) => string, photo: string): string => (isTaken(photo) ? photo : source(photo));

const creditOf = (photo: string | undefined): string =>
  photo !== undefined && isTaken(photo) ? m.place_photos_yours() : m.place_photos_credit();

export { creditOf, hasNext, hasPrevious, slideAt, sourceOf };
