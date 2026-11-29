import type { Place } from '../../../domain/place';

const TABLE_FILTERS = ['terrace', 'vegetarian', 'takeaway', 'wheelchair'] as const;

type TableFilter = (typeof TABLE_FILTERS)[number];

type Answer = 'yes' | 'no' | 'unknown';

type Opening = 'open' | 'closed' | 'unknown';

type Reading = {
  readonly key: string;
  readonly yes: readonly string[];
  readonly no: readonly string[];
};

type Sorted = {
  readonly kept: readonly Place[];
  readonly apart: readonly Place[];
};

const READINGS: Readonly<Record<TableFilter, Reading>> = {
  terrace: { key: 'outdoor_seating', yes: ['yes'], no: ['no'] },
  vegetarian: { key: 'diet:vegetarian', yes: ['yes', 'only'], no: ['no'] },
  takeaway: { key: 'takeaway', yes: ['yes', 'only'], no: ['no'] },
  wheelchair: { key: 'wheelchair', yes: ['yes'], no: ['limited', 'no'] }
};

const ANSWER_OF_OPENING: Readonly<Record<Opening, Answer>> = { open: 'yes', closed: 'no', unknown: 'unknown' };

const answerOf =
  (place: Place) =>
  (filter: TableFilter): Answer => {
    const { key, yes, no } = READINGS[filter];
    const value = place.tags?.[key];
    if (value === undefined) {
      return 'unknown';
    }
    if (yes.includes(value)) {
      return 'yes';
    }
    return no.includes(value) ? 'no' : 'unknown';
  };

const verdictOf = (answers: readonly Answer[]): Answer => {
  if (answers.includes('no')) {
    return 'no';
  }
  return answers.includes('unknown') ? 'unknown' : 'yes';
};

const offeredBy = (places: readonly Place[], active: readonly TableFilter[]): readonly TableFilter[] =>
  TABLE_FILTERS.filter((filter) => !active.includes(filter) && places.some((place) => answerOf(place)(filter) === 'yes'));

const sortedBy =
  (active: readonly TableFilter[], openings: ReadonlyMap<string, Opening> | undefined) =>
  (places: readonly Place[]): Sorted => {
    const verdicts = places.map((place) =>
      verdictOf([
        ...active.map(answerOf(place)),
        ...(openings === undefined ? [] : [ANSWER_OF_OPENING[openings.get(place.id) ?? 'unknown']])
      ])
    );
    return {
      kept: places.filter((_, rank) => verdicts[rank] === 'yes'),
      apart: places.filter((_, rank) => verdicts[rank] === 'unknown')
    };
  };

export { type Opening, offeredBy, sortedBy, type TableFilter };
