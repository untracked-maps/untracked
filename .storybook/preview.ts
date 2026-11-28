import type { Preview } from '@storybook/sveltekit';

const preview: Preview = {
  initialGlobals: { viewport: { value: 'largePhone' } },
  parameters: {
    a11y: { test: 'error' },
    viewport: {
      options: {
        largePhone: { name: 'Large phone', styles: { width: '414px', height: '896px' } },
        phone: { name: 'Phone', styles: { width: '390px', height: '844px' } },
        lowPhone: { name: 'Low phone', styles: { width: '390px', height: '640px' } },
        shortPhone: { name: 'Short phone', styles: { width: '390px', height: '600px' } },
        smallPhone: { name: 'Small phone', styles: { width: '375px', height: '667px' } },
        narrowPhone: { name: 'Narrow phone', styles: { width: '360px', height: '640px' } },
        sidewaysPhone: { name: 'Sideways phone', styles: { width: '844px', height: '390px' } },
        sidewaysSmallPhone: { name: 'Sideways small phone', styles: { width: '540px', height: '360px' } },
        tablet: { name: 'Tablet', styles: { width: '600px', height: '500px' } },
        narrowScreen: { name: 'Narrow screen', styles: { width: '700px', height: '800px' } },
        squareScreen: { name: 'Square screen', styles: { width: '844px', height: '800px' } },
        laptop: { name: 'Laptop', styles: { width: '1024px', height: '768px' } },
        desktop: { name: 'Desktop', styles: { width: '1280px', height: '800px' } }
      }
    }
  }
};

export default preview;
