import { defer, type Observable, of } from 'rxjs';
import { keepIfPossible } from '#libraries/keep-if-possible/keep-if-possible';
import { type Account, type Correction, type CorrectPlacePorts, isRecent, type Sent } from '../../domain/correct-place';
import {
  ACCESSES,
  checkedAddress,
  checkedChoice,
  checkedText,
  type Lines,
  linesRead,
  TERRACES
} from '../../domain/typed-lines';

type DeviceStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

type Draft = {
  readonly place: string;
  readonly changes: Lines;
};

type FakeOpenStreetMap = Pick<CorrectPlacePorts, 'sendCorrection' | 'keptCorrection' | 'account'> & {
  readonly signIn: (account: Account) => void;
  readonly signOut: () => void;
  readonly keepDraft: (draft: Draft) => void;
  readonly takeDraft: () => Draft | undefined;
};

type FakeOpenStreetMapPorts = {
  readonly local: DeviceStorage;
  readonly session: DeviceStorage;
  readonly conflictsAt: readonly string[];
  readonly now: () => number;
};

type Fields = Readonly<Partial<Record<string, unknown>>>;

const CORRECTIONS_KEY = 'untracked-corrections';

const ACCOUNT_KEY = 'untracked-openstreetmap-account';

const DRAFT_KEY = 'untracked-correction-draft';

const fieldsOf = (value: unknown): Fields => Object.fromEntries(Object.entries(new Object(value)));

const parsed = (text: string | null): unknown => {
  try {
    return JSON.parse(String(text));
  } catch {
    return undefined;
  }
};

const textOf = (value: unknown): string | undefined => {
  const typed = typeof value === 'string' ? checkedText(value) : undefined;
  return typed?.status === 'checked' && typed.value === value ? value : undefined;
};

const addressOf = (value: unknown): Lines['address'] => {
  const { houseNumber, street } = fieldsOf(value);
  const checked = checkedAddress(textOf(houseNumber) ?? '', textOf(street) ?? '');
  return checked.status === 'checked' ? checked.value : undefined;
};

const choiceOf = <Choice extends string>(choices: readonly Choice[], value: unknown): Choice | undefined => {
  const checked = checkedChoice(choices, typeof value === 'string' ? value : undefined);
  return checked.status === 'checked' ? checked.value : undefined;
};

const linesOf = (value: unknown): Lines => {
  const fields = fieldsOf(value);
  return linesRead({
    name: textOf(fields['name']),
    address: addressOf(fields['address']),
    website: textOf(fields['website']),
    phone: textOf(fields['phone']),
    openingHours: textOf(fields['openingHours']),
    terrace: choiceOf(TERRACES, fields['terrace']),
    wheelchair: choiceOf(ACCESSES, fields['wheelchair'])
  });
};

const correctionOf = (value: unknown): Correction | undefined => {
  const { dateModified, changes } = fieldsOf(value);
  return typeof dateModified === 'string' && !Number.isNaN(Date.parse(dateModified))
    ? { dateModified, changes: linesOf(changes) }
    : undefined;
};

type Corrections = Readonly<Partial<Record<string, Correction>>>;

const recentCorrections = (stored: Fields, now: Date): Corrections =>
  Object.fromEntries(
    Object.entries(stored).flatMap(([id, value]) => {
      const correction = correctionOf(value);
      return correction !== undefined && isRecent(correction, now) ? [[id, correction]] : [];
    })
  );

const correctionsOn = (local: DeviceStorage, now: Date): Corrections => {
  const stored = fieldsOf(parsed(local.getItem(CORRECTIONS_KEY)));
  const recent = recentCorrections(stored, now);
  if (Object.keys(recent).length < Object.keys(stored).length) {
    keepIfPossible(local, CORRECTIONS_KEY, JSON.stringify(recent));
  }
  return recent;
};

const accountOf = (value: unknown): Account | undefined => {
  const displayName = textOf(fieldsOf(value)['displayName']);
  return displayName === undefined ? undefined : { displayName };
};

const draftOf = (value: unknown): Draft | undefined => {
  const { place, changes } = fieldsOf(value);
  const id = textOf(place);
  return id === undefined ? undefined : { place: id, changes: linesOf(changes) };
};

const fakeOpenStreetMap = ({ local, session, conflictsAt, now }: FakeOpenStreetMapPorts): FakeOpenStreetMap => {
  const corrections = (): Corrections => correctionsOn(local, new Date(now()));
  return {
    sendCorrection: (id, correction): Observable<Sent> =>
      defer(() => {
        if (conflictsAt.includes(id)) {
          return of<Sent>('conflict');
        }
        local.setItem(CORRECTIONS_KEY, JSON.stringify({ ...corrections(), [id]: correction }));
        return of<Sent>('sent');
      }),
    keptCorrection: (id) => defer(() => of(corrections()[id])),
    account: () => defer(() => of(accountOf(parsed(local.getItem(ACCOUNT_KEY))))),
    signIn: (account) => local.setItem(ACCOUNT_KEY, JSON.stringify(account)),
    signOut: () => local.removeItem(ACCOUNT_KEY),
    keepDraft: (draft) => session.setItem(DRAFT_KEY, JSON.stringify(draft)),
    takeDraft: (): Draft | undefined => {
      const draft = draftOf(parsed(session.getItem(DRAFT_KEY)));
      session.removeItem(DRAFT_KEY);
      return draft;
    }
  };
};

export { type Draft, fakeOpenStreetMap };
