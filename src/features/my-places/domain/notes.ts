import type { PlaceLists, SavedPlace } from './place-lists';
import { sameIn } from './same-places';

const LONGEST_NOTE = 4000;

const withoutNote = ({ note: _, ...place }: SavedPlace): SavedPlace => place;

const noteWritten = (text: string): Pick<SavedPlace, 'note'> => {
  const note = text.slice(0, LONGEST_NOTE).trim();
  return note === '' ? {} : { note };
};

const withNote = (place: SavedPlace, typed: string): SavedPlace => ({ ...withoutNote(place), ...noteWritten(typed) });

const placesOf = (lists: readonly { readonly places: readonly SavedPlace[] }[]): readonly SavedPlace[] =>
  lists.flatMap(({ places }) => places);

const noteKeptFrom = (known: readonly SavedPlace[]): ((place: SavedPlace) => SavedPlace) => {
  const sameNoted = sameIn(known.filter(({ note }) => note !== undefined));
  return (place) => {
    const note = sameNoted(place)?.note;
    return note === undefined || note === place.note ? place : { ...place, note };
  };
};

const changedIn = <One>(all: readonly One[], change: (one: One) => One): readonly One[] => {
  const after = all.map(change);
  return after.every((one, index) => one === all[index]) ? all : after;
};

const notesKeptFrom = (known: readonly SavedPlace[]): ((lists: PlaceLists) => PlaceLists) => {
  const kept = noteKeptFrom(known);
  return (lists) =>
    changedIn(lists, (list) => {
      const places = changedIn(list.places, kept);
      return places === list.places ? list : { ...list, places };
    });
};

const noteIn = (lists: PlaceLists, place: SavedPlace): string | undefined =>
  noteKeptFrom(placesOf(lists))(withoutNote(place)).note;

export { LONGEST_NOTE, noteIn, noteKeptFrom, notesKeptFrom, noteWritten, placesOf, withNote, withoutNote };
