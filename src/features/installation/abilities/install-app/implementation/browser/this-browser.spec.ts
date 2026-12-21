import { describe, expect, it } from 'vitest';
import { browserOf } from './this-browser';

const APPLE = 'AppleWebKit/605.1.15 (KHTML, like Gecko)';

const IPHONE = `Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) ${APPLE}`;

const IPAD = `Mozilla/5.0 (iPad; CPU OS 18_6 like Mac OS X) ${APPLE}`;

const MAC = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${APPLE}`;

const CHROMIUM = 'AppleWebKit/537.36 (KHTML, like Gecko)';

describe('the browser of an Apple device', () => {
  it.each([
    ['Safari on an iPhone', `${IPHONE} Version/26.1 Mobile/15E148 Safari/604.1`, 5, { system: 'iphone', name: 'safari' }],
    [
      'Safari on an iPod',
      `${IPHONE.replace('iPhone;', 'iPod touch;')} Version/15.8 Mobile/15E148 Safari/604.1`,
      5,
      { system: 'iphone', name: 'safari' }
    ],
    ['Safari on an iPad', `${IPAD} Version/18.6 Mobile/15E148 Safari/604.1`, 5, { system: 'ipad', name: 'safari' }],
    ['Safari on an iPad shown as a Mac', `${MAC} Version/26.1 Safari/605.1.15`, 5, { system: 'ipad', name: 'safari' }],
    ['Chrome on an iPhone', `${IPHONE} CriOS/143.0.7499.38 Mobile/15E148 Safari/604.1`, 5, { system: 'iphone', name: 'other' }],
    ['Firefox on an iPhone', `${IPHONE} FxiOS/146.0 Mobile/15E148 Safari/605.1.15`, 5, { system: 'iphone', name: 'other' }],
    [
      'Edge on an iPhone',
      `${IPHONE} Version/18.0 EdgiOS/143.0.3650.75 Mobile/15E148 Safari/604.1`,
      5,
      { system: 'iphone', name: 'other' }
    ],
    [
      'DuckDuckGo on an iPhone',
      `${IPHONE} Version/18.6 Mobile/15E148 DuckDuckGo/7 Safari/605.1.15`,
      5,
      { system: 'iphone', name: 'other' }
    ],
    [
      'Opera on an iPhone',
      `${IPHONE} Version/18.6 Mobile/15E148 Safari/604.1 OPT/6.1.2`,
      5,
      { system: 'iphone', name: 'other' }
    ],
    ['another app on an iPhone', `${IPHONE} Mobile/15E148`, 5, { system: 'iphone', name: 'embedded' }],
    ['Safari on a Mac', `${MAC} Version/26.1 Safari/605.1.15`, 0, { system: 'computer', name: 'other' }]
  ])('%s', (_, userAgent, maxTouchPoints, browser) => {
    expect(browserOf({ userAgent, maxTouchPoints }, false)).toEqual(browser);
  });

  it('is Brave when it says so, though it looks like Safari', () => {
    const brave = { userAgent: `${IPHONE} Version/26.1 Mobile/15E148 Safari/604.1`, maxTouchPoints: 5, brave: {} };

    expect(browserOf(brave, false)).toEqual({ system: 'iphone', name: 'brave' });
  });
});

describe('the browser of another device', () => {
  it.each([
    [
      'Chrome on Android',
      `Mozilla/5.0 (Linux; Android 10; K) ${CHROMIUM} Chrome/143.0.0.0 Mobile Safari/537.36`,
      true,
      { system: 'android', name: 'announcing' }
    ],
    [
      'Firefox on Android',
      'Mozilla/5.0 (Android 16; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0',
      false,
      { system: 'android', name: 'firefox' }
    ],
    [
      'an app on Android',
      `Mozilla/5.0 (Linux; Android 16; Pixel 9; wv) ${CHROMIUM} Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36`,
      true,
      { system: 'android', name: 'embedded' }
    ],
    [
      'a browser that announces nothing',
      `Mozilla/5.0 (Linux; Android 10; K) ${CHROMIUM} Mobile Safari/537.36`,
      false,
      { system: 'android', name: 'other' }
    ],
    [
      'Chrome on Windows',
      `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROMIUM} Chrome/143.0.0.0 Safari/537.36`,
      true,
      { system: 'computer', name: 'announcing' }
    ],
    [
      'Chrome on a touch screen of Windows',
      `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROMIUM} Chrome/143.0.0.0 Safari/537.36`,
      true,
      { system: 'computer', name: 'announcing' }
    ]
  ])('%s', (_, userAgent, announces, browser) => {
    expect(browserOf({ userAgent, maxTouchPoints: 10 }, announces)).toEqual(browser);
  });
});
