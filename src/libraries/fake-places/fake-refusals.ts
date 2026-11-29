import type { Faker } from '@faker-js/faker';
import type { FakePlace } from './fake-place';

type Kind = FakePlace['kind'];

type FakeTags = Readonly<Record<string, string>>;

type Refusal = {
  readonly key: string;
  readonly kinds: readonly Kind[];
  readonly share: number;
};

const REFUSALS: readonly Refusal[] = [
  { key: 'outdoor_seating', kinds: ['restaurant', 'cafe', 'bar'], share: 0.3 },
  { key: 'diet:vegetarian', kinds: ['restaurant', 'cafe'], share: 0.2 },
  { key: 'takeaway', kinds: ['restaurant', 'cafe', 'bakery'], share: 0.2 }
];

const refusedBy =
  (faker: Faker, kind: Kind, tags: FakeTags) =>
  ({ key, kinds, share }: Refusal): readonly (readonly [string, string])[] =>
    kinds.includes(kind) && faker.datatype.boolean({ probability: share }) && tags[key] === undefined ? [[key, 'no']] : [];

const fakeRefusals = (faker: Faker, { kind }: Pick<FakePlace, 'kind'>, tags: FakeTags): FakeTags =>
  Object.fromEntries(REFUSALS.flatMap(refusedBy(faker, kind, tags)));

export { fakeRefusals };
