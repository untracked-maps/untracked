import type { IForbiddenRuleType } from 'dependency-cruiser';
import { TESTS } from '#dependency-cruiser/shared';

export const FORBIDDEN_TESTS: IForbiddenRuleType[] = [
  {
    name: 'tests-without-fake-data',
    severity: 'error',
    comment:
      'A test writes its own inputs, to show the case it tests: it never reads the fake places or Faker, which only their own library tests.',
    from: { path: TESTS, pathNot: '^src/libraries/fake-places/' },
    to: { path: ['^src/libraries/fake-places/', 'node_modules/@faker-js/'] }
  },
  {
    name: 'tests-read-only-their-own-json',
    severity: 'error',
    comment:
      'A test reads only the JSON files of its own folder, the data it tests, never a data set shared with other tests. The check of the translations reads them all.',
    from: { path: `^(.+)/[^/]+${TESTS}`, pathNot: '^src/libraries/i18n/messages[.]spec[.]ts$' },
    to: { path: '[.]json$', pathNot: '^$1/[^/]+[.]json$' }
  },
  {
    name: 'unit-tests-without-browser',
    severity: 'error',
    comment:
      'A unit test runs without a browser: it never imports Vitest browser mode, Playwright, Testing Library or a Svelte component, which only the component tests run in Chromium.',
    from: { path: '[.]spec[.]ts$', pathNot: '[.]svelte[.]spec[.]ts$' },
    to: {
      path: [
        '(?:^|node_modules/)vitest/browser',
        '(?:^|node_modules/)@vitest/browser',
        '(?:^|node_modules/)vitest-browser-',
        '(?:^|node_modules/)(?:@playwright/|playwright(?:-core)?(?:/|$))',
        '(?:^|node_modules/)@testing-library/',
        '[.]svelte$'
      ]
    }
  },
  {
    name: 'stories-of-their-own-component',
    severity: 'error',
    comment:
      'A story exercises the component whose name it bears, and through it all it holds: it imports no other component, but the harness of the same name that frames it.',
    from: { path: '^(.+)/([^/]+)[.]stories[.]ts$' },
    to: { path: '[.]svelte$', pathNot: '^$1/$2(?:[.]story)?[.]svelte$' }
  },
  {
    name: 'feature-stories-of-pages-and-slots',
    severity: 'error',
    comment:
      'In a feature, only pages and slots have stories: the other components are reached through the page or the slot that holds them.',
    from: {
      path: '^src/features/.+[.]stories[.]ts$',
      pathNot: '^src/features/.+/ui/(?:pages|slots)/[^/]+[.]stories[.]ts$'
    },
    to: {}
  }
];
