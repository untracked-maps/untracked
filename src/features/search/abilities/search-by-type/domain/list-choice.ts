import type { CategoryKey, ListKey } from '../../../domain/categories';
import type { Zone } from '../../../domain/zone';
import type { TableFilter } from './list-filters';
import type { When } from './moments';
import type { NamedList } from './named-list';

type AskedCategory = {
  readonly category: CategoryKey;
  readonly zone?: Zone;
  readonly when?: When;
  readonly active?: readonly TableFilter[];
  readonly dish?: string;
};

type ListChoice = CategoryKey | NamedList | AskedCategory;

const askedOf = (choice: CategoryKey | AskedCategory): AskedCategory =>
  typeof choice === 'string' ? { category: choice } : choice;

const keyOf = (choice: ListChoice | undefined): ListKey | undefined => {
  if (choice === undefined || typeof choice === 'string') {
    return choice;
  }
  return 'name' in choice ? 'named' : choice.category;
};

const followsTheMap = (choice: ListChoice | undefined): boolean =>
  typeof choice === 'string' || (choice !== undefined && 'category' in choice && choice.zone === undefined);

export { type AskedCategory, askedOf, followsTheMap, keyOf, type ListChoice };
