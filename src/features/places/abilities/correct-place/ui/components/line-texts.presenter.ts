import { m } from '#i18n/messages';
import { ACCESSES, type Access, type Line, type Refusal, TERRACES } from '../../domain/typed-lines';

type LineTexts = {
  readonly words: Readonly<Record<Access, string>>;
  readonly labels: Readonly<Record<Line, string>>;
  readonly inputModes: Readonly<Record<Line, 'tel' | 'url' | 'text'>>;
  readonly refusals: Readonly<Record<Refusal, string>>;
};

const INPUT_MODES: LineTexts['inputModes'] = {
  name: 'text',
  address: 'text',
  website: 'url',
  phone: 'tel',
  openingHours: 'text',
  terrace: 'text',
  wheelchair: 'text'
};

const labelsOf = (): LineTexts['labels'] => ({
  name: m.correct_name(),
  address: m.correct_address(),
  website: m.correct_website(),
  phone: m.correct_phone(),
  openingHours: m.correct_hours(),
  terrace: m.correct_terrace(),
  wheelchair: m.correct_wheelchair()
});

const refusalsOf = (): LineTexts['refusals'] => ({
  empty: m.correct_empty(),
  street: m.correct_street_empty(),
  number: m.correct_number_invalid(),
  website: m.correct_website_invalid(),
  phone: m.correct_phone_invalid(),
  choice: m.correct_choice(),
  'closed week': m.correct_hours_closed_week(),
  incomplete: m.correct_hours_incomplete(),
  overlap: m.correct_hours_overlap(),
  'overlap of days': m.correct_hours_overlap_of_days()
});

const lineTexts = (): LineTexts => ({
  words: { yes: m.correct_yes(), no: m.correct_no(), limited: m.correct_limited() },
  labels: labelsOf(),
  inputModes: INPUT_MODES,
  refusals: refusalsOf()
});

const ADD_HOURS = '--add-hours';

const answersOf = (line: Line): readonly Access[] => (line === 'terrace' ? TERRACES : ACCESSES);

const wordOf = (words: LineTexts['words'], answer: Access): string => words[answer];

export { ADD_HOURS, answersOf, lineTexts, wordOf };
