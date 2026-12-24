import { expect, type Locator, type Page } from '@playwright/test';
import { copied, journey, openedByTheLouvre, placeOpened, searchField, sheetOf } from './journey';

const A_TUESDAY_IN_PARIS = new Date('2026-11-24T11:00:00+01:00');

const EIFFEL_TOWER = /^Tour Eiffel/u;

const LOUVRE = /^Musée du Louvre/u;

const FLORE = /^Café de Flore/u;

const louvreSheet = (page: Page): Locator => sheetOf(page, 'Musée du Louvre');

const photoViewer = (page: Page): Locator => page.getByRole('dialog', { name: 'Photos of Musée du Louvre' });

journey.use({ permissions: ['clipboard-read', 'clipboard-write'] });

journey.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(A_TUESDAY_IN_PARIS);
});

journey('a visitor wants to find a place and know whether they can go there now', async ({ page }) => {
  await journey.step('opens the map', async () => {
    await openedByTheLouvre(page);
  });

  await journey.step('finds a place despite a typo', async () => {
    await searchField(page).fill('tour eifel');
    await expect(page.getByRole('option', { name: EIFFEL_TOWER })).toBeVisible();
  });

  await journey.step('opens the sheet of the place chosen', async () => {
    await placeOpened(page, 'louvre', LOUVRE);
    await expect(louvreSheet(page).getByRole('heading', { name: 'Musée du Louvre' })).toBeVisible();
  });

  await journey.step('reads its week of opening hours, today marked', async () => {
    await expect(louvreSheet(page).getByRole('region', { name: 'Opening hours' }).locator('[aria-current="date"]')).toHaveText(
      'TuesdayClosed'
    );
  });

  await journey.step('looks at its photos in full screen', async () => {
    await louvreSheet(page).getByRole('button', { name: 'Photo 3 of 12 of Musée du Louvre' }).click();
    await expect(photoViewer(page).getByText('3 / 12')).toBeVisible();
  });

  await journey.step('closes the photos and finds the sheet again', async () => {
    await page.keyboard.press('Escape');
    await expect(photoViewer(page)).toBeHidden();
    await expect(louvreSheet(page)).toBeVisible();
  });

  await journey.step('copies its address with a long press', async () => {
    await louvreSheet(page).getByText('Rue de Rivoli, 75001 Paris').dispatchEvent('pointerdown', { isPrimary: true });
    await expect.poll(() => copied(page)).toBe('Rue de Rivoli, 75001 Paris');
  });

  await journey.step('opens another place, with a shop front', async () => {
    await placeOpened(page, 'flore', FLORE);
    await expect(page.getByRole('button', { name: 'See the street view' })).toBeVisible();
  });

  await journey.step('looks at its street view', async () => {
    await page.getByRole('button', { name: 'See the street view' }).click();
    await expect(page.getByRole('dialog', { name: 'Street view: Café de Flore' })).toBeVisible();
  });
});
