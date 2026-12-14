import type { Itinerary, LineKind, Ride } from '../../domain/itinerary';
import type { Warning } from '../../domain/traffic-alerts';

type BadgeWords = {
  readonly badges: Readonly<Record<LineKind, (name: string) => string>>;
  readonly spoken: Readonly<Record<LineKind, (name: string) => string>>;
};

type Badge = {
  readonly kind: 'line';
  readonly text: string;
  readonly spoken: string;
  readonly background: string;
  readonly color: string;
  readonly alert?: 'interrupted' | 'disrupted';
};

type Link = { readonly kind: 'walk' } | Badge;

const badgeOf = ({ line: { kind, name, color, textColor } }: Ride, words: BadgeWords): Badge => ({
  kind: 'line',
  text: words.badges[kind](name),
  spoken: words.spoken[kind](name),
  background: `#${color}`,
  color: `#${textColor}`
});

const warnedOf = (badge: Badge, ride: Ride, warning: Warning | undefined): Badge => {
  if (warning?.line !== ride.line) {
    return badge;
  }
  return { ...badge, alert: warning.level === 'interrupted' ? 'interrupted' : 'disrupted' };
};

const chainOf = ({ legs }: Itinerary, words: BadgeWords, warning?: Warning): readonly Link[] =>
  legs.flatMap(({ mode, ride }, index): readonly Link[] => {
    if (ride !== undefined) {
      return [warnedOf(badgeOf(ride, words), ride, warning)];
    }
    const transfer = index > 0 && index < legs.length - 1;
    return mode === 'walk' && !transfer ? [{ kind: 'walk' }] : [];
  });

export { type Badge, type BadgeWords, badgeOf, chainOf, type Link };
