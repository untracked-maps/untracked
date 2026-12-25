import { m } from '#i18n/messages';
import { getLocale } from '#i18n/runtime';
import { distanceText } from '#libraries/distance-text/distance-text';
import type { ToDo } from '../../domain/to-do-nearby';
import { isOne } from './points.presenter';

const awayText = ({ place, metres }: ToDo): string => `${place.name} · ${distanceText(metres, getLocale())}`;

const missingText = ({ missing }: ToDo): string =>
  missing === 'hours' ? m.contributions_hours_unknown() : m.contributions_no_review();

const gainText = ({ points }: ToDo): string => m.contributions_gain({ count: points });

const ratedText = (count: number): string =>
  isOne(count) ? m.contributions_rated_one({ count }) : m.contributions_rated_many({ count });

const ratingText = (rating: number): string => m.contributions_your_rating({ count: rating });

export { awayText, gainText, missingText, ratedText, ratingText };
