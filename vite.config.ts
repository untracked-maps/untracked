import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { playwright } from '@vitest/browser-playwright';
import type { Plugin } from 'vite';
import { defineConfig, type ViteUserConfig } from 'vitest/config';
import type { BrowserCommand } from 'vitest/node';
import { INSTALL_OFFER_BEFORE_START } from '#configuration/installation';
import { SHARED_TEXT_BEFORE_START } from '#configuration/share';
import { THEME_BEFORE_FIRST_PAINT } from '#configuration/theme';
import { WELCOME_BEFORE_FIRST_PAINT } from '#configuration/welcome';
import { kitBasePath, type Locales, localeUrlPatterns } from '#libraries/base-path/base-path';
import { listLicenses } from '#libraries/license-texts/shipped-licenses';
import { RECOVER_BEFORE_START } from '#libraries/start-recovery/start-recovery';

const PATH_SEPARATOR = /[/\\]/u;

const SCROLLABLE_REGIONS: readonly string[] = [
  'src/libraries/design/bottom-sheet.svelte',
  'src/features/places/abilities/show-street-view/ui/slots/street-view.slot.svelte'
];

const SVELTEKIT_ANNOUNCER_STYLE =
  'position: absolute; left: 0; top: 0; clip: rect(0 0 0 0); clip-path: inset(50%); overflow: hidden; white-space: nowrap; width: 1px; height: 1px';

const sha256 = (text: string): `sha256-${string}` => `sha256-${createHash('sha256').update(text).digest('base64')}`;

const basePath = process.env['BASE_PATH'] ?? '';
const locales: Locales = JSON.parse(readFileSync('./project.inlang/settings.json', 'utf8'));
const urlPatterns = localeUrlPatterns(basePath, locales);
const { version }: { readonly version: string } = JSON.parse(readFileSync('./package.json', 'utf8'));
const OUTSIDE_THE_PAGE = -1;
const pages: readonly string[] = [
  '',
  ...readdirSync('./src/routes/(content)', { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name)
];
const translatedPages: `/${string}`[] = locales.locales
  .filter((locale) => locale !== locales.baseLocale)
  .flatMap((locale) => pages.map((name): `/${string}` => `/${locale}/${name}`));

const parkPointer: BrowserCommand<[]> = async ({ page }) => {
  await page.mouse.move(OUTSIDE_THE_PAGE, OUTSIDE_THE_PAGE);
};

const reduceMotion: BrowserCommand<[reduced: boolean]> = async ({ page }, reduced) => {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
};

const LICENSES_LISTED_WITH_THE_BROWSER_FILES: Plugin = {
  name: 'untracked:list-licenses',
  applyToEnvironment: ({ name }) => name === 'client',
  writeBundle: async ({ dir = '' }, bundle) =>
    listLicenses(dir, {
      modules: Object.values(bundle).flatMap((file) => (file.type === 'chunk' ? file.moduleIds : [])),
      besides: ['node_modules/inter-ui', 'node_modules/@inlang/paraglide-js'],
      holdingTheirDependencies: ['node_modules/maplibre-gl', 'node_modules/@fragaria/address-formatter']
    })
};

const config: ViteUserConfig = defineConfig({
  plugins: [
    LICENSES_LISTED_WITH_THE_BROWSER_FILES,
    sveltekit({
      compilerOptions: {
        runes: ({ filename }) => (filename.split(PATH_SEPARATOR).includes('node_modules') ? undefined : true),
        warningFilter: ({ code, filename = '' }) =>
          !(code === 'a11y_no_noninteractive_tabindex' && SCROLLABLE_REGIONS.some((region) => filename.endsWith(region)))
      },
      adapter: adapter(),
      prerender: { entries: ['*', ...translatedPages] },
      serviceWorker: { register: false },
      version: { name: version },
      inlineStyleThreshold: 2048,
      paths: { relative: false, base: kitBasePath(basePath) },
      csp: {
        mode: 'hash',
        directives: {
          'default-src': ['self'],
          'script-src': [
            'self',
            sha256(RECOVER_BEFORE_START),
            sha256(THEME_BEFORE_FIRST_PAINT),
            sha256(WELCOME_BEFORE_FIRST_PAINT),
            sha256(INSTALL_OFFER_BEFORE_START),
            sha256(SHARED_TEXT_BEFORE_START)
          ],
          'style-src': ['self'],
          'style-src-attr': ['unsafe-hashes', sha256(SVELTEKIT_ANNOUNCER_STYLE)],
          'img-src': ['self', 'data:'],
          'font-src': ['self'],
          'connect-src': [
            'self',
            'https://tiles.openfreemap.org',
            'https://data.geopf.fr',
            'https://data.iledefrance-mobilites.fr'
          ],
          'manifest-src': ['self'],
          'worker-src': ['self'],
          'object-src': ['none'],
          'base-uri': ['self'],
          'form-action': ['self']
        }
      }
    }),
    paraglideVitePlugin({
      project: './project.inlang',
      outdir: './.paraglide',
      emitTsDeclarations: true,
      strategy: ['url', 'baseLocale'],
      ...(urlPatterns === undefined ? {} : { urlPatterns })
    })
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'maplibre', test: /[\\/]node_modules[\\/]maplibre-gl[\\/]/u },
            { name: 'rxjs', test: /[\\/]node_modules[\\/]rxjs[\\/]/u }
          ]
        }
      }
    }
  },
  test: {
    expect: { requireAssertions: true },
    allowOnly: false,
    passWithNoTests: false,
    sequence: { shuffle: true },
    coverage: {
      provider: 'v8',
      thresholds: { lines: 100, branches: 100, functions: 100, statements: 100, perFile: true },
      include: ['src/{configuration,features,libraries}/**/*.ts'],
      exclude: [
        '**/*.spec.ts',
        '**/*.stories.ts',
        '**/*.story.ts',
        '**/*.steps.ts',
        'src/libraries/*/cli.ts',
        '**/ui/**/!(*.presenter).ts',
        'src/features/map/abilities/show-map/implementation/openfreemap/style/{boundaries,buildings,colours,fonts,house-numbers,land,pedestrian,places,rail,road-names,roads,sprite,sprite-icons,stations,tiles,water}.ts',
        'src/libraries/design/{fitted-hint,image-loaded,long-press,map-covers}.ts'
      ]
    },
    projects: [
      {
        extends: './vite.config.ts',
        test: {
          name: 'component',
          browser: {
            enabled: true,
            provider: playwright(),
            instances: [{ browser: 'chromium', headless: true }],
            trace: { mode: 'retain-on-failure', tracesDir: '.vitest/traces' },
            commands: { parkPointer, reduceMotion }
          },
          include: ['src/**/*.svelte.spec.ts'],
          setupFiles: ['./vitest.browser-setup.ts']
        }
      },
      {
        extends: './vite.config.ts',
        plugins: [storybookTest({ configDir: '.storybook' })],
        test: {
          name: 'stories',
          browser: {
            enabled: true,
            provider: playwright(),
            instances: [{ browser: 'chromium', headless: true }],
            commands: { parkPointer, reduceMotion }
          },
          setupFiles: ['./vitest.browser-setup.ts']
        }
      },
      {
        extends: './vite.config.ts',
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.spec.ts'],
          exclude: ['src/**/*.svelte.spec.ts']
        }
      }
    ]
  }
});

export default config;
