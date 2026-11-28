import type { Preview } from '@storybook/sveltekit';

const preview: Preview = {
  parameters: { a11y: { test: 'error' } }
};

export default preview;
