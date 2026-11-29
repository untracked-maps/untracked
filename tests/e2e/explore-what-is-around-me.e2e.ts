import { expect } from '@playwright/test';
import { journey, openedByTheLouvre, searchField, sheetOf, theMap } from './journey';

const BAKERIES_NEAR_YOU = /^Bakeries near you/u;

const NOEL = /^Boulangerie Noel/u;

journey('a visitor wants to explore what is around them', async ({ page }) => {
  const bakeries = sheetOf(page, 'Bakeries');
  const spotCard = page.getByRole('region').filter({ has: page.getByRole('button', { name: 'Close the card' }) });

  await journey.step('opens the map', async () => {
    await openedByTheLouvre(page);
  });

  await journey.step('shows their position on the map', async () => {
    await page.getByRole('button', { name: 'Show my position' }).click();
    await expect(page.getByRole('img', { name: 'Your position' })).toBeVisible();
  });

  await journey.step('lists the bakeries nearby', async () => {
    await searchField(page).fill('boulangerie');
    await page.getByRole('button', { name: BAKERIES_NEAR_YOU }).click();
    await expect(bakeries.getByRole('listitem')).toHaveCount(25);
  });

  await journey.step('opens a bakery of the list', async () => {
    await bakeries.getByRole('button', { name: NOEL }).click();
    await expect(page.getByRole('heading', { name: NOEL })).toBeVisible();
  });

  await journey.step('closes the bakery and finds the list again', async () => {
    await page.keyboard.press('Escape');
    await expect(bakeries).toBeVisible();
  });

  await journey.step('inspects a spot of the map', async () => {
    await theMap(page).press('Enter');
    await expect(spotCard).toBeVisible();
  });

  await journey.step('closes the spot first with the back button', async () => {
    await page.goBack();
    await expect(spotCard).toBeHidden();
    await expect(bakeries).toBeVisible();
  });

  await journey.step('closes the list then', async () => {
    await page.goBack();
    await expect(bakeries).toBeHidden();
  });
});
