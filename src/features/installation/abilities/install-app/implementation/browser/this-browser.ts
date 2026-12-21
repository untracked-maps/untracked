import type { Browser, System } from '../../domain/install-app';

type Navigating = Pick<Navigator, 'userAgent' | 'maxTouchPoints'>;

const IPHONE = /iPhone|iPod/u;

const IPAD = /iPad/u;

const MAC = /Macintosh/u;

const ANDROID = /Android/u;

const EMBEDDED_ON_ANDROID = /; wv\)/u;

const FIREFOX = /Firefox\//u;

const WITH_ITS_OWN_MENUS = /Safari\//u;

const SAFARI = /Version\/[\d.]+ (?:Mobile\/\w+ )?Safari\/[\d.]+$/u;

const systemOf = ({ userAgent, maxTouchPoints }: Navigating): System => {
  if (IPHONE.test(userAgent)) {
    return 'iphone';
  }
  if (IPAD.test(userAgent) || (MAC.test(userAgent) && maxTouchPoints > 0)) {
    return 'ipad';
  }
  return ANDROID.test(userAgent) ? 'android' : 'computer';
};

const nameOnApple = (navigating: Navigating): Browser['name'] => {
  if ('brave' in navigating) {
    return 'brave';
  }
  if (!WITH_ITS_OWN_MENUS.test(navigating.userAgent)) {
    return 'embedded';
  }
  return SAFARI.test(navigating.userAgent) ? 'safari' : 'other';
};

const nameElsewhere = ({ userAgent }: Navigating, announces: boolean): Browser['name'] => {
  if (FIREFOX.test(userAgent)) {
    return 'firefox';
  }
  if (EMBEDDED_ON_ANDROID.test(userAgent)) {
    return 'embedded';
  }
  return announces ? 'announcing' : 'other';
};

const browserOf = (navigating: Navigating, announces: boolean): Browser => {
  const system = systemOf(navigating);
  return {
    system,
    name: system === 'iphone' || system === 'ipad' ? nameOnApple(navigating) : nameElsewhere(navigating, announces)
  };
};

export { browserOf };
