import { type Observable, of } from 'rxjs';
import type { ReadPermission } from '../../domain/locate-at-opening';

const allowedPermission: ReadPermission = (): Observable<PermissionState> => of('granted');

export { allowedPermission };
