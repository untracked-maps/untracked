import { catchError, defer, EMPTY, type Observable } from 'rxjs';
import { shareScope } from '#libraries/share-target/share-target';

type Workers = Pick<ServiceWorkerContainer, 'register'>;

const shareWorkerInBrowser = (workers: Workers | undefined, home: string) => (): Observable<unknown> =>
  defer(() => workers?.register(`${home}service-worker.js`, { scope: shareScope(home) }) ?? EMPTY).pipe(
    catchError(() => EMPTY)
  );

export { shareWorkerInBrowser };
