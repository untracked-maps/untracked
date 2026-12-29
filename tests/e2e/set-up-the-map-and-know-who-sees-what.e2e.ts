import { expect, type Locator, type Page, type Route } from '@playwright/test';
import { about, journey, openedByTheLouvre } from './journey';

const ONLY_ITS_OWN_SCRIPTS = /script-src 'self' 'sha256-/u;

const ONLY_DECLARED_SERVICES =
  /connect-src 'self' https:\/\/tiles[.]openfreemap[.]org https:\/\/data[.]geopf[.]fr https:\/\/data[.]iledefrance-mobilites[.]fr(?:;|$)/u;

const SEEN_FROM_FARTHER = /#map=13[.]5\//u;

const DARK_SURFACE = 'rgb(28, 31, 36)';

const ROW_WITH_BAKERIES = /My places\s*Restaurants\s*Cafés\s*Metro\s*Pharmacies\s*Bakeries/u;

const policy = (page: Page): Locator => page.locator('meta[http-equiv="content-security-policy"]');

const mapType = (page: Page): Locator => page.getByRole('dialog', { name: 'Map type' });

const hiddenHeight = (menu: Locator): Promise<number> =>
  menu.locator('[data-menu-panel]').evaluate(({ scrollHeight, clientHeight }) => scrollHeight - clientHeight);

const categories = (page: Page): Locator => page.getByRole('dialog', { name: 'Categories' });

const OTHER_SOURCES = /^Other open sources/u;

const FILES_OF_THE_APP = '**/_app/immutable/**';

const missed = (route: Route): Promise<void> => route.abort();

const aboutButton = (page: Page): Locator => page.getByRole('button', { name: 'About this map' });

journey.use({ colorScheme: 'light' });

journey('a visitor wants to set up the map and know who sees what', async ({ page }) => {
  await journey.step('opens a map that runs only its own scripts and talks only to declared services', async () => {
    await openedByTheLouvre(page);
    await expect(policy(page)).toHaveAttribute('content', ONLY_ITS_OWN_SCRIPTS);
    await expect(policy(page)).toHaveAttribute('content', ONLY_DECLARED_SERVICES);
  });

  await journey.step('reads the legend of the cycling map, then chooses the satellite view', async () => {
    await page.getByRole('button', { name: 'Show my position', disabled: false }).waitFor();
    await page.getByRole('button', { name: 'Got it' }).click();
    await page.getByRole('button', { name: 'Map type' }).click();
    await mapType(page).getByRole('radio', { name: 'Cycling' }).check();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('region', { name: 'Legend of the cycling map' })).toContainText('Bike track');
    await page.getByRole('button', { name: 'Map type' }).click();
    await mapType(page).getByRole('radio', { name: 'Satellite' }).check();
    await expect(mapType(page).getByRole('radio', { name: 'Satellite' })).toBeChecked();
  });

  await journey.step('shows the transit lines instead', async () => {
    await mapType(page).getByRole('radio', { name: 'Transit' }).check();
    await expect(mapType(page).getByRole('radio', { name: 'Satellite' })).not.toBeChecked();
    await expect(page.getByText('No transit lines to show here right now.')).toBeVisible();
    await expect(page).toHaveURL(SEEN_FROM_FARTHER);
  });

  await journey.step('chooses the dark theme', async () => {
    await mapType(page).getByRole('radio', { name: 'Dark' }).check();
    await expect(aboutButton(page)).toHaveCSS('background-color', DARK_SURFACE);
  });

  await journey.step('adds the bakeries to the categories under the search field', async () => {
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Customise the categories' }).click();
    await categories(page).getByText('Food and drink').click();
    await categories(page).getByRole('switch', { name: 'Show Bakeries' }).check();
    await categories(page).getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('list', { name: 'Kinds of places' })).toHaveText(ROW_WITH_BAKERIES);
  });

  await journey.step('keeps its choices after the reload offered on the signal of a missed part', async () => {
    await page.evaluate(() => dispatchEvent(new Event('load-missed')));
    await page.getByRole('button', { name: 'Reload' }).click();
    await expect(page.getByRole('button', { name: 'Bakeries' })).toBeVisible();
    await page.getByRole('button', { name: 'Map type' }).click();
    await expect(mapType(page).getByRole('radio', { name: 'Transit' })).toBeChecked();
  });

  await journey.step('sees the whole menu on a low screen', async () => {
    await page.setViewportSize({ width: 568, height: 320 });
    await expect.poll(() => hiddenHeight(mapType(page))).toBe(0);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.keyboard.press('Escape');
  });

  await journey.step('loads About again after its file was missed, then reads the texts of the licences', async () => {
    await page.route(FILES_OF_THE_APP, missed);
    await aboutButton(page).click();
    await expect(about(page).getByRole('alert')).toContainText('This content could not load.');
    await page.unroute(FILES_OF_THE_APP, missed);
    await about(page).getByRole('button', { name: 'Try again' }).click();
    await about(page).getByRole('button', { name: OTHER_SOURCES }).click();
    await page.getByRole('dialog', { name: 'Open sources' }).getByRole('link', { name: 'License texts' }).click();
    await expect(page.locator('body')).toContainText('GNU LESSER GENERAL PUBLIC LICENSE');
  });

  await journey.step('reads the licence of the map library, then switches to French', async () => {
    await page.goBack();
    await aboutButton(page).click();
    await about(page).getByRole('link', { name: 'Licenses' }).click();
    await page.getByText('maplibre-gl', { exact: true }).click();
    await expect(page.getByText('Copyright (c) 2023, MapLibre contributors')).toBeVisible();
    await aboutButton(page).click();
    await about(page).getByRole('link', { name: 'Français' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  });

  await journey.step('reads who sees what, in French', async () => {
    await page.getByRole('button', { name: 'À propos de cette carte' }).click();
    await page.getByRole('dialog').getByRole('link', { name: 'Qui voit quoi' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Qui voit quoi');
    await expect(page.getByRole('dialog')).toBeHidden();
  });
});
