import type { IForbiddenRuleType } from 'dependency-cruiser';

export const FORBIDDEN_ROUTES: IForbiddenRuleType[] = [
  {
    name: 'routes-compose-features',
    severity: 'error',
    comment:
      'Routes are the only place where features are composed: they import the modules they need from features, ' +
      'configuration, libraries and translations, never another file of the routes, their own folder included: ' +
      'what a module beside a route would hold is wiring, which belongs to the route, or a rule, which belongs to a domain.',
    from: { path: '^src/routes/' },
    to: {
      pathNot: [
        '^src/features/',
        '^src/configuration/',
        '^src/libraries/',
        '^[.]paraglide/',
        '^[.]svelte-kit/',
        '^[$]app/',
        '/[$]types$',
        'node_modules/'
      ]
    }
  },
  {
    name: 'routes-render-pages-and-slots',
    severity: 'error',
    comment:
      'A route renders one page of a feature and fills its slots: of the components of a feature, it imports only ' +
      'pages and slots, never one of the components that a page or a slot holds.',
    from: { path: '^src/routes/' },
    to: { path: '^src/features/.+/ui/.+[.]svelte$', pathNot: '^src/features/.+/ui/(?:pages|slots)/[^/]+[.]svelte$' }
  }
];
