import { expect, type Page } from '@playwright/test';
import axe from 'axe-core';
import { screenTest, settled } from './in-page';
import { SCREENS } from './screens';
import { DEVICES, type Device } from './sizes';

const COLOUR_SCHEMES = ['light', 'dark'] as const;

const violationsOf = async (page: Page): Promise<readonly string[]> => {
  await settled(page);
  await page.evaluate(axe.source);
  const { violations } = await page.evaluate<axe.AxeResults>('axe.run()');
  return violations.flatMap(({ id, nodes }) =>
    nodes.map(({ target, failureSummary }) => `${id}: ${target.join(' ')} ${failureSummary}`)
  );
};

const checkOn = ({ name: device, options, usual }: Device): void =>
  screenTest.describe(device, () => {
    COLOUR_SCHEMES.map((colorScheme) =>
      screenTest.describe(`in ${colorScheme}`, () => {
        screenTest.use({ ...options, colorScheme, viewport: usual });

        SCREENS.map(({ name, open, landmark }) =>
          screenTest(`${name}: accessible`, async ({ page }) => {
            await open(page);
            await landmark(page).waitFor();

            expect(await violationsOf(page)).toEqual([]);
          })
        );
      })
    );
  });

DEVICES.map(checkOn);
