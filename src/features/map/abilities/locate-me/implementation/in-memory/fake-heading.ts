import { type Observable, of } from 'rxjs';
import type { Heading } from '../../domain/follow-visitor';

const NORTH_EAST = 60;

const fakeHeading: Heading = (): Observable<number | undefined> => of(NORTH_EAST);

export { fakeHeading };
