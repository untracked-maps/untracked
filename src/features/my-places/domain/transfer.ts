import type { SavedPlace, SharedList } from './place-lists';
import type { OwnShortcut } from './shortcuts';

type TransferredList = SharedList & {
  readonly favourites?: true;
};

type SentShortcut = Omit<OwnShortcut, 'id'>;

type SentShortcuts = {
  readonly home?: SavedPlace;
  readonly work?: SavedPlace;
  readonly own: readonly SentShortcut[];
};

type SentCategory = {
  readonly category: string;
  readonly name?: string;
};

type Transfer = {
  readonly lists: readonly TransferredList[];
  readonly shortcuts: SentShortcuts;
  readonly categories?: readonly SentCategory[];
};

export type { SentCategory, SentShortcut, SentShortcuts, Transfer, TransferredList };
