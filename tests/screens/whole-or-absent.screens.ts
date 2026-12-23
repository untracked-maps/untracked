import { expect, type Page } from '@playwright/test';
import { defectsOf, screenTest } from './in-page';
import { MESSAGE, SCREENS, type Screen } from './screens';
import { DEVICES, type Device, type Size } from './sizes';

const defectsAt = async (page: Page, { refresh, landmark }: Screen, { width, height }: Size): Promise<readonly string[]> => {
  await page.setViewportSize({ width, height });
  await refresh?.(page);
  await landmark(page).waitFor();
  const defects = await defectsOf(page);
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
