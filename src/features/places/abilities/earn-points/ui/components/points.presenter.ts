import { m } from '#i18n/messages';
import { getLocale } from '#i18n/runtime';
import type { Kind } from '../../domain/counted';
import type { Earned, Level, Progress } from '../../domain/earn-points';

const isOne = (count: number): boolean => new Intl.PluralRules(getLocale()).select(count) === 'one';

const plusText = (points: number): string =>
  points === 1 ? m.points_plus_one({ count: points }) : m.points_plus_many({ count: points });

const kindText = (kind: Kind): string => {
  const Texts: Readonly<Record<Kind, string>> = {
    review: m.points_review(),
    report: m.points_report(),
    correction: m.points_correction(),
    hours: m.points_hours()
  };
  return Texts[kind];
};

const levelName = (level: Level): string => {
  const Names: Readonly<Record<Level, string>> = {
    scout: m.points_level_scout(),
    ferryman: m.points_level_ferryman(),
    lookout: m.points_level_lookout(),
    lighthouse: m.points_level_lighthouse()
  };
  return Names[level];
};

const kindLine = ({ kind, onTheSpot }: Earned): string =>
  onTheSpot ? `${kindText(kind)} · ${m.points_on_the_spot()}` : kindText(kind);

const reachedText = (level: Level): string => m.points_reached({ level: levelName(level) });

const missingText = ({ level, missing }: Progress): string =>
  missing === 1
    ? m.points_missing_one({ count: missing, level: levelName(level) })
    : m.points_missing_many({ count: missing, level: levelName(level) });

const reviewThanks = (gain: Earned | undefined): string =>
  gain === undefined
    ? m.place_review_thanks()
    : `${m.place_review_thanks()} ${[plusText(gain.points), ...(gain.onTheSpot ? [m.points_on_the_spot()] : [])].join(' · ')}`;

const levelThanks = (reviews: number): string =>
  reviews === 1 ? m.points_thanks_one() : m.points_thanks_many({ count: reviews });

const colourName = (level: Level | undefined): string => (level === undefined ? m.points_colour_classic() : levelName(level));

const fromText = (from: number): string =>
  from === 1 ? m.points_colour_from_one({ count: from }) : m.points_colour_from_many({ count: from });

export { colourName, fromText, isOne, kindLine, levelName, levelThanks, missingText, plusText, reachedText, reviewThanks };
