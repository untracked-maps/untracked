type Step = (index: number, count: number) => number;

const STEPS: ReadonlyMap<string, Step> = new Map<string, Step>([
  ['ArrowRight', (index, count): number => (index + 1) % count],
  ['ArrowLeft', (index, count): number => (index - 1 + count) % count],
  ['Home', (): number => 0],
  ['End', (_index, count): number => count - 1]
]);

const tabReached = (key: string, index: number, count: number): number | undefined => {
  const step = STEPS.get(key);
  return step === undefined ? undefined : step(index, count);
};

export { tabReached };
