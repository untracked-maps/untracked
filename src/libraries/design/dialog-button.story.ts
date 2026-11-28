import type { StoryContext, StoryObj } from '@storybook/sveltekit';
import { type ComponentProps, createRawSnippet, type Snippet } from 'svelte';
import type DialogButton from './dialog-button.svelte';

type DialogContext = StoryContext<ComponentProps<typeof DialogButton>>;

const LARGE = 2000;

type About = {
  readonly label: string;
  readonly title: string;
  readonly closeLabel: string;
  readonly icon: Snippet;
};

const ABOUT: About = {
  label: 'About this map',
  title: 'Untracked Maps',
  closeLabel: 'Close',
  icon: createRawSnippet(() => ({ render: (): string => '<svg aria-hidden="true"></svg>' }))
};

const ON_PHONE: { readonly viewport: { readonly value: string } } = { viewport: { value: 'phone' } };

const sources = (style = ''): Snippet => createRawSnippet(() => ({ render: (): string => `<p${style}>Sources</p>` }));

const LARGE_SOURCES: Snippet = sources(` style="block-size: ${LARGE}px; inline-size: ${LARGE}px"`);

type DialogStory = StoryObj<typeof DialogButton>;

const ON_LAPTOP: DialogStory = { globals: { viewport: { value: 'laptop' } } };

const SHORT_ON_LAPTOP: DialogStory = { ...ON_LAPTOP, args: { children: sources() } };

const aboutOpened = async ({ canvas, userEvent }: DialogContext): Promise<HTMLElement> => {
  await userEvent.click(canvas.getByRole('button', { name: 'About this map' }));
  const dialog: HTMLElement = canvas.getByRole('dialog');
  return dialog;
};

const box = (element: Element): DOMRect => element.getBoundingClientRect();

const styleOf = (element: Element, pseudo?: string): CSSStyleDeclaration => getComputedStyle(element, pseudo);

const handleOf = (dialog: Element): Element => dialog.querySelector('[data-dialog-handle]') ?? dialog;

export {
  ABOUT,
  aboutOpened,
  box,
  type DialogContext,
  handleOf,
  LARGE_SOURCES,
  ON_LAPTOP,
  ON_PHONE,
  SHORT_ON_LAPTOP,
  sources,
  styleOf
};
