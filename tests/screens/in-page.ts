import { readFile } from 'node:fs/promises';
import {
  test as base,
  type Page,
  type PlaywrightTestArgs,
  type PlaywrightTestOptions,
  type PlaywrightWorkerArgs,
  type PlaywrightWorkerOptions,
  type TestType
} from '@playwright/test';
import ts from 'typescript';

type Measured = { readonly measured: undefined };

const screenTest: TestType<
  PlaywrightTestArgs & PlaywrightTestOptions & Measured,
  PlaywrightWorkerArgs & PlaywrightWorkerOptions
> = base.extend<Measured>({
  measured: [
    async ({ page }, use) => {
      const measures = await readFile(new URL('defects.ts', import.meta.url), 'utf8');
      await page.addInitScript(ts.transpile(measures, { target: ts.ScriptTarget.ESNext }));
      await use(undefined);
    },
    { auto: true }
  ]
});

const settled = (page: Page): Promise<void> =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const ending = document
      .getAnimations()
      .filter(({ effect }) => effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY);
    await Promise.allSettled(ending.map(({ finished }) => finished));
  });

const measuredOnce = async (page: Page): Promise<readonly string[]> => {
  await settled(page);
  return page.evaluate(() => Reflect.apply(Reflect.get(globalThis, 'defectsOnScreen'), globalThis, []));
};

const defectsOf = async (page: Page, before?: readonly string[]): Promise<readonly string[]> => {
  const defects = await measuredOnce(page);
  return defects.join() === before?.join() ? defects : defectsOf(page, defects);
};

export { defectsOf, screenTest, settled };
