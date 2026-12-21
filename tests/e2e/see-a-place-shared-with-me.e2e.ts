import { expect, type Page } from '@playwright/test';
import { copied, journey, openedByTheLouvre, placeOpened, searchField, sheetOf } from './journey';

const LOUVRE = /^Musée du Louvre/u;

const A_PLACE_AT_ZOOM_17 = /#map=17\/48\.\d{1,6}\/2\.\d{1,6}&place=[^&]+$/u;

const PLACE_OF_THE_LINK = /place=[^&]+$/u;

const A_VIEW_ALONE = /#map=[^&]+$/u;

const LINK_OF_ANOTHER_APP = `https://maps.apple.com/?${new URLSearchParams({ ll: '48.8606,2.3376', q: 'Musée du Louvre' })}`;

const A_PHONE = { width: 390, height: 844 };

const underTheSheetAtItsCentre = (element: Element): boolean => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return document.elementFromPoint(x + width / 2, y + height / 2)?.closest('[data-sheet-open]') instanceof Element;
};

const readyToReceive = async (page: Page): Promise<boolean> =>
  page.evaluate(async () => {
    dispatchEvent(new Event('appinstalled'));
    const [worker] = await navigator.serviceWorker.getRegistrations();
    return worker?.active?.state === 'activated';
  });

const shareToTheApp = async (page: Page, text: string): Promise<void> =>
  page.evaluate(async (shared) => {
    const manifest = await fetch('manifests/en.webmanifest');
    const { action, method, enctype, params } = (await manifest.json()).share_target;
    const form = Object.assign(document.createElement('form'), { action, method, enctype });
    form.append(Object.assign(document.createElement('textarea'), { name: params.text, value: shared }));
    document.body.append(form);
    form.submit();
  }, text);

journey.use({ permissions: ['clipboard-read', 'clipboard-write'] });

journey('a visitor wants to see a place that was shared with them', async ({ page }) => {
  const louvre = sheetOf(page, 'Musée du Louvre');
  const link = await journey.step('receives a link to a place', async () => {
    await openedByTheLouvre(page);
    await placeOpened(page, 'louvre', LOUVRE);
    await louvre.getByRole('button', { name: 'Share' }).click();
    await expect.poll(() => copied(page)).toMatch(A_PLACE_AT_ZOOM_17);
    return copied(page);
  });

  await journey.step('opens the link and sees the sheet of the place', async () => {
    await page.goto('about:blank');
    await page.goto(link);
    await expect(louvre.getByRole('heading', { name: 'Musée du Louvre' })).toBeVisible();
  });

  await journey.step('sees the map framed on the place', async () => {
    await expect(page.getByRole('img', { name: 'Musée du Louvre' })).toBeVisible();
  });

  await journey.step('closes the sheet, which leaves the address', async () => {
    await louvre.getByRole('button', { name: 'Close the sheet' }).click();
    await expect(page).toHaveURL(A_VIEW_ALONE);
  });

  await journey.step('shares the place in turn', async () => {
    await placeOpened(page, 'louvre', LOUVRE);
    await louvre.getByRole('button', { name: 'Share' }).click();
    await expect.poll(() => copied(page)).toBe(link);
  });

  await journey.step('opens a link to a place that no longer exists', async () => {
    await page.goto('about:blank');
    await page.goto(link.replace(PLACE_OF_THE_LINK, 'place=nowhere'));
    await expect(page.getByRole('heading', { name: 'Place not found' })).toBeVisible();
  });

  await journey.step('shares a link of another app to the installed app', async () => {
    await expect.poll(() => readyToReceive(page)).toBe(true);
    await shareToTheApp(page, `Look ${LINK_OF_ANOTHER_APP}`);
    await expect(louvre.getByRole('heading', { name: 'Musée du Louvre' })).toBeVisible();
  });

  await journey.step('shares a text without a link, which is searched', async () => {
    await shareToTheApp(page, 'Musée du Louvre');
    await expect(searchField(page)).toHaveValue('Musée du Louvre');
  });

  await journey.step('opens the link on a phone and enlarges the sheet over the mark of the place', async () => {
    await page.setViewportSize(A_PHONE);
    await page.goto('about:blank');
    await page.goto(link);
    await page.getByRole('button', { name: 'Enlarge the sheet' }).click();
    await expect.poll(() => page.getByRole('img', { name: 'Musée du Louvre' }).evaluate(underTheSheetAtItsCentre)).toBe(true);
  });
});
