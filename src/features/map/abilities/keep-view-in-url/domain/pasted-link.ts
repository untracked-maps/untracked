import { map, type Observable } from 'rxjs';
import type { ReadFragment } from './keep-view-in-url';
import { type Linked, linkOfFragment } from './link-fragment';
import { type MapView, viewOfFragment } from './view-fragment';

type Pasted = {
  readonly fragment: string;
  readonly opens: boolean;
  readonly link?: Linked;
  readonly view?: MapView;
};

type PastedInUrlPorts = {
  readonly readPasted: ReadFragment;
  readonly opensElsewhere: (fragment: string) => boolean;
};

const pastedOf =
  (opensElsewhere: PastedInUrlPorts['opensElsewhere']) =>
  (fragment: string): Pasted => {
    const link = linkOfFragment(fragment);
    const view = viewOfFragment(fragment);
    return {
      fragment,
      opens: link !== undefined || opensElsewhere(fragment),
      ...(link === undefined ? {} : { link }),
      ...(view === undefined ? {} : { view })
    };
  };

const pastedInUrl =
  ({ readPasted, opensElsewhere }: PastedInUrlPorts) =>
  (): Observable<Pasted> =>
    readPasted().pipe(map(pastedOf(opensElsewhere)));

export { type Pasted, pastedInUrl };
