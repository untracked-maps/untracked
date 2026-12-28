import { map, merge, NEVER, type Observable, of, shareReplay, startWith, switchMap, take, timer } from 'rxjs';

type NoticeAction = {
  readonly label: string;
  readonly run: () => void;
  readonly outdated?: Observable<unknown>;
};

type Notice = {
  readonly text: string;
  readonly action?: NoticeAction;
  readonly until?: Observable<unknown>;
};

type ShowNoticeInputs = {
  readonly told: Observable<Notice>;
  readonly acted: Observable<void>;
};

const READING_TIME = 3500;

const ACTING_TIME = 6000;

const readIn = ({ action }: Notice): Observable<unknown> => timer(action === undefined ? READING_TIME : ACTING_TIME);

const showNotice = ({ told, acted }: ShowNoticeInputs): Observable<Notice | undefined> =>
  told.pipe(
    switchMap((notice) =>
      merge(
        of(notice),
        merge(notice.until ?? readIn(notice), acted, notice.action?.outdated ?? NEVER).pipe(
          take(1),
          map(() => undefined)
        )
      )
    ),
    startWith(undefined),
    shareReplay(1)
  );

export { type Notice, showNotice };
