import { m } from '#i18n/messages';
import type { SheetPlace } from '../../domain/open-place';
import { facebookPageOf, instagramAccountOf, linkOf, siteNameOf } from './place-contact.presenter';

type Page = {
  readonly label: string;
  readonly link: string;
  readonly text: string;
};

type PageOf = {
  readonly label: () => string;
  readonly link: (place: SheetPlace) => string | undefined;
  readonly text: (link: string) => string;
};

const PAGES: readonly PageOf[] = [
  { label: m.place_sheet_website, link: ({ website }) => website, text: siteNameOf },
  { label: m.place_sheet_menu, link: ({ menu }) => menu, text: (): string => m.place_sheet_see_menu() },
  { label: m.place_sheet_instagram, link: ({ instagram }) => instagram, text: instagramAccountOf },
  { label: m.place_sheet_facebook, link: ({ facebook }) => facebook, text: facebookPageOf }
];

const pageOf =
  (place: SheetPlace) =>
  ({ label, link, text }: PageOf): readonly Page[] => {
    const value = link(place);
    return value === undefined ? [] : [{ label: label(), link: linkOf(value), text: text(value) }];
  };

const pagesOf = (place: SheetPlace): readonly Page[] => PAGES.flatMap(pageOf(place));

const detailsShown = (place: SheetPlace, address: string | undefined): boolean =>
  place.phone !== undefined || pagesOf(place).length > 0 || address !== undefined;

const quickActionsShown = ({ phone, website }: SheetPlace): boolean => phone !== undefined || website !== undefined;

export { detailsShown, pagesOf, quickActionsShown };
