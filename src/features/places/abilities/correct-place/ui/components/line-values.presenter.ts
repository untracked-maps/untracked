import { whenOnline } from '#libraries/network/when-online';
import {
  ACCESSES,
  type Checked,
  checked,
  checkedAddress,
  checkedChoice,
  checkedText,
  checkedWebsite,
  type Line,
  type Lines,
  TERRACES
} from '../../domain/typed-lines';

type Words = {
  readonly yes: string;
  readonly no: string;
  readonly limited: string;
};

type Typed = {
  readonly text: string;
  readonly houseNumber: string;
  readonly street: string;
  readonly choice: string | undefined;
};

const NOTHING_TYPED: Typed = { text: '', houseNumber: '', street: '', choice: undefined };

const SCHEME = /^https?:\/\/(?:www\.)?/u;

const LAST_SLASH = /\/$/u;

const siteOf = (website: string | undefined): string | undefined => website?.replace(SCHEME, '').replace(LAST_SLASH, '');

const answerOf = (answer: string | undefined, words: Words): string | undefined => {
  if (answer === undefined) {
    return undefined;
  }
  return answer === 'limited' ? words.limited : words[answer === 'yes' ? 'yes' : 'no'];
};

const shownValueOf = (line: Line, lines: Lines, words: Words): string | undefined => {
  if (line === 'address') {
    return lines.address === undefined
      ? undefined
      : [lines.address.houseNumber, lines.address.street].filter((part) => part !== undefined).join(' ');
  }
  if (line === 'terrace' || line === 'wheelchair') {
    return answerOf(lines[line], words);
  }
  return line === 'website' ? siteOf(lines.website) : lines[line];
};

const typedOf = (line: Line, lines: Lines): Typed => {
  if (line === 'address') {
    return { ...NOTHING_TYPED, houseNumber: lines.address?.houseNumber ?? '', street: lines.address?.street ?? '' };
  }
  if (line === 'terrace' || line === 'wheelchair') {
    return { ...NOTHING_TYPED, choice: lines[line] };
  }
  return { ...NOTHING_TYPED, text: lines[line] ?? '' };
};

const asLine =
  <Value>(make: (value: Value) => Lines) =>
  (result: Checked<Value>): Checked<Lines> =>
    result.status === 'checked' ? checked(make(result.value)) : result;

const checkedLine = async (line: Line, typed: Typed): Promise<Checked<Lines>> => {
  if (line === 'phone') {
    const { checkedPhone } = await whenOnline(() => import('../../domain/typed-phone'));
    return asLine((phone: string) => ({ phone }))(checkedPhone(typed.text));
  }
  if (line === 'address') {
    return asLine((address: NonNullable<Lines['address']>) => ({ address }))(checkedAddress(typed.houseNumber, typed.street));
  }
  if (line === 'terrace') {
    return asLine((terrace: (typeof TERRACES)[number]) => ({ terrace }))(checkedChoice(TERRACES, typed.choice));
  }
  if (line === 'wheelchair') {
    return asLine((wheelchair: (typeof ACCESSES)[number]) => ({ wheelchair }))(checkedChoice(ACCESSES, typed.choice));
  }
  return line === 'name'
    ? asLine((name: string) => ({ name }))(checkedText(typed.text))
    : asLine((website: string) => ({ website }))(checkedWebsite(typed.text));
};

export { checkedLine, shownValueOf, type Typed, typedOf };
