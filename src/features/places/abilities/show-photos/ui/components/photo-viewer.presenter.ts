const slideAt = (scrollLeft: number, width: number): number => Math.round(scrollLeft / width);

const hasPrevious = (shown: number): boolean => shown > 0;

const hasNext = (shown: number, count: number): boolean => shown < count - 1;

export { hasNext, hasPrevious, slideAt };
