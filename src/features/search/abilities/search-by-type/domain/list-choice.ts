import type { CategoryKey, ListKey } from '../../../domain/categories';
import type { NamedList } from './named-list';

type ListChoice = CategoryKey | NamedList;

const keyOf = (choice: ListChoice | undefined): ListKey | undefined => (typeof choice === 'object' ? 'named' : choice);

export { keyOf, type ListChoice };
