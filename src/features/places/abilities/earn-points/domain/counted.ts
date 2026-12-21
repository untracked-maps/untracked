const KINDS = ['review', 'report', 'correction', 'hours'] as const;

type Kind = (typeof KINDS)[number];

type Counted = {
  readonly kind: Kind;
  readonly place: string;
  readonly day: string;
  readonly points: number;
};

export { type Counted, KINDS, type Kind };
