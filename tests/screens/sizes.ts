import type { BrowserContextOptions } from '@playwright/test';

type Size = { readonly width: number; readonly height: number };

type Device = {
  readonly name: string;
  readonly usual: Size;
  readonly sizes: readonly Size[];
  readonly options: BrowserContextOptions;
};

const TOUCH: BrowserContextOptions = { hasTouch: true, isMobile: true };

const DEVICES: readonly Device[] = [
  {
    name: 'phones and tablets',
    options: TOUCH,
    usual: { width: 390, height: 844 },
    sizes: [
      { width: 320, height: 568 },
      { width: 360, height: 640 },
      { width: 375, height: 667 },
      { width: 390, height: 844 },
      { width: 430, height: 932 },
      { width: 568, height: 320 },
      { width: 667, height: 375 },
      { width: 844, height: 390 },
      { width: 932, height: 430 },
      { width: 744, height: 1133 },
      { width: 1133, height: 744 },
      { width: 820, height: 1180 },
      { width: 1180, height: 820 }
    ]
  },
  {
    name: 'computers, a narrow window and a zoom of 200 %',
    options: {},
    usual: { width: 1440, height: 900 },
    sizes: [
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
      { width: 2560, height: 1440 },
      { width: 320, height: 568 },
      { width: 640, height: 360 }
    ]
  }
];

export { DEVICES, type Device, type Size };
