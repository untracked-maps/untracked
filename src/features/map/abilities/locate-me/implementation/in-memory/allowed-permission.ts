import { type Observable, of } from 'rxjs';
import type { Permission, ReadPermission } from '../../domain/locate-at-opening';

const allowedPermission: ReadPermission = (): Observable<Permission> => of('granted');

export { allowedPermission };
