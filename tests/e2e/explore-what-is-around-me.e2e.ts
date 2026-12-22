import { expect, type Locator, type Page } from '@playwright/test';
import { journey, openedByTheLouvre, searchField, sheetOf, theMap } from './journey';

const BAKERIES_NEAR_YOU = /^Bakeries near you/u;

const NOEL = /^Boulangerie Noel/u;

const ZOOMED_OUT = /#map=12[./]/u;

const ZOOM_OUTS = 5;

const zoomedOut = (page: Page, times: number): Promise<void> =>
  Array.from({ length: times }).reduce<Promise<void>>(
    (zoomed) => zoomed.then(() => page.getByRole('button', { name: 'Zoom out' }).click()),
    Promise.resolve()
  );

const WITH_ITS_DISTANCE = /\d k?m$/u;

const WALK_TIME = /^Walk \d+ min$/u;

const TRIP_FROM_POSITION = /&from=position&to=/u;

const DIRECTIONS_WITH_TIME = /^Directions (?:on foot|by bike|by transit|by car), (?:≈\s)?\d/u;

const spotCardIn = (page: Page): Locator =>
  page.getByRole('region').filter({ has: page.getByRole('button', { name: 'Close the card' }) });

journey('a visitor wants to explore what is around them', async ({ page }) => {
  const bakeries = sheetOf(page, 'Bakeries');

  await journey.step('opens the map', async () => {
    await openedByTheLouvre(page);
  });

  await journey.step('shows their position on the map', async () => {
    await page.getByRole('button', { name: 'Show my position' }).click();
    await expect(page.getByRole('img', { name: 'Your position' })).toBeVisible();
  });

  await journey.step('zooms out and lists the bakeries of the visible map, with their distance', async () => {
    await zoomedOut(page, ZOOM_OUTS);
    await expect(page).toHaveURL(ZOOMED_OUT);
    await searchField(page).fill('boulangerie');
    await page.getByRole('button', { name: BAKERIES_NEAR_YOU }).click();
    await expect(bakeries.getByRole('listitem')).toHaveCount(25);
    await expect(bakeries.getByRole('button', { name: NOEL })).toHaveText(WITH_ITS_DISTANCE);
  });

  await journey.step('opens a bakery of the list', async () => {
    await bakeries.getByRole('button', { name: NOEL }).click();
    await expect(page.getByRole('heading', { name: NOEL })).toBeVisible();
  });

  await journey.step('asks for directions to the bakery, then closes them', async () => {
    await page.getByRole('button', { name: DIRECTIONS_WITH_TIME }).click();
    await expect(page.getByRole('tab', { name: WALK_TIME })).toBeVisible();
    await expect(page).toHaveURL(TRIP_FROM_POSITION);
    await expect(page.getByRole('link', { name: 'OpenFreeMap' })).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tab', { name: WALK_TIME })).toBeHidden();
    await expect(page.getByRole('heading', { name: NOEL })).toBeVisible();
  });

  await journey.step('closes the bakery and finds the list again', async () => {
    await page.keyboard.press('Escape');
    await expect(bakeries).toBeVisible();
  });

  await journey.step('inspects a spot of the map', async () => {
    await theMap(page).press('Enter');
    await expect(spotCardIn(page)).toBeVisible();
  });

  await journey.step('closes the spot first with the back button', async () => {
    await page.goBack();
    await expect(spotCardIn(page)).toBeHidden();
    await expect(bakeries).toBeVisible();
  });

  await journey.step('moves the map, finds the list following it, then closes the list', async () => {
    const before = await bakeries.getByRole('list').textContent();
    await theMap(page).press('ArrowRight');
    await theMap(page).press('ArrowRight');
    await expect.poll(() => bakeries.getByRole('list').textContent()).not.toBe(before);
    await page.goBack();
    await expect(bakeries).toBeHidden();
  });
});
