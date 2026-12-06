import { m } from '#i18n/messages';

const incompleteText = (link: 'list' | 'transfer'): string =>
  link === 'list' ? m.my_places_link_incomplete() : m.my_places_transfer_incomplete();

const favouritesName = (): string => m.save_place_favourites();

export { favouritesName, incompleteText };
