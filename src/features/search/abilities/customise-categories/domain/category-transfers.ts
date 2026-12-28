import { type CategoryChoice, CHIPS, type CustomisedCategory, isShown } from '../../../domain/categories';

type SentCategory = {
  readonly category: string;
  readonly name?: string;
};

const isAdded = (customised: CustomisedCategory): boolean => isShown(customised) && !CHIPS.includes(customised.category);

const addedCategories = (choice: CategoryChoice): readonly SentCategory[] => choice.filter(isAdded);

const isMissingFrom =
  (choice: CategoryChoice) =>
  ({ category }: CustomisedCategory): boolean =>
    choice.every((customised) => customised.category !== category);

const isSentOnce = ({ category }: SentCategory, index: number, sent: readonly SentCategory[]): boolean =>
  sent.findIndex((other) => other.category === category) === index;

const namedAsSent =
  (name: string | undefined) =>
  (customised: CustomisedCategory): CustomisedCategory =>
    name === undefined ? customised : { name, ...customised };

const categoriesMissing = (choice: CategoryChoice, sent: readonly SentCategory[]): CategoryChoice =>
  sent
    .filter(isSentOnce)
    .flatMap(({ category, name }) =>
      choice.filter((customised) => customised.category === category && !isShown(customised)).map(namedAsSent(name))
    );

export { addedCategories, categoriesMissing, isMissingFrom, type SentCategory };
