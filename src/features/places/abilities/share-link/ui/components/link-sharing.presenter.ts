import { concatMap, of } from 'rxjs';
import { m } from '#i18n/messages';
import { type SharedLink, type ShareLinkPorts, shareLink } from '../../domain/share-link';

type Tell = (notice: { readonly text: string }) => void;

const linkSharing =
  (ports: ShareLinkPorts, tell: Tell) =>
  (link: SharedLink, copied?: string): void => {
    shareLink(ports)(of(link))
      .pipe(
        concatMap((shared) => {
          if (shared === 'not copied') {
            return [m.share_link_not_copied()];
          }
          return shared === 'copied' && copied !== undefined ? [copied] : [];
        })
      )
      .subscribe((text) => tell({ text }));
  };

export { linkSharing };
