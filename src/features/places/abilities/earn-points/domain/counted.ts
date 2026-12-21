const KINDS = ['review', 'report', 'correction', 'hours'] as const;

type Kind = (typeof KINDS)[number];

type Counted = {
  readonly kind: Kind;
  readonly place: string;
  readonly day: string;
  readonly points: number;
  readonly category?: string;
  readonly postalCode?: string;
  readonly addressLocality?: string;
};

export { type Counted, KINDS, type Kind };
