type Terrace = 'yes' | 'no';

type Access = 'yes' | 'limited' | 'no';

type StreetAddress = {
  readonly houseNumber?: string;
  readonly street: string;
};

type Lines = {
  readonly name?: string;
  readonly address?: StreetAddress;
  readonly website?: string;
  readonly phone?: string;
  readonly openingHours?: string;
  readonly terrace?: Terrace;
  readonly wheelchair?: Access;
};

type Line = keyof Lines;

type Refusal =
  | 'empty'
  | 'street'
  | 'number'
  | 'website'
  | 'phone'
  | 'choice'
  | 'closed week'
  | 'incomplete'
  | 'overlap'
  | 'overlap of days';

type Checked<Value> =
  | { readonly status: 'checked'; readonly value: Value }
  | { readonly status: 'refused'; readonly why: Refusal };

const LINES: readonly Line[] = ['name', 'address', 'website', 'phone', 'openingHours', 'terrace', 'wheelchair'];

const TERRACES: readonly Terrace[] = ['yes', 'no'];

const ACCESSES: readonly Access[] = ['yes', 'limited', 'no'];

const LONGEST_VALUE = 255;

const SCHEME = /^[a-z][a-z+.-]*:\/\//iu;

const WEB_SCHEMES: ReadonlySet<string> = new Set(['http:', 'https:']);

const HOUSE_NUMBER = /^(?<digits>\d{1,5}) *(?<suffix>bis|ter|quarter|[a-z])?$/iu;

const SPACES = /\s+/gu;

type Read = { readonly [Name in Line]-?: Lines[Name] | undefined };

const linesRead = (read: Read): Lines => ({
  ...(read.name === undefined ? {} : { name: read.name }),
  ...(read.address === undefined ? {} : { address: read.address }),
  ...(read.website === undefined ? {} : { website: read.website }),
  ...(read.phone === undefined ? {} : { phone: read.phone }),
  ...(read.openingHours === undefined ? {} : { openingHours: read.openingHours }),
  ...(read.terrace === undefined ? {} : { terrace: read.terrace }),
  ...(read.wheelchair === undefined ? {} : { wheelchair: read.wheelchair })
});

const checked = <Value>(value: Value): Checked<Value> => ({ status: 'checked', value });

const refused = <Value>(why: Refusal): Checked<Value> => ({ status: 'refused', why });

const written = (text: string): string => text.replace(SPACES, ' ').trim().slice(0, LONGEST_VALUE).trim();

const checkedText = (text: string): Checked<string> => {
  const value = written(text);
  return value === '' ? refused('empty') : checked(value);
};

const isWebAddress = (text: string): boolean => {
  const address = URL.parse(text);
  return (
    address !== null &&
    WEB_SCHEMES.has(address.protocol) &&
    address.username === '' &&
    address.password === '' &&
    address.hostname.includes('.') &&
    !address.hostname.startsWith('.') &&
    !address.hostname.endsWith('.')
  );
};

const checkedWebsite = (text: string): Checked<string> => {
  const value = written(text);
  if (value === '') {
    return refused('empty');
  }
  const address = SCHEME.test(value) ? value : `https://${value}`;
  return isWebAddress(address) ? checked(address) : refused('website');
};

const suffixOf = (suffix: string): string => (suffix.length === 1 ? ` ${suffix.toUpperCase()}` : ` ${suffix.toLowerCase()}`);

const checkedNumber = (text: string): Checked<string | undefined> => {
  const typed = written(text);
  if (typed === '') {
    return checked(undefined);
  }
  const { digits, suffix } = HOUSE_NUMBER.exec(typed)?.groups ?? {};
  return digits === undefined ? refused('number') : checked(`${digits}${suffix === undefined ? '' : suffixOf(suffix)}`);
};

const checkedAddress = (houseNumber: string, street: string): Checked<StreetAddress> => {
  const name = written(street);
  if (name === '') {
    return refused('street');
  }
  const number = checkedNumber(houseNumber);
  if (number.status === 'refused') {
    return refused(number.why);
  }
  return checked(number.value === undefined ? { street: name } : { houseNumber: number.value, street: name });
};

const checkedChoice = <Choice extends string>(choices: readonly Choice[], choice: string | undefined): Checked<Choice> => {
  const chosen = choices.find((offered) => offered === choice);
  return chosen === undefined ? refused('choice') : checked(chosen);
};

export {
  ACCESSES,
  type Access,
  type Checked,
  checked,
  checkedAddress,
  checkedChoice,
  checkedText,
  checkedWebsite,
  LINES,
  type Line,
  type Lines,
  linesRead,
  type Refusal,
  refused,
  type StreetAddress,
  TERRACES,
  type Terrace,
  written
};
