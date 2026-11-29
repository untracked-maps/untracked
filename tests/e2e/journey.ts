import {
  test as base,
  expect,
  type Locator,
  type Page,
  type PlaywrightTestArgs,
  type PlaywrightTestOptions,
  type PlaywrightWorkerArgs,
  type PlaywrightWorkerOptions,
  type Route,
  type TestType
} from '@playwright/test';

const BY_THE_LOUVRE = '#map=17/48.8606/2.3377';

const refuse = (route: Route): Promise<void> => route.abort();

const answerWithNothing = (route: Route): Promise<void> => route.fulfill({ status: 204 });

const reportPolicyRefusals = (): void => {
  document.addEventListener('securitypolicyviolation', (event) => {
    Reflect.apply(Reflect.get(globalThis, 'policyRefused'), globalThis, [`${event.violatedDirective} ${event.blockedURI}`]);
  });
};

type Faults = { readonly faults: readonly string[] };

const journey: TestType<PlaywrightTestArgs & PlaywrightTestOptions & Faults, PlaywrightWorkerArgs & PlaywrightWorkerOptions> =
  base.extend<Faults>({
    faults: [
      async ({ page }, use) => {
        const faults: string[] = [];
        await page.route('https://tiles.openfreemap.org/**', refuse);
        await page.route('https://data.geopf.fr/**', answerWithNothing);
        await page.route('https://data.iledefrance-mobilites.fr/**', answerWithNothing);
        await page.exposeFunction('policyRefused', (refusal: string) => {
          faults.push(`Content Security Policy refused ${refusal}`);
        });
        await page.addInitScript(reportPolicyRefusals);
        page.on('pageerror', (error) => {
          faults.push(error.message);
        });
        await use(faults);
        expect(faults).toEqual([]);
      },
      { auto: true }
    ]
  });

const theMap = (page: Page): Locator => page.getByRole('region', { name: 'Map', exact: true });

const searchField = (page: Page): Locator => page.getByRole('combobox', { name: 'Search a place', disabled: false });

const placesFound = (page: Page): Locator => page.getByRole('listbox', { name: 'Places and addresses found' });

const sheetOf = (page: Page, name: string): Locator => page.getByRole('region', { name });

const about = (page: Page): Locator => page.getByRole('dialog', { name: 'Untracked Maps' });

const copied = (page: Page): Promise<string> => page.evaluate(() => navigator.clipboard.readText());

const openedByTheLouvre = async (page: Page): Promise<void> => {
  await page.goto(`./${BY_THE_LOUVRE}`);
  await searchField(page).waitFor();
};

const placeOpened = async (page: Page, query: string, name: RegExp): Promise<void> => {
  await searchField(page).fill(query);
  await placesFound(page).getByRole('option', { name }).click();
};

export { about, copied, journey, openedByTheLouvre, placeOpened, placesFound, searchField, sheetOf, theMap };
