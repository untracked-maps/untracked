import { filter, type Observable } from 'rxjs';
import { followed } from '#libraries/design/closable';
import type { Field } from '../../domain/trip';

type FocusAsked = Field | 'back' | 'go';

const focusedOn = (asked: Observable<FocusAsked>, own: FocusAsked): ((button: Pick<HTMLElement, 'focus'>) => () => void) =>
  followed(asked.pipe(filter((each) => each === own)), (button) => button.focus({ preventScroll: true }));

export { type FocusAsked, focusedOn };
