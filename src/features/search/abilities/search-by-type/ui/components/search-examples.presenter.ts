import { m } from '#i18n/messages';

type ExampleTexts = {
  readonly long: readonly string[];
  readonly short: readonly string[];
};

const exampleForms = (): ExampleTexts => ({
  long: [m.search_examples_restaurant(), m.search_examples_bakery()],
  short: [m.search_examples_pizzeria_short(), m.search_examples_bakery_short()]
});

export { exampleForms };
