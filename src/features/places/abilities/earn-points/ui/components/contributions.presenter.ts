import { m } from '#i18n/messages';
import { KINDS, type Kind } from '../../domain/counted';
import { LEVELS, type Level, type Progress, SCALE } from '../../domain/earn-points';
import type { Contributions } from '../../domain/my-contributions';
import { isOne, levelName } from './points.presenter';

type Counter = { readonly kind: Kind; readonly count: number; readonly label: string };

const summaryText = ({ level, counts }: Contributions): string =>
  level === undefined ? m.contributions_no_level() : m.contributions_summary({ level: levelName(level), count: counts.review });

const levelOfText = (level: Level): string => m.contributions_level_of({ count: LEVELS.indexOf(level) + 1 });

const pointsText = (total: number): string =>
  isOne(total) ? m.contributions_points_one({ count: total }) : m.contributions_points_many({ count: total });

const stillText = ({ level, missing }: Progress): string =>
  missing === 1
    ? m.contributions_still_one({ count: missing, level: levelName(level) })
    : m.contributions_still_many({ count: missing, level: levelName(level) });

const labelOf = (kind: Kind, count: number): string => {
  const Labels: Readonly<Record<Kind, readonly [string, string]>> = {
    review: [m.contributions_reviews_one(), m.contributions_reviews_many()],
    correction: [m.contributions_corrections_one(), m.contributions_corrections_many()],
    hours: [m.contributions_hours_one(), m.contributions_hours_many()],
    report: [m.contributions_reports_one(), m.contributions_reports_many()]
  };
  const [one, many] = Labels[kind];
  return isOne(count) ? one : many;
};

const COUNTED_KINDS: readonly Kind[] = ['review', 'correction', 'hours', 'report'];

const countersOf = ({ counts }: Contributions): readonly Counter[] =>
  COUNTED_KINDS.map((kind) => ({ kind, count: counts[kind], label: labelOf(kind, counts[kind]) }));

const howText = (kind: Kind): string => {
  const Texts: Readonly<Record<Kind, string>> = {
    review: m.contributions_how_review(),
    report: m.contributions_how_report(),
    correction: m.contributions_how_correction(),
    hours: m.contributions_how_hours()
  };
  return Texts[kind];
};

const scaleOf = (): readonly { readonly text: string; readonly gain: string }[] =>
  KINDS.map((kind) => ({ text: howText(kind), gain: m.contributions_gain({ count: SCALE[kind] }) }));

export { countersOf, levelOfText, pointsText, scaleOf, stillText, summaryText };
