import type { Preview } from '@storybook/sveltekit';

const preview: Preview = {
  parameters: {
    a11y: { test: 'error' },
    viewport: {
      options: {
        phone: { name: 'Phone', styles: { width: '390px', height: '844px' } },
        lowPhone: { name: 'Low phone', styles: { width: '390px', height: '640px' } },
        shortPhone: { name: 'Short phone', styles: { width: '390px', height: '600px' } },
        smallPhone: { name: 'Small phone', styles: { width: '375px', height: '667px' } },
        narrowPhone: { name: 'Narrow phone', styles: { width: '360px', height: '640px' } },
        sidewaysPhone: { name: 'Sideways phone', styles: { width: '844px', height: '390px' } },
        tablet: { name: 'Tablet', styles: { width: '600px', height: '500px' } },
        desktop: { name: 'Desktop', styles: { width: '1280px', height: '800px' } }
      }
    }
  }
};

export default preview;
