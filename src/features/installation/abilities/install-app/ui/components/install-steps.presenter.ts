import { m } from '#i18n/messages';
import type { System } from '../../domain/install-app';
import type { Way } from '../../domain/way';

type Piece = {
  readonly text: string;
  readonly strong: boolean;
};

type Guide = {
  readonly title: string;
  readonly subtitle?: string;
  readonly steps: readonly (readonly Piece[])[];
  readonly elsewhere?: string;
  readonly losesPlaces: boolean;
};

const STRONG = '**';

const piecesOf = (step: string): readonly Piece[] =>
  step.split(STRONG).map((text, position) => ({ text, strong: position % 2 === 1 }));

const appleGuide = (share: string, system: System): Guide => ({
  title: system === 'iphone' ? m.install_steps_iphone() : m.install_app(),
  subtitle: m.install_steps_three(),
  steps: [share, m.install_steps_more(), m.install_steps_add()].map(piecesOf),
  losesPlaces: true
});

const elsewhereGuide = (elsewhere: string): Guide => ({ title: m.install_app(), steps: [], elsewhere, losesPlaces: false });

const GUIDES: Readonly<Record<Exclude<Way, 'browser window'>, (system: System) => Guide>> = {
  'share button': (system) => appleGuide(m.install_steps_share(), system),
  'share menu': (system) => appleGuide(m.install_steps_share_menu(), system),
  'firefox menu': () => ({
    title: m.install_steps_firefox(),
    subtitle: m.install_steps_two(),
    steps: [m.install_steps_firefox_menu(), m.install_steps_firefox_install()].map(piecesOf),
    losesPlaces: false
  }),
  'open in safari': () => elsewhereGuide(m.install_steps_open_in_safari()),
  'open elsewhere': () => elsewhereGuide(m.install_steps_open_elsewhere())
};

const guideOf = (way: Way | undefined, system: System): Guide | undefined =>
  way === undefined || way === 'browser window' ? undefined : GUIDES[way](system);

export { type Guide, guideOf };
