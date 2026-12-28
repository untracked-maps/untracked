import { expect, type Locator, type Page } from '@playwright/test';
import { defectsOf, screenTest } from './in-page';
import { MESSAGE, SCREENS, type Screen } from './screens';
import { DEVICES, type Device, type Size } from './sizes';

const UNCOVERED_WITHIN = 5000;

const isCovered = (landmark: Locator): Promise<boolean> =>
  landmark.evaluate((element) => {
    element.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    const { left, top, width, height } = element.getBoundingClientRect();
    const over = document.elementFromPoint(left + width / 2, top + height / 2);
    return !(element.closest('label') ?? element).contains(over);
  });

const coverOf = (landmark: Locator): Promise<readonly string[]> =>
  expect
    .poll(() => isCovered(landmark), { timeout: UNCOVERED_WITHIN })
    .toBe(false)
    .then(
      () => [],
      () => ['the landmark of the screen: covered']
    );

const defectsAt = async (page: Page, { refresh, landmark }: Screen, { width, height }: Size): Promise<readonly string[]> => {
  await page.setViewportSize({ width, height });
  await refresh?.(page);
  await landmark(page).waitFor();
  const defects = [...(await coverOf(landmark(page))), ...(await defectsOf(page))];
  return defects.map((defect) => `${width} × ${height}: ${defect}`);
};

const defectsAtEach = (page: Page, screen: Screen, sizes: readonly Size[]): Promise<readonly string[]> =>
  sizes.reduce<Promise<readonly string[]>>(
    async (before, size) => [...(await before), ...(await defectsAt(page, screen, size))],
    Promise.resolve([])
  );

const checkOn = ({ name: device, options, sizes }: Device): void =>
  screenTest.describe(device, () => {
    screenTest.use(options);

    [...SCREENS, MESSAGE].map((screen) =>
      screenTest(`${screen.name}: what floats is whole or absent, and no name is cut`, async ({ page }) => {
        await screen.open(page);

        expect(await defectsAtEach(page, screen, sizes)).toEqual([]);
      })
    );
  });

DEVICES.map(checkOn);
