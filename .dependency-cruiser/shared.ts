const ROOT_FILES = '^[^/]+[.]ts$';

const STORIES: readonly string[] = ['[.](?:stories|story)[.]ts$', '[.]story[.]svelte$', '^[.]storybook/', ROOT_FILES];

const MAP_DRAWING: readonly string[] = [
  '^src/features/map/ui/(?:components|slots)/',
  '^src/features/map/abilities/[^/]+/ui/(?:components|slots)/',
  '^src/features/(?:places|search|my-places|directions)/abilities/[^/]+/ui/components/',
  '^src/features/map/abilities/[^/]+/implementation/(?:maplibre|ign|openfreemap)/',
  '^src/routes/[+]page[.]svelte$'
];

export const TESTS = '[.](?:(?:spec|steps|e2e|stories|story)[.]ts|story[.]svelte)$';

export const UNIT_TESTS = '[.](?:(?:spec|stories|story)[.]ts|story[.]svelte)$';

export const COMPOSITION_TESTS = '[.](?:steps|e2e)[.]ts$';

export const TEST_TOOLS: readonly string[] = [
  'vitest',
  'vitest-browser-svelte',
  'fast-check',
  'fake-indexeddb',
  'storybook',
  '@storybook/sveltekit',
  '@maplibre/maplibre-gl-style-spec'
];

export const TEST_TOOL_PATHS: readonly string[] = TEST_TOOLS.map((name) => `node_modules/${name}/`);

export const ENTRY_POINTS: string[] = [
  '^src/routes/',
  '^src/hooks(?:[.]server)?[.]ts$',
  '^src/service-worker[.]ts$',
  '^src/libraries/[^/]+/cli[.]ts$',
  '^[^/]+[.]config[.]ts$',
  '^[.]size-limit[.]ts$'
];

export const DOMAIN_PACKAGES: readonly string[] = ['rxjs', 'colorjs.io', 'opening_hours', 'libphonenumber-js'];

export const DOMAIN_PACKAGE_PATHS: readonly string[] = DOMAIN_PACKAGES.map((name) => `node_modules/${name}/`);

export const LIBRARY_DEPENDENCIES: Readonly<Record<string, readonly string[]>> = {
  design: ['network'],
  'postal-address': ['network']
};

export const BUILD_TIME_DEPENDENCIES: readonly {
  readonly name: string;
  readonly from: string;
  readonly allowed: readonly string[];
}[] = [
  {
    name: 'in-memory-adapters-dependencies',
    from: '^src/features/.+/implementation/in-memory/',
    allowed: ['@faker-js/faker']
  },
  {
    name: 'fake-places-dependencies',
    from: '^src/libraries/fake-places/',
    allowed: ['@faker-js/faker']
  },
  {
    name: 'map-glyphs-dependencies',
    from: '^src/libraries/map-glyphs/',
    allowed: ['fontnik', 'woff2-encoder', 'inter-ui']
  },
  {
    name: 'map-sprite-dependencies',
    from: '^src/libraries/map-sprite/',
    allowed: ['@basemaps/sprites']
  },
  {
    name: 'app-icon-dependencies',
    from: '^src/libraries/app-icon/',
    allowed: ['sharp']
  },
  {
    name: 'web-app-manifest-dependencies',
    from: '^src/libraries/web-app-manifest/',
    allowed: ['@types/web-app-manifest', 'web-app-manifest']
  },
  {
    name: 'architecture-docs-dependencies',
    from: '^src/libraries/architecture-docs/',
    allowed: ['yaml']
  },
  {
    name: 'license-check-dependencies',
    from: '^src/libraries/license-check/',
    allowed: ['spdx-satisfies', 'yaml']
  },
  {
    name: 'prerendered-endpoints-dependencies',
    from: '^src/routes/.+/[+]server[.]ts$',
    allowed: ['@sveltejs/kit']
  }
];

export const BUILD_TIME_CODE: readonly string[] = BUILD_TIME_DEPENDENCIES.map(({ from }) => from);

export const CONFINED_PACKAGES: readonly {
  readonly name: string;
  readonly places: readonly string[];
}[] = [
  { name: 'maplibre-gl', places: MAP_DRAWING },
  { name: '@maplibre/maplibre-gl-style-spec', places: MAP_DRAWING },
  { name: 'minisearch', places: ['/implementation/minisearch/'] },
  { name: '@fragaria/address-formatter', places: ['[.]presenter[.]ts$', '[.]d[.]ts$'] },
  { name: 'colorjs.io', places: ['/domain/'] },
  { name: 'opening_hours', places: ['/domain/', '^src/libraries/fake-places/'] },
  { name: 'svelte', places: ['/ui/', '^src/libraries/design/', '^src/routes/'] },
  { name: '@sveltejs/kit', places: ['^src/routes/', '^src/hooks(?:[.]server)?[.]ts$', ROOT_FILES] },
  { name: 'vite', places: ['^src/libraries/chunk-loading/', ROOT_FILES] },
  { name: 'vitest', places: [UNIT_TESTS, ROOT_FILES] },
  { name: 'vitest-browser-svelte', places: ['[.]svelte[.]spec[.]ts$'] },
  { name: 'fast-check', places: ['[.]spec[.]ts$'] },
  { name: 'fake-indexeddb', places: ['/implementation/browser/[^/]+[.]spec[.]ts$'] },
  { name: 'storybook', places: STORIES },
  { name: '@storybook/sveltekit', places: STORIES },
  { name: '@cucumber/cucumber', places: ['[.]steps[.]ts$'] },
  { name: '@playwright/test', places: ['^tests/(?:e2e|screens)/', ROOT_FILES] }
];
