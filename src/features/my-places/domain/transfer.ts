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

type Transfer = {
  readonly lists: readonly TransferredList[];
  readonly shortcuts: SentShortcuts;
};

export type { SentShortcut, SentShortcuts, Transfer, TransferredList };
