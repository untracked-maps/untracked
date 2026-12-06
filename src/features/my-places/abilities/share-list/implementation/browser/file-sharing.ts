import { catchError, defer, map, type Observable, of } from 'rxjs';

type Device = {
  readonly canShare?: (data: ShareData) => boolean;
  readonly share?: (data: ShareData) => Promise<void>;
};

type FileShared = 'shared' | 'cancelled' | 'refused';

type ShareFile = (file: File, title: string) => Observable<FileShared>;

const isCancelled = (error: unknown): boolean => error instanceof DOMException && error.name === 'AbortError';

const fileSharing =
  (device: Device | undefined): ShareFile =>
  (file, title): Observable<FileShared> => {
    const data: ShareData = { files: [file], title };
    const share = device?.share?.bind(device);
    return share === undefined || device?.canShare?.(data) !== true
      ? of('refused')
      : defer(() => share(data)).pipe(
          map(() => 'shared' as const),
          catchError((error: unknown) => of<FileShared>(isCancelled(error) ? 'cancelled' : 'refused'))
        );
  };

export { type FileShared, fileSharing, type ShareFile };
