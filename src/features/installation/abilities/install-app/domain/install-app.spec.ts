import { BehaviorSubject, EMPTY, NEVER, type Observable, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Browser, type InstallAppPorts, type Installation, installApp, type Offer } from './install-app';

const IPHONE: Browser = { system: 'iphone', name: 'safari' };

const PHONE_WITH_CHROME: Browser = { system: 'android', name: 'announcing' };

const portsWith = (ports: Partial<InstallAppPorts>): InstallAppPorts => ({
  browser: () => IPHONE,
  isInstalledApp: () => false,
  keepData: () => EMPTY,
  offers: () => NEVER,
  installs: () => NEVER,
  ...ports
});

const shownBy = (ports: Partial<InstallAppPorts>, asks: Observable<unknown> = NEVER): readonly Installation[] => {
  const shown: Installation[] = [];
  installApp(portsWith(ports))({ asks }).subscribe((installation) => {
    shown.push(installation);
  });
  return shown;
};

const askedToKeepIn = (browser: Browser): readonly string[] => {
  const asked: string[] = [];
  const keepData = (): Observable<unknown> => {
    asked.push('keep');
    return EMPTY;
  };
  shownBy({ isInstalledApp: () => true, keepData, browser: () => browser });
  return asked;
};

describe('the way to install of each browser', () => {
  it.each<[Browser['system'], Browser['name'], Installation]>([
    ['iphone', 'safari', { way: 'share button' }],
    ['ipad', 'safari', { way: 'share button' }],
    ['iphone', 'other', { way: 'share menu' }],
    ['iphone', 'brave', { way: 'open in safari' }],
    ['iphone', 'embedded', { way: 'open elsewhere' }],
    ['iphone', 'announcing', { way: 'open in safari' }],
    ['android', 'firefox', { way: 'firefox menu' }],
    ['android', 'embedded', { way: 'open elsewhere' }],
    ['android', 'other', { way: 'open elsewhere' }],
    ['android', 'announcing', {}],
    ['computer', 'safari', {}],
    ['computer', 'firefox', {}],
    ['computer', 'announcing', {}]
  ])('on %s with %s', (system, name, installation) => {
    expect(shownBy({ browser: () => ({ system, name }) })).toEqual([installation]);
  });
});

describe('asking to install', () => {
  it('explains the way of the browser each time', () => {
    expect(shownBy({}, of(1, 2))).toEqual([
      { way: 'share button' },
      { way: 'share button', happened: 'explained' },
      { way: 'share button', happened: 'explained' }
    ]);
  });

  it('opens the window of the browser once, however often the visitor asks', () => {
    const opened: string[] = [];
    const offer: Offer = () => {
      opened.push('window');
      return NEVER;
    };
    const asks = new Subject<void>();
    shownBy({ browser: () => PHONE_WITH_CHROME, offers: () => of(offer) }, asks);
    asks.next();
    asks.next();

    expect(opened).toEqual(['window']);
  });

  it('offers the window of the browser until the visitor has answered it', () => {
    const answers = new Subject<void>();
    const shown = shownBy({ browser: () => PHONE_WITH_CHROME, offers: () => of(() => answers) }, of(undefined));

    expect(shown).toEqual([{}, { way: 'browser window' }]);
  });

  it('offers nothing once the visitor has answered the window of the browser', () => {
    const shown = shownBy({ browser: () => PHONE_WITH_CHROME, offers: () => of(() => of('dismissed')) }, of(undefined));

    expect(shown).toEqual([{}, { way: 'browser window' }, {}]);
  });
});

describe('the installed app', () => {
  it('is told once the browser has installed it', () => {
    expect(shownBy({ installs: () => of(undefined) })).toEqual([{ way: 'share button' }, { happened: 'installed' }]);
  });

  it('offers nothing, even when the browser says it can install it', () => {
    expect(shownBy({ isInstalledApp: () => true, offers: () => of(() => EMPTY) })).toEqual([{}]);
  });

  it('shows nothing of the answer of the browser about its data', () => {
    expect(shownBy({ isInstalledApp: () => true, keepData: () => of(true) })).toEqual([{}]);
  });

  it('does not ask Firefox to keep its data, since it would ask the visitor', () => {
    expect(askedToKeepIn({ system: 'android', name: 'firefox' })).toEqual([]);
  });

  it('asks another browser to keep its data', () => {
    expect(askedToKeepIn(IPHONE)).toEqual(['keep']);
  });

  it('still tells a window opened later that there is nothing to install', () => {
    const last = new BehaviorSubject<Installation>({});
    installApp(portsWith({ isInstalledApp: () => true }))({ asks: NEVER }).subscribe(last);
    const shown: Installation[] = [];
    last.subscribe((installation) => {
      shown.push(installation);
    });

    expect(shown).toEqual([{}]);
  });
});
