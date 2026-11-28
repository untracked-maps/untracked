import { createRawSnippet, type Snippet } from 'svelte';

type Menu = {
  readonly label: string;
  readonly icon: Snippet;
};

const MAP_TYPE: Menu = {
  label: 'Map type',
  icon: createRawSnippet(() => ({ render: (): string => '<svg aria-hidden="true"></svg>' }))
};

const paragraph = (text: string): Snippet => createRawSnippet(() => ({ render: (): string => `<p>${text}</p>` }));

export { MAP_TYPE, paragraph };
