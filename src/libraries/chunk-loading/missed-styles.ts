const MISS_KEPT = /seen\[href\] = (?:void 0|undefined);(?=\s+throw err;)/u;

const missedStylesForgotten = (loading: string): string => {
  if (!MISS_KEPT.test(loading)) {
    throw new Error('The bundler no longer keeps a missed style sheet the way the app corrects.');
  }
  return loading.replace(MISS_KEPT, 'delete seen[href];');
};

export { missedStylesForgotten };
