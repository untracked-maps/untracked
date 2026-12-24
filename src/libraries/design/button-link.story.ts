import { expect } from 'storybook/test';

const FRENCH_WITH_THE_VIEW = /\/fr#map=15\/48\/2$/u;

type Clicking = { readonly click: (element: Element) => Promise<void> };

const keepsTheFragment = async (link: HTMLElement, visitor: Clicking): Promise<void> => {
  location.hash = 'map=15/48/2';
  addEventListener('click', (event) => event.preventDefault(), { once: true });
  await visitor.click(link);
  expect(link).toHaveProperty('href', expect.stringMatching(FRENCH_WITH_THE_VIEW));
};

export { keepsTheFragment };
