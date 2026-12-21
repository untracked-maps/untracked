import { map, merge, type Observable, scan, startWith } from 'rxjs';
import type { Snippet } from 'svelte';

type Combobox<Option> = {
  readonly text: string;
  readonly open: boolean;
  readonly active: number;
  readonly options: readonly Option[];
};

type ComboboxEvent =
  | { readonly kind: 'opened' }
  | { readonly kind: 'typed'; readonly text: string }
  | { readonly kind: 'moved'; readonly step: 1 | -1 }
  | { readonly kind: 'chosen'; readonly text: string }
  | { readonly kind: 'closed' };

type ComboboxPanel = {
  readonly settle: (text: string) => void;
  readonly type: (text: string) => void;
  readonly focusField: () => void;
};

type ComboboxLabels = {
  readonly field: string;
  readonly clear: string;
  readonly options: string;
};

type ComboboxProps<Option> = {
  readonly labels: ComboboxLabels;
  readonly hints?: ComboboxHints;
  readonly options: Observable<readonly Option[]>;
  readonly keyOf: (option: Option) => string;
  readonly textOf: (option: Option) => string;
  readonly option: Snippet<[Option, boolean]>;
  readonly statusOf: (open: boolean) => string;
  readonly noteOf?: (open: boolean) => string;
  readonly onWake: () => void;
  readonly onQuery: (query: string) => void;
  readonly onChoose: (option: Option) => void;
  readonly onEnter?: (text: string) => void;
  readonly leavings?: Observable<unknown>;
  readonly offersSuggestions?: (open: boolean) => boolean;
  readonly lead?: Snippet<[ComboboxPanel]> | undefined;
  readonly suggestions?: Snippet<[ComboboxPanel]> | undefined;
  readonly ready?: boolean;
  readonly onOpen?: (open: boolean) => void;
  readonly closings?: Observable<unknown>;
  readonly focusings?: Observable<unknown>;
  readonly typings?: Observable<string>;
  readonly typedHints?: (field: HTMLInputElement) => Observable<string>;
};

type Listed<Option> = { readonly kind: 'listed'; readonly options: readonly Option[] };

const NO_OPTION = -1;

const OPEN: ComboboxEvent = { kind: 'opened' };

const CLOSE: ComboboxEvent = { kind: 'closed' };

const closedCombobox = <Option>(): Combobox<Option> => ({ text: '', open: false, active: NO_OPTION, options: [] });

const isExpanded = <Option>({ open, options }: Combobox<Option>): boolean => open && options.length > 0;

const activeOptionOf = <Option>(combobox: Combobox<Option>): Option | undefined =>
  isExpanded(combobox) ? combobox.options[combobox.active] : undefined;

const optionIdOf = (uid: string, index: number): string => `${uid}-option-${index}`;

const activeOptionIdOf = <Option>(uid: string, combobox: Combobox<Option>): string | undefined =>
  activeOptionOf(combobox) === undefined ? undefined : optionIdOf(uid, combobox.active);

const hasText = <Option>({ text }: Combobox<Option>): boolean => text !== '';

const isInUse = <Option>(combobox: Combobox<Option>): boolean => combobox.open || hasText(combobox);

const firstFor = (step: 1 | -1, count: number): number => (step === 1 ? 0 : count - 1);

const moved = <Option>(combobox: Combobox<Option>, step: 1 | -1): Combobox<Option> => {
  const count = combobox.options.length;
  if (count === 0) {
    return combobox;
  }
  const active =
    isExpanded(combobox) && combobox.active !== NO_OPTION ? (combobox.active + step + count) % count : firstFor(step, count);
  return { ...combobox, open: true, active };
};

const next = <Option>(combobox: Combobox<Option>, event: ComboboxEvent | Listed<Option>): Combobox<Option> => {
  if (event.kind === 'listed') {
    return { ...combobox, options: event.options, active: NO_OPTION };
  }
  if (event.kind === 'typed') {
    return { ...combobox, text: event.text, open: true, active: NO_OPTION };
  }
  if (event.kind === 'moved') {
    return moved(combobox, event.step);
  }
  if (event.kind === 'opened') {
    return { ...combobox, open: true };
  }
  const text = event.kind === 'chosen' ? event.text : combobox.text;
  return { ...combobox, text, open: false, active: NO_OPTION };
};

type WidthOf = (text: string) => number;

type ComboboxHints = {
  readonly long: string;
  readonly short: string;
};

const hintThatFits = ({ long, short }: ComboboxHints, room: number, widthOf: WidthOf): string =>
  widthOf(long) <= room ? long : short;

const listed = <Option>(options: readonly Option[]): Listed<Option> => ({ kind: 'listed', options });

const comboboxOf = <Option>(
  options$: Observable<readonly Option[]>,
  event$: Observable<ComboboxEvent>
): Observable<Combobox<Option>> =>
  merge(options$.pipe(map(listed<Option>)), event$).pipe(
    scan(next<Option>, closedCombobox<Option>()),
    startWith(closedCombobox<Option>())
  );

export {
  activeOptionIdOf,
  activeOptionOf,
  CLOSE,
  type Combobox,
  type ComboboxEvent,
  type ComboboxHints,
  type ComboboxPanel,
  type ComboboxProps,
  comboboxOf,
  hasText,
  hintThatFits,
  isExpanded,
  isInUse,
  OPEN,
  optionIdOf
};
