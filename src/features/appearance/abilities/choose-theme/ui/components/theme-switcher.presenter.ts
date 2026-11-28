import { m } from '#i18n/messages';
import { THEME_CHOICES, type ThemeChoice } from '../../domain/choose-theme';

type ThemeOption = {
  readonly value: ThemeChoice;
  readonly label: string;
};

const LABELS: Readonly<Record<ThemeChoice, () => string>> = {
  light: m.theme_light,
  dark: m.theme_dark,
  system: m.theme_system
};

const themeOptions = (): readonly ThemeOption[] => THEME_CHOICES.map((value) => ({ value, label: LABELS[value]() }));

export { themeOptions };
