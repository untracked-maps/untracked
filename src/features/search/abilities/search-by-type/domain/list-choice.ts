import type { CategoryKey, ListKey } from '../../../domain/categories';
import type { Zone } from '../../../domain/zone';
import type { NamedList } from './named-list';

type ZonedCategory = {
  readonly category: CategoryKey;
  readonly zone: Zone;
};

type ListChoice = CategoryKey | NamedList | ZonedCategory;

type Chosen = Pick<ZonedCategory, 'category'> & Partial<Pick<ZonedCategory, 'zone'>>;

const zonedOf = (choice: CategoryKey | ZonedCategory): Chosen => (typeof choice === 'string' ? { category: choice } : choice);

const keyOf = (choice: ListChoice | undefined): ListKey | undefined => {
  if (choice === undefined || typeof choice === 'string') {
    return choice;
  }
  return 'name' in choice ? 'named' : choice.category;
};

export { type Chosen as ChosenCategory, keyOf, type ListChoice, type ZonedCategory, zonedOf };
