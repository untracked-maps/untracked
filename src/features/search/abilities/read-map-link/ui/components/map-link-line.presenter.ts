import { m } from '#i18n/messages';
import type { SharedLink } from '../../domain/linked-place';

type MapLinkLine =
  | { readonly kind: 'choice'; readonly link: SharedLink; readonly name: string; readonly details: string }
  | { readonly kind: 'note'; readonly text: string };

const lineOf = (link: SharedLink): MapLinkLine => {
  switch (link.kind) {
    case 'place':
      return { kind: 'choice', link, name: link.place.name, details: m.read_map_link_place() };
    case 'pin':
      return { kind: 'choice', link, name: m.inspect_point_shared(), details: link.name ?? m.read_map_link_spot() };
    case 'view':
      return { kind: 'choice', link, name: m.read_map_link_spot(), details: m.read_map_link_view() };
    case 'name':
      return { kind: 'choice', link, name: link.name, details: m.read_map_link_name() };
    default:
      return { kind: 'note', text: m.read_map_link_short() };
  }
};

export { lineOf, type MapLinkLine };
