import type { Locator, Page, Route } from '@playwright/test';

type Screen = {
  readonly name: string;
  readonly open: (page: Page) => Promise<void>;
  readonly landmark: (page: Page) => Locator;
  readonly refresh?: (page: Page) => Promise<void>;
};

const PLACE = 'Bibliothèque François Mitterrand';

const DIRECTIONS = /^Itinéraire/u;

const LIBRARY = /^Bibliothèque François-Mitterrand/u;

const ADDRESS = /^Rue de Rivoli.*75001/u;

const SEARCH = /^Rechercher un lieu/u;

const SERVICES = /tiles\.openfreemap\.org|data\.geopf\.fr|data\.iledefrance-mobilites\.fr/u;

const TILES = { tilejson: '3.0.0', tiles: ['https://tiles.openfreemap.org/{z}/{x}/{y}.pbf'], minzoom: 0, maxzoom: 14 };

const answerWithEmptyTiles = (route: Route): Promise<void> =>
  route.request().url().endsWith('/planet') ? route.fulfill({ json: TILES }) : route.fulfill({ body: '' });

const button = (page: Page, name: string): Locator => page.getByRole('button', { name, exact: true, disabled: false });

const directionsTo = (page: Page): Locator =>
  page.getByRole('region', { name: LIBRARY }).getByRole('button', { name: DIRECTIONS });

const results = (page: Page): Locator => page.getByRole('option', { name: LIBRARY });

const search = (page: Page): Locator => page.getByRole('combobox', { name: SEARCH, disabled: false });

const offline = (page: Page): Locator => page.getByText('Pas de connexion');

const heading =
  (name: string) =>
  (page: Page): Locator =>
    page.getByRole('heading', { name });

const home = async (page: Page): Promise<void> => {
  await page.addInitScript(() => localStorage.setItem('untracked-maps.welcome.acknowledged', 'true'));
  await page.route(SERVICES, answerWithEmptyTiles);
  await page.goto('./fr#map=17/48.8606/2.3377');
  await button(page, 'Me localiser').waitFor();
};

const searchResults = async (page: Page): Promise<void> => {
  await home(page);
  await search(page).fill('biblio');
};

const place = async (page: Page): Promise<void> => {
  await home(page);
  await search(page).fill(PLACE);
  await results(page).click();
};

const directions = async (page: Page): Promise<void> => {
  await place(page);
  await directionsTo(page).click();
};

const directionsToSpot = async (page: Page): Promise<void> => {
  await home(page);
  await search(page).fill('rue de rivoli');
  await page.getByRole('option', { name: ADDRESS }).click();
  await page.getByRole('button', { name: DIRECTIONS }).click();
};

const list = async (page: Page): Promise<void> => {
  await home(page);
  await button(page, 'Restaurants').click();
};

const mapTypes = async (page: Page): Promise<void> => {
  await home(page);
  await button(page, 'Type de carte').click();
};

const about = async (page: Page): Promise<void> => {
  await home(page);
  await button(page, 'À propos de cette carte').click();
};

const myPlaces = async (page: Page): Promise<void> => {
  await home(page);
  await button(page, 'Mes lieux').click();
};

const connectionLost = async (page: Page): Promise<void> => {
  await page.context().setOffline(true);
  await offline(page).waitFor();
  await page.context().setOffline(false);
  await page.getByText('Connexion rétablie').waitFor();
  await page.context().setOffline(true);
};

const SCREENS: readonly Screen[] = [
  { name: 'home', open: home, landmark: (page): Locator => button(page, 'Me localiser') },
  { name: 'search', open: searchResults, landmark: results },
  { name: 'place', open: place, landmark: directionsTo },
  { name: 'directions', open: directions, landmark: (page): Locator => button(page, 'Aller') },
  { name: 'directions to a spot', open: directionsToSpot, landmark: (page): Locator => button(page, 'Aller') },
  { name: 'list', open: list, landmark: heading('Restaurants') },
  { name: 'map types', open: mapTypes, landmark: (page): Locator => page.getByRole('radio', { name: 'Satellite' }) },
  {
    name: 'about',
    open: about,
    landmark: (page): Locator => page.getByRole('dialog').getByRole('link', { name: 'Nouveautés' })
  },
  { name: 'my places', open: myPlaces, landmark: heading('Mes lieux') }
];

const MESSAGE: Screen = { name: 'message', open: home, landmark: offline, refresh: connectionLost };

export { MESSAGE, SCREENS, type Screen };
