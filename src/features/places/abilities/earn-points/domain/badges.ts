import type { Counted, Kind } from './counted';

const BADGES = [
  'guardian',
  'sentinel',
  'cartographer',
  'gourmet',
  'explorer',
  'neighbourhood',
  'culture',
  'coffee',
  'night'
] as const;

type Badge = (typeof BADGES)[number];

type Area = { readonly city: string; readonly arrondissement?: number };

type BadgeProgress = {
  readonly badge: Badge;
  readonly count: number;
  readonly goal: number;
  readonly earned: boolean;
  readonly area?: Area;
};

type Told = { readonly status: 'progress' | 'earned'; readonly progress: BadgeProgress };

type Rule = {
  readonly goal: number;
  readonly counts: (counted: Counted) => boolean;
  readonly measure: (counted: readonly Counted[]) => { readonly count: number; readonly area?: Area };
};

const CITIES_WITH_ARRONDISSEMENTS: ReadonlySet<string | undefined> = new Set(['Paris', 'Lyon', 'Marseille']);

const ARRONDISSEMENTS_IN_POSTAL_CODE = 100;

const CULTURE: ReadonlySet<string | undefined> = new Set(['museum', 'theatre', 'cinema']);

const BADGE_OF_KIND: Readonly<Partial<Record<Kind, Badge>>> = {
  hours: 'guardian',
  report: 'sentinel',
  correction: 'cartographer'
};

const REVIEW_BADGES: ReadonlySet<Badge> = new Set(['gourmet', 'explorer', 'neighbourhood', 'culture', 'coffee', 'night']);

const areaOf = ({ addressLocality, postalCode }: Counted): readonly Area[] => {
  if (addressLocality === undefined) {
    return [];
  }
  return CITIES_WITH_ARRONDISSEMENTS.has(addressLocality) && postalCode !== undefined
    ? [{ city: addressLocality, arrondissement: Number(postalCode) % ARRONDISSEMENTS_IN_POSTAL_CODE }]
    : [{ city: addressLocality }];
};

const keyOf = ({ city, arrondissement }: Area): string => JSON.stringify([city, arrondissement]);

const counting = (counted: readonly Counted[]): { readonly count: number } => ({ count: counted.length });

const distinct = (values: readonly string[]): number => new Set(values).size;

const busiestArea = (counted: readonly Counted[]): { readonly count: number; readonly area?: Area } => {
  const areas = counted.flatMap(areaOf);
  const [busiest] = areas
    .map((area) => ({ area, count: areas.filter((other) => keyOf(other) === keyOf(area)).length }))
    .toSorted((one, other) => other.count - one.count);
  return busiest ?? { count: 0 };
};

const reviewOf =
  (categories: ReadonlySet<string | undefined>) =>
  ({ kind, category }: Counted): boolean =>
    kind === 'review' && categories.has(category);

const RULES: Readonly<Record<Badge, Rule>> = {
  guardian: { goal: 10, counts: ({ kind }) => kind === 'hours', measure: counting },
  sentinel: { goal: 5, counts: ({ kind }) => kind === 'report', measure: counting },
  cartographer: {
    goal: 10,
    counts: ({ kind }) => kind === 'correction' || kind === 'hours',
    measure: (counted) => ({ count: distinct(counted.map(({ place }) => place)) })
  },
  gourmet: { goal: 10, counts: reviewOf(new Set(['restaurant'])), measure: counting },
  explorer: {
    goal: 5,
    counts: ({ kind }) => kind === 'review',
    measure: (counted) => ({ count: distinct(counted.flatMap(areaOf).map(({ city }) => city)) })
  },
  neighbourhood: { goal: 5, counts: ({ kind }) => kind === 'review', measure: busiestArea },
  culture: { goal: 5, counts: reviewOf(CULTURE), measure: counting },
  coffee: { goal: 5, counts: reviewOf(new Set(['cafe'])), measure: counting },
  night: { goal: 5, counts: reviewOf(new Set(['bar', 'pub'])), measure: counting }
};

const progressOf =
  (counted: readonly Counted[]) =>
  (badge: Badge): BadgeProgress => {
    const { goal, counts, measure } = RULES[badge];
    const { count, area } = measure(counted.filter(counts));
    const reached = Math.min(count, goal);
    return { badge, count: reached, goal, earned: reached === goal, ...(area === undefined ? {} : { area }) };
  };

const badgesOf = (counted: readonly Counted[]): readonly BadgeProgress[] => BADGES.map(progressOf(counted));

const toldAfter = (kept: readonly Counted[], counted: Counted): Told | undefined => {
  const badge = BADGE_OF_KIND[counted.kind];
  if (badge === undefined || progressOf(kept)(badge).earned) {
    return undefined;
  }
  const progress = progressOf([...kept, counted])(badge);
  return { status: progress.earned ? 'earned' : 'progress', progress };
};

const reviewBadgesEarned = (counted: readonly Counted[]): number =>
  badgesOf(counted).filter(({ badge, earned }) => earned && REVIEW_BADGES.has(badge)).length;

export { type Area, type Badge, type BadgeProgress, badgesOf, reviewBadgesEarned, type Told, toldAfter };
