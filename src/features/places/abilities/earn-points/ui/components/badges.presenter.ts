import { m } from '#i18n/messages';
import type { Area, Badge, BadgeProgress, Told } from '../../domain/badges';

type Counted = { readonly count: number; readonly goal: number };

const badgeName = (badge: Badge): string => {
  const Names: Readonly<Record<Badge, string>> = {
    guardian: m.badge_guardian(),
    sentinel: m.badge_sentinel(),
    cartographer: m.badge_cartographer(),
    gourmet: m.badge_gourmet(),
    explorer: m.badge_explorer(),
    neighbourhood: m.badge_neighbourhood(),
    culture: m.badge_culture(),
    coffee: m.badge_coffee(),
    night: m.badge_night()
  };
  return Names[badge];
};

const countText = (badge: Badge, counted: Counted): string => {
  const Texts: Readonly<Record<Badge, (counted: Counted) => string>> = {
    guardian: m.badge_count_guardian,
    sentinel: m.badge_count_sentinel,
    cartographer: m.badge_count_cartographer,
    gourmet: m.badge_count_gourmet,
    explorer: m.badge_count_explorer,
    neighbourhood: m.badge_count_neighbourhood,
    culture: m.badge_count_culture,
    coffee: m.badge_count_coffee,
    night: m.badge_count_night
  };
  return Texts[badge](counted);
};

const areaText = ({ city, arrondissement }: Area): string => {
  if (arrondissement === undefined) {
    return city;
  }
  return arrondissement === 1
    ? m.badge_arrondissement_first({ count: arrondissement })
    : m.badge_arrondissement({ count: arrondissement });
};

const stateText = ({ badge, count, goal, earned, area }: BadgeProgress): string => {
  if (!earned) {
    return countText(badge, { count, goal });
  }
  return area === undefined ? m.badge_earned() : m.badge_earned_in({ area: areaText(area) });
};

const toldText = ({ status, progress }: Told): string =>
  status === 'earned'
    ? m.badge_obtained({ name: badgeName(progress.badge) })
    : m.badge_told({ name: badgeName(progress.badge), count: countText(progress.badge, progress) });

const thanksText = ({ badge, count }: BadgeProgress): string | undefined => {
  const Texts: Readonly<Partial<Record<Badge, string>>> = {
    guardian: m.badge_thanks_guardian({ count }),
    sentinel: m.badge_thanks_sentinel({ count }),
    cartographer: m.badge_thanks_cartographer({ count })
  };
  return Texts[badge];
};

export { badgeName, stateText, thanksText, toldText };
